//Import dependencies
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const mysql = require('mysql2');
const session = require('express-session');
const { notify } = require('./testmanager/routes/notify');

// Database connection
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'testpro',
});

db.connect((err) => {
  if (err) {
    console.error('Database connection failed:', err);
  } else {
    console.log('Connected to the database');
  }
});

//Initialize app
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const userSockets = new Map();

io.on('connection', (socket) => {
  socket.on('register', (username) => {
    if (!username) return;
    if (!userSockets.has(username)) {
      userSockets.set(username, new Set());
    }
    userSockets.get(username).add(socket.id);
  });

  socket.on('disconnect', () => {
    for (const [user, ids] of userSockets) {
      ids.delete(socket.id);
      if (ids.size === 0) userSockets.delete(user);
    }
  });
});

app.set('io', io);
app.set('userSockets', userSockets);

app.use(session({
  secret: process.env.SESSION_SECRET || 'testpro-secret',
  resave: false,
  saveUninitialized: false,
}));

// Make session data available to all Pug templates automatically
app.use((req, res, next) => {
  res.locals.sessionUser = req.session.username || null;
  res.locals.sessionProfilePicture = req.session.profile_picture || null;
  res.locals.activeProjectId = req.session.activeProjectId || null;
  res.locals.activeProjectName = req.session.activeProjectName || null;
  res.locals.inviteError = req.session.inviteError   || null;
  res.locals.inviteSuccess = req.session.inviteSuccess || null;
  delete req.session.inviteError;
  delete req.session.inviteSuccess;
  next();
});

app.use((req, res, next) => {
  res.locals.projectRole = null;
  res.locals.canEdit     = false;
  req.projectRole        = null;

  if (!req.session.loggedin || !req.session.activeProjectId) return next();

  db.query(
    `SELECT role FROM project_invites
     WHERE project_id = ? AND username = ? AND status = 'accepted'`,
    [req.session.activeProjectId, req.session.username],
    (err, rows) => {
      if (!err && rows.length) {
        req.projectRole        = rows[0].role;
        res.locals.projectRole = rows[0].role;
        res.locals.canEdit     = ['admin', 'manager'].includes(rows[0].role);
      }
      next();
    }
  );
});

// Inject project list into sidebar 
app.use((req, res, next) => {
  if (!req.session.loggedin) return next();
  db.query(
    `SELECT p.id, p.name FROM projects p
     JOIN project_invites pi ON pi.project_id = p.id
     WHERE pi.username = ? AND pi.status = 'accepted'
     ORDER BY p.created_at DESC`,
    [req.session.username],
    (err, rows) => {
      res.locals.allProjects = err ? [] : rows;
      next();
    }
  );
});

// Inject unread notification count for the nav bell
app.use((req, res, next) => {
  if (!req.session.loggedin) return next();
  db.query(
    'SELECT COUNT(*) AS count FROM notifications WHERE username = ? AND is_read = FALSE',
    [req.session.username],
    (err, rows) => {
      res.locals.unreadCount = err ? 0 : rows[0].count;
      next();
    }
  );
});


function checkLoggedIn(req, res, next) {
  if (req.session.loggedin) {
    next();
  } else {
    req.session.error = 'Please Login!';
    res.redirect('/login');
  }
}

// Allows admin and manager within the active project
function checkCanEdit(req, res, next) {
  if (['admin', 'manager'].includes(req.projectRole)) return next();
  res.status(403).render('403');
}

const login          = require('./testmanager/routes/login')(db, checkLoggedIn);
const registerRoutes = require('./testmanager/routes/register');
const forgotPassword = require('./testmanager/routes/forgot-password')(db);

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Pass db to every request
app.use((req, res, next) => {
  req.db = db;
  next();
});

//View engine
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.get('/', (req, res) => {
  if (req.session.loggedin) return res.redirect('/dashboard');
  res.sendFile(path.join(__dirname, 'public', 'landing.html'));
});
app.get('/landing', (req, res) => res.sendFile(path.join(__dirname, 'public', 'landing.html')));
app.use('/register',         registerRoutes);
app.use('/forgot-password',  forgotPassword);
app.use(login);

//App routes
const projects      = require('./testmanager/routes/projects')(db, checkLoggedIn);
const dashboard     = require('./testmanager/routes/dashboard')(db, checkLoggedIn);
const suites        = require('./testmanager/routes/suites')(db, checkLoggedIn, checkCanEdit);
const tests         = require('./testmanager/routes/tests')(db, checkLoggedIn, checkCanEdit);
const tickets       = require('./testmanager/routes/tickets')(db, checkLoggedIn);
const profile       = require('./testmanager/routes/profile')(db, checkLoggedIn);
const notifications = require('./testmanager/routes/notifications')(db, checkLoggedIn);
const chatbot       = require('./testmanager/routes/chatbot')(db, checkLoggedIn);
const members       = require('./testmanager/routes/members')(db, checkLoggedIn);

app.use('/projects',      projects);
app.use('/dashboard',     dashboard);
app.use('/suites',        suites);
app.use('/tests',         tests);
app.use('/tickets',       tickets);
app.use('/profile',       profile);
app.use('/notifications', notifications);
app.use('/chatbot',       chatbot);
app.use('/members',       members);

// Due date notification checker 
function checkDueDates() {
  const sql = `
    SELECT p.id, p.name, p.due_date,
           DATEDIFF(p.due_date, CURDATE()) AS days_left
    FROM projects p
    WHERE p.due_date IS NOT NULL
      AND p.due_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 3 DAY)`;

  db.query(sql, (err, projects) => {
    if (err) return console.error('Due date check error:', err.message);

    projects.forEach(project => {
      db.query(
        `SELECT DISTINCT username FROM (
           SELECT sa.username FROM suite_assignments sa
           JOIN suites s ON s.id = sa.suite_id
           WHERE s.project_id = ?
           UNION
           SELECT pi.username FROM project_invites pi
           WHERE pi.project_id = ? AND pi.status = 'accepted'
             AND pi.role IN ('admin','manager')
         ) AS notify_users`,
        [project.id, project.id],
        (err, users) => {
          if (err) return;
          const daysText = project.days_left === 0 ? 'today'
            : project.days_left === 1 ? 'tomorrow'
              : `in ${project.days_left} days`;

          users.forEach(u => {
            db.query(
              `SELECT id FROM notifications
               WHERE username = ? AND type = 'project_due'
               AND message LIKE ? AND DATE(created_at) = CURDATE()`,
              [u.username, `%${project.name}%`],
              (err, existing) => {
                if (err || existing.length) return;
                notify(db, io, userSockets, {
                  username: u.username,
                  type:     'project_due',
                  message:  `Project "${project.name}" is due ${daysText}`,
                });
              }
            );
          });
        }
      );
    });
  });
}

checkDueDates();
setInterval(checkDueDates, 12 * 60 * 60 * 1000);

//Start server
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Running on http://localhost:${PORT}`);
});
