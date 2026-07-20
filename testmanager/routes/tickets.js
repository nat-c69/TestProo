const express = require('express');
const upload = require('./upload');

module.exports = function (db, checkLoggedIn) {
  const router = express.Router();

  function verifyTicketAccess(req, res, next) {
    const ticketId = req.params.id;
    if (!ticketId) return res.status(403).render('403');

    db.query(
      `SELECT s.project_id 
       FROM tickets tk
       JOIN test_cases tc ON tc.id = tk.test_case_id
       JOIN suites s ON s.id = tc.suite_id
       WHERE tk.id = ?`,
      [ticketId],
      (err, rows) => {
        if (err || !rows.length) return res.redirect('/tickets');

        db.query(
          `SELECT role FROM project_invites WHERE project_id = ? AND username = ? AND status = 'accepted'`,
          [rows[0].project_id, req.session.username],
          (err, invRows) => {
            if (err || !invRows.length) return res.status(403).render('403');
            req.ticketRole = invRows[0].role;
            next();
          }
        );
      }
    );
  }

  router.get('/', checkLoggedIn, (req, res) => {
    const { status, severity } = req.query;
    const username = req.session.username;
    const projectId = req.session.activeProjectId || null;

    const conditions = [];
    const params = [];

    // Ensure the user can only see tickets for projects they are a member of
    conditions.push(`s.project_id IN (SELECT project_id FROM project_invites WHERE username = ? AND status = 'accepted')`);
    params.push(username);

    // If they have an active project selected, only show tickets for that project
    if (projectId) {
      conditions.push('s.project_id = ?');
      params.push(projectId);
    }

    if (status) { conditions.push('tk.status = ?'); params.push(status); }
    if (severity) { conditions.push('tk.severity = ?'); params.push(severity); }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const sql = `
      SELECT tk.*,
             tc.title AS test_title,
             tc.status AS test_status,
             s.name AS suite_name,
             COUNT(c.id) AS comment_count
      FROM tickets tk
      JOIN test_cases tc ON tc.id = tk.test_case_id
      JOIN suites s      ON s.id  = tc.suite_id
      LEFT JOIN ticket_comments c ON c.ticket_id = tk.id
      ${where}
      GROUP BY tk.id
      ORDER BY tk.created_at DESC`;

    db.query(sql, params, (err, tickets) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      res.render('tickets', { tickets, filters: { status, severity } });
    });
  });

  router.get('/new', checkLoggedIn, (req, res) => {
    const { testId } = req.query;
    if (!testId) return res.redirect('/tickets');

    db.query(
      `SELECT t.*, s.name AS suiteName, s.project_id 
       FROM test_cases t 
       JOIN suites s ON s.id = t.suite_id 
       WHERE t.id = ?`,
      [testId],
      (err, rows) => {
        if (err || !rows.length) return res.redirect('/tickets');

        db.query(
          `SELECT role FROM project_invites WHERE project_id = ? AND username = ? AND status = 'accepted'`,
          [rows[0].project_id, req.session.username],
          (err, invRows) => {
            if (err || !invRows.length) return res.status(403).render('403');
            res.render('ticket-new', { test: rows[0], sessionUser: req.session.username });
          }
        );
      }
    );
  });

  router.post('/', checkLoggedIn, upload.single('attachment'), (req, res) => {
    const { test_case_id, title, description, severity } = req.body;
    const raised_by = req.session.username;
    const attachment = req.file ? req.file.filename : null;

    db.query(
      `SELECT s.project_id
       FROM test_cases tc
       JOIN suites s ON s.id = tc.suite_id
       JOIN project_invites pi ON pi.project_id = s.project_id
       WHERE tc.id = ? AND pi.username = ? AND pi.status = 'accepted'`,
      [test_case_id, raised_by],
      (err, rows) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        if (!rows.length) return res.status(403).render('403');

        db.query(
          'INSERT INTO tickets (test_case_id, title, description, severity, raised_by, attachment) VALUES (?, ?, ?, ?, ?, ?)',
          [test_case_id, title, description || '', severity || 'medium', raised_by, attachment],
          (err, result) => {
            if (err) return res.status(500).send('DB error: ' + err.message);
            res.redirect('/tickets/' + result.insertId);
          }
        );
      }
    );
  });

  //Check similar tickets
  router.get('/check-duplicates', checkLoggedIn, (req, res) => {
    const { query } = req.query;
    if (!query || query.trim().length < 3) return res.json([]);

    const stopWords = new Set(['error', 'failed', 'fail', 'issue', 'bug', 'not', 'working', 'the', 'and', 
      'with', 'for', 'function', 'test', 'case', 'is', 'are', 'was', 'were', 'to', 'in', 'on', 'at', 'unable']);
    const words = query.toLowerCase().split(/\W+/).filter(w => w.length > 2 && !stopWords.has(w));

    if (words.length === 0) return res.json([]);
    const cleanQuery = words.join(' ');

    const sql = `
      SELECT tk.id, tk.title, tk.status, tk.severity
      FROM tickets tk
      JOIN test_cases tc ON tc.id = tk.test_case_id
      JOIN suites s ON s.id = tc.suite_id
      WHERE MATCH(tk.title, tk.description) AGAINST(? IN BOOLEAN MODE)
        AND s.project_id IN (SELECT project_id FROM project_invites WHERE username = ? AND status = 'accepted')
      LIMIT 5
    `;

    db.query(sql, [cleanQuery, req.session.username], (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(results);
    });
  });

  router.get('/:id', checkLoggedIn, verifyTicketAccess, (req, res) => {
    const ticketSQL = `
      SELECT tk.*,
             tc.title         AS test_title,
             tc.status        AS test_status,
             tc.steps         AS test_steps,
             tc.expected      AS test_expected,
             (SELECT actual_result FROM test_results WHERE test_case_id = tc.id ORDER BY created_at DESC LIMIT 1) AS test_actual_result,
             s.name           AS suite_name
      FROM tickets tk
      JOIN test_cases tc ON tc.id = tk.test_case_id
      JOIN suites s      ON s.id  = tc.suite_id
      WHERE tk.id = ?`;

    db.query(ticketSQL, [req.params.id], (err, ticketRows) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      if (!ticketRows.length) return res.redirect('/tickets');
      db.query(
        `SELECT c.*, u.profile_picture FROM ticket_comments c 
        LEFT JOIN user u ON c.author = u.username WHERE c.ticket_id = ? 
        ORDER BY c.created_at ASC`,
        [req.params.id],
        (err, comments) => {
          if (err) return res.status(500).send('DB error: ' + err.message);
          const canDelete = ['admin', 'manager'].includes(req.ticketRole);
          res.render('ticket-detail', { ticket: ticketRows[0], comments, canDelete });
        }
      );
    });
  });

  router.post('/:id/status', checkLoggedIn, verifyTicketAccess, (req, res) => {
    const { status } = req.body;
    const allowed = ['open', 'in_progress', 'resolved', 'closed'];
    if (!allowed.includes(status)) return res.status(400).send('Invalid status');
    db.query('UPDATE tickets SET status = ? WHERE id = ?', [status, req.params.id], (err) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      res.redirect('/tickets/' + req.params.id);
    });
  });

  router.post('/:id/comments', checkLoggedIn, verifyTicketAccess, (req, res) => {
    const author = req.session.username;
    const { comment } = req.body;

    if (!comment || !comment.trim()) return res.redirect('/tickets/' + req.params.id);
    db.query(
      'INSERT INTO ticket_comments (ticket_id, author, comment) VALUES (?, ?, ?)',
      [req.params.id, author, comment.trim()],
      (err) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        res.redirect('/tickets/' + req.params.id + '#comments');
      }
    );
  });

  router.post('/:id/delete', checkLoggedIn, verifyTicketAccess, (req, res) => {
    if (!['admin', 'manager'].includes(req.ticketRole)) {
      return res.status(403).render('403');
    }
    db.query('DELETE FROM tickets WHERE id = ?', [req.params.id], (err) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      res.redirect('/tickets');
    });
  });

  return router;
};

