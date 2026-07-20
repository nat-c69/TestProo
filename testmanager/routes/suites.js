const express = require('express');

module.exports = function (db, checkLoggedIn, checkCanEdit) {
  const router = express.Router();

  // admin/managersee all suites in active project
  // tester only see suites they are assigned to
  router.get('/', checkLoggedIn, (req, res) => {
    const canEdit   = ['admin', 'manager'].includes(req.projectRole);
    const username  = req.session.username;
    const projectId = req.session.activeProjectId || null;

    if (!projectId) return res.redirect('/projects');

    const sql = canEdit
      ? `SELECT s.id, s.name, s.description, s.project_id,
                COUNT(DISTINCT t.id)              AS total,
                SUM(t.status = 'passed')          AS passed,
                SUM(t.status = 'failed')          AS failed,
                (SELECT GROUP_CONCAT(sa.username ORDER BY sa.username SEPARATOR ', ')
                 FROM suite_assignments sa WHERE sa.suite_id = s.id) AS assignees
         FROM suites s
         LEFT JOIN test_cases t ON t.suite_id = s.id
         WHERE s.project_id = ?
         GROUP BY s.id, s.name, s.description, s.project_id
         ORDER BY s.id`

      : `SELECT s.id, s.name, s.description, s.project_id,
                COUNT(DISTINCT t.id)              AS total,
                SUM(t.status = 'passed')          AS passed,
                SUM(t.status = 'failed')          AS failed,
                NULL                              AS assignees
         FROM suites s
         JOIN suite_assignments sa ON sa.suite_id = s.id AND sa.username = ?
         LEFT JOIN test_cases t ON t.suite_id = s.id
         WHERE s.project_id = ?
         GROUP BY s.id, s.name, s.description, s.project_id
         ORDER BY s.id`;

    const params = canEdit ? [projectId] : [username, projectId];

    db.query(sql, params, (err, suites) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      res.render('suites', { suites, canEdit, projectId });
    });
  });

  router.post('/', checkLoggedIn, checkCanEdit, (req, res) => {
    const { name, description, project_id } = req.body;
    const pid = project_id || req.session.activeProjectId || null;
    db.query(
      'INSERT INTO suites (name, description, project_id) VALUES (?, ?, ?)',
      [name, description || '', pid],
      (err, result) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        
        const suiteId = result.insertId;
        if (pid) {
          db.query(
            `SELECT username FROM project_invites WHERE project_id = ? AND role = 'admin' AND status = 'accepted'`,
            [pid],
            (err, admins) => {
              if (!err && admins.length) {
                const values = admins.map(a => [suiteId, a.username]);
                db.query('INSERT IGNORE INTO suite_assignments (suite_id, username) VALUES ?', [values]);
              }
            }
          );
        }
        
        res.redirect('/suites');
      }
    );
  });

  router.post('/delete/:id', checkLoggedIn, checkCanEdit, (req, res) => {
    db.query('DELETE FROM suites WHERE id = ?', [req.params.id], (err) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      res.redirect('/suites');
    });
  });

  router.post('/:id/edit', checkLoggedIn, checkCanEdit, (req, res) => {
    const { name, description } = req.body;
    db.query('UPDATE suites SET name = ?, description = ? WHERE id = ?', [name, description || '', req.params.id], (err) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      res.redirect('/suites');
    });
  });

  router.get('/:id/assign', checkLoggedIn, checkCanEdit, (req, res) => {
    const suiteSQL    = 'SELECT * FROM suites WHERE id = ?';
    const assignedSQL = 'SELECT username FROM suite_assignments WHERE suite_id = ?';

    db.query(suiteSQL, [req.params.id], (err, suiteRows) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      if (!suiteRows.length) return res.redirect('/suites');
      const suite = suiteRows[0];

      const membersSQL = `
        SELECT u.username, pi.role AS projectRole, u.profile_picture
        FROM user u
        JOIN project_invites pi ON pi.username = u.username
        WHERE pi.project_id = ? AND pi.status = 'accepted'
        ORDER BY u.username`;

      db.query(membersSQL, [suite.project_id], (err, testers) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        db.query(assignedSQL, [req.params.id], (err, assignedRows) => {
          if (err) return res.status(500).send('DB error: ' + err.message);
          const assigned = assignedRows.map(r => r.username);
          res.render('suite-assign', { suite, testers, assigned });
        });
      });
    });
  });

  router.post('/:id/assign', checkLoggedIn, checkCanEdit, (req, res) => {
    const suiteId = req.params.id;
    let selected = req.body.testers || [];
    if (!Array.isArray(selected)) selected = [selected];

    db.query('SELECT project_id FROM suites WHERE id = ?', [suiteId], (err, suiteRows) => {
      if (err || !suiteRows.length) return res.redirect('/suites');
      const pid = suiteRows[0].project_id;

      db.query(
        `SELECT username FROM project_invites WHERE project_id = ? AND role = 'admin' AND status = 'accepted'`,
        [pid],
        (err, admins) => {
          if (!err && admins.length) {
            admins.forEach(a => {
              if (!selected.includes(a.username)) selected.push(a.username);
            });
          }

          db.query('DELETE FROM suite_assignments WHERE suite_id = ?', [suiteId], (err) => {
            if (err) return res.status(500).send('DB error: ' + err.message);
            if (!selected.length) return res.redirect('/suites');

            const values = selected.map(u => [suiteId, u]);
            db.query(
              'INSERT INTO suite_assignments (suite_id, username) VALUES ?',
              [values],
              (err) => {
                if (err) return res.status(500).send('DB error: ' + err.message);
                const { notify } = require('./notify');
                db.query('SELECT name FROM suites WHERE id = ?', [suiteId], (err, sRows) => {
                  if (!err && sRows.length) {
                    const suiteName   = sRows[0].name;
                    const io          = req.app.get('io');
                    const userSockets = req.app.get('userSockets');

                    selected.forEach(username => {
                      if (username === req.session.username) return;
                      notify(db, io, userSockets, {
                        username,
                        type:    'suite_assigned',
                        message: `You were assigned to suite "${suiteName}"`,
                      });
                    });
                  }
                });

                res.redirect('/suites');
              }
            );
          });
        }
      );
    });
  });

  return router;
};