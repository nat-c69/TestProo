const express = require('express');

module.exports = function (db, checkLoggedIn) {
  const router = express.Router();

  router.get('/', checkLoggedIn, (req, res) => {
    const username = req.session.username;

    const sql = `
      SELECT p.*,
             COUNT(DISTINCT s.id)         AS suite_count,
             COUNT(DISTINCT t.id)         AS test_count,
             SUM(t.status = 'passed')     AS passed,
             SUM(t.status = 'failed')     AS failed,
             pi.role                      AS my_role
      FROM projects p
      JOIN project_invites pi ON pi.project_id = p.id
        AND pi.username = ? AND pi.status = 'accepted'
      LEFT JOIN suites s     ON s.project_id = p.id
      LEFT JOIN test_cases t ON t.suite_id   = s.id
      GROUP BY p.id, pi.role
      ORDER BY p.created_at DESC`;

    db.query(sql, [username], (err, projects) => {
      if (err) return res.status(500).send('DB error: ' + err.message);

      if (!projects.length) {
        return res.render('projects', { projects: [], isAdmin: false });
      }

      const projectIds = projects.map(p => p.id);
      db.query(
        `SELECT pi.project_id, pi.username, pi.status, pi.role, u.profile_picture
         FROM project_invites pi
         JOIN user u ON u.username = pi.username
         WHERE pi.project_id IN (?)`,
        [projectIds],
        (err, members) => {
          if (err) members = [];
          const memberMap = {};
          members.forEach(m => {
            if (!memberMap[m.project_id]) memberMap[m.project_id] = [];
            memberMap[m.project_id].push(m);
          });
          projects.forEach(p => { p.members = memberMap[p.id] || []; });
          res.render('projects', { projects });
        }
      );
    });
  });

  router.post('/', checkLoggedIn, (req, res) => {
    const { name, description, due_date } = req.body;
    const creator = req.session.username;
    
    if (due_date) {
      const selectedDate = new Date(due_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        return res.send('<script>alert("Error: Please select a due date that is after today."); window.history.back();</script>');
      }
    }

    db.query(
      'INSERT INTO projects (name, description, due_date, created_by) VALUES (?, ?, ?, ?)',
      [name, description || '', due_date || null, creator],
      (err, result) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        const newProjectId = result.insertId;

        db.query(
          `INSERT INTO project_invites (project_id, username, invited_by, status, role)
           VALUES (?, ?, ?, 'accepted', 'admin')`,
          [newProjectId, creator, creator],
          (err) => {
            if (err) console.error('Failed to auto-assign admin invite:', err.message);
            req.session.activeProjectId   = newProjectId;
            req.session.activeProjectName = name;
            res.redirect('/dashboard');
          }
        );
      }
    );
  });

  function verifyProjectAdmin(req, res, next) {
    const projectId = req.params.id;
    if (!projectId) return res.status(403).render('403');

    db.query(
      `SELECT role FROM project_invites WHERE project_id = ? AND username = ? AND status = 'accepted'`,
      [projectId, req.session.username],
      (err, rows) => {
        if (err || !rows.length || rows[0].role !== 'admin') {
          return res.status(403).render('403');
        }
        next();
      }
    );
  }

  router.post('/:id/edit', checkLoggedIn, verifyProjectAdmin, (req, res) => {
    const { name, description } = req.body;
    if (!name || !name.trim()) return res.redirect('/projects');

    db.query(
      'UPDATE projects SET name = ?, description = ? WHERE id = ?',
      [name.trim(), description || '', req.params.id],
      (err) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        if (req.session.activeProjectId == req.params.id) {
          req.session.activeProjectName = name.trim();
        }
        res.redirect('/projects');
      }
    );
  });

  router.post('/:id/delete', checkLoggedIn, verifyProjectAdmin, (req, res) => {
    db.query('DELETE FROM projects WHERE id = ?', [req.params.id], (err) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      if (req.session.activeProjectId == req.params.id) {
        req.session.activeProjectId   = null;
        req.session.activeProjectName = null;
      }
      res.redirect('/projects');
    });
  });

  function verifyProjectCanEdit(req, res, next) {
    const projectId = req.params.id;
    if (!projectId) return res.status(403).render('403');

    db.query(
      `SELECT role FROM project_invites WHERE project_id = ? AND username = ? AND status = 'accepted'`,
      [projectId, req.session.username],
      (err, rows) => {
        if (err || !rows.length || !['admin', 'manager'].includes(rows[0].role)) {
          return res.status(403).render('403');
        }
        next();
      }
    );
  }

  router.post('/:id/duedate', checkLoggedIn, verifyProjectCanEdit, (req, res) => {
    const { due_date } = req.body;
    
    if (due_date) {
      const selectedDate = new Date(due_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        return res.send('<script>alert("Error: Please select a due date that is after today."); window.history.back();</script>');
      }
    }

    db.query(
      'UPDATE projects SET due_date = ? WHERE id = ?',
      [due_date || null, req.params.id],
      (err) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        res.redirect('/projects');
      }
    );
  });

  router.post('/switch', checkLoggedIn, (req, res) => {
    const { projectId } = req.body;
    if (!projectId) return res.redirect('/projects');

    db.query(
      `SELECT p.id, p.name
       FROM projects p
       JOIN project_invites pi ON pi.project_id = p.id
       WHERE p.id = ? AND pi.username = ? AND pi.status = 'accepted'`,
      [projectId, req.session.username],
      (err, rows) => {
        if (err || !rows.length) return res.redirect('/projects');
        req.session.activeProjectId   = rows[0].id;
        req.session.activeProjectName = rows[0].name;
        res.redirect('/dashboard');
      }
    );
  });

  router.post('/:id/invite', checkLoggedIn, verifyProjectAdmin, (req, res) => {
    const projectId  = req.params.id;
    const { email, role } = req.body;
    const invitedBy  = req.session.username;
    const inviteRole = ['manager', 'tester'].includes(role) ? role : 'tester';

    if (!email || !email.trim()) {
      req.session.inviteError = 'Please enter an email address.';
      return res.redirect('/projects');
    }

    db.query('SELECT username FROM user WHERE email = ?', [email.trim()], (err, users) => {
      if (err) return res.status(500).send('DB error: ' + err.message);

      if (!users.length) {
        req.session.inviteError = `No user found with email "${email.trim()}".`;
        return res.redirect('/projects');
      }

      const invitedUsername = users[0].username;

      if (invitedUsername === invitedBy) {
        req.session.inviteError = 'You cannot invite yourself.';
        return res.redirect('/projects');
      }

      db.query(
        'SELECT id, status FROM project_invites WHERE project_id = ? AND username = ?',
        [projectId, invitedUsername],
        (err, existing) => {
          if (err) return res.status(500).send('DB error: ' + err.message);

          if (existing.length) {
            const statusMsg = existing[0].status === 'accepted' ? 'already a member' : 'already has a pending invite';
            req.session.inviteError = `"${invitedUsername}" is ${statusMsg} of this project.`;
            return res.redirect('/projects');
          }

          db.query(
            `INSERT INTO project_invites (project_id, username, invited_by, status, role)
             VALUES (?, ?, ?, 'pending', ?)`,
            [projectId, invitedUsername, invitedBy, inviteRole],
            (err, result) => {
              if (err) return res.status(500).send('DB error: ' + err.message);
              const inviteId = result.insertId;

              db.query('SELECT name FROM projects WHERE id = ?', [projectId], (err, projRows) => {
                const projectName = (!err && projRows.length) ? projRows[0].name : 'a project';
                const { notify } = require('./notify');
                const io          = req.app.get('io');
                const userSockets = req.app.get('userSockets');

                notify(db, io, userSockets, {
                  username:     invitedUsername,
                  type:         'project_invite',
                  message:      `${invitedBy} invited you to join project "${projectName}" as ${inviteRole}`,
                  reference_id: inviteId,
                });

                req.session.inviteSuccess = `Invite sent to "${invitedUsername}" as ${inviteRole}.`;
                res.redirect('/projects');
              });
            }
          );
        }
      );
    });
  });

  return router;
};
