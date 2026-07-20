const express = require('express');
const upload = require('./upload');

module.exports = function (db, checkLoggedIn, checkCanEdit) {
  const router = express.Router();

  function getActiveProjectId(req, res) {
    const projectId = req.session.activeProjectId || null;
    if (!projectId) {
      res.redirect('/projects');
      return null;
    }
    return projectId;
  }

  function ensureSuiteInActiveProject(req, res, suiteId, next) {
    const projectId = getActiveProjectId(req, res);
    if (!projectId) return;

    db.query(
      'SELECT id FROM suites WHERE id = ? AND project_id = ?',
      [suiteId, projectId],
      (err, rows) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        if (!rows.length) return res.status(403).render('403');
        next();
      }
    );
  }

  function loadAccessibleTest(req, res, testId, next) {
    const projectId = getActiveProjectId(req, res);
    if (!projectId) return;

    const canEdit = ['admin', 'manager'].includes(req.projectRole);
    db.query(
      `SELECT t.*, s.name AS suiteName
       FROM test_cases t
       JOIN suites s ON s.id = t.suite_id
       WHERE t.id = ? AND s.project_id = ?`,
      [testId, projectId],
      (err, rows) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        if (!rows.length) return res.redirect('/tests');

        const test = rows[0];
        if (canEdit) return next(test, canEdit);

        db.query(
          'SELECT id FROM suite_assignments WHERE suite_id = ? AND username = ?',
          [test.suite_id, req.session.username],
          (err, assignRows) => {
            if (err) return res.status(500).send('DB error: ' + err.message);
            if (!assignRows.length) return res.status(403).render('403');
            next(test, canEdit);
          }
        );
      }
    );
  }

  //List tests
  router.get('/', checkLoggedIn, (req, res) => {
    const { suite, status, priority } = req.query;
    const canEdit   = ['admin', 'manager'].includes(req.projectRole);
    const username  = req.session.username;
    const projectId = req.session.activeProjectId || null;

    // Always require an active project
    if (!projectId) return res.redirect('/projects');

    const conditions = ['s.project_id = ?'];
    const params     = [projectId];

    if (!canEdit) {
      conditions.push('t.suite_id IN (SELECT suite_id FROM suite_assignments WHERE username = ?)');
      params.push(username);
    }
    if (suite)    { conditions.push('t.suite_id = ?'); params.push(suite); }
    if (status)   { conditions.push('t.status = ?');   params.push(status); }
    if (priority) { conditions.push('t.priority = ?'); params.push(priority); }

    const where   = 'WHERE ' + conditions.join(' AND ');
    const testSQL = `SELECT t.*, s.name AS suiteName FROM test_cases t
                      JOIN suites s ON s.id = t.suite_id ${where} ORDER BY t.id`;

    const suiteSQL    = canEdit
      ? 'SELECT id, name FROM suites WHERE project_id = ? ORDER BY id'
      : 'SELECT s.id, s.name FROM suites s JOIN suite_assignments sa ON sa.suite_id = s.id AND sa.username = ? WHERE s.project_id = ? ORDER BY s.id';
    const suiteParams = canEdit ? [projectId] : [username, projectId];

    db.query(testSQL, params, (err, tests) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      db.query(suiteSQL, suiteParams, (err, suites) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        const mapped = tests.map(t => ({
          ...t,
          suite: { id: t.suite_id, name: t.suiteName }
        }));
        res.render('tests', { tests: mapped, suites, filters: { suite, status, priority }, canEdit });
      });
    });
  });

  router.get('/new', checkLoggedIn, checkCanEdit, (req, res) => {
    const projectId = getActiveProjectId(req, res);
    if (!projectId) return;

    db.query('SELECT id, name FROM suites WHERE project_id = ? ORDER BY id', [projectId], (err, suites) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      res.render('test-create', { test: null, suites, action: '/tests' });
    });
  });

  router.post('/', checkLoggedIn, checkCanEdit, upload.single('attachment'), (req, res) => {
    const { title, suiteId, priority, status, steps, expected } = req.body;
    const attachment = req.file ? req.file.filename : null;
    ensureSuiteInActiveProject(req, res, suiteId, () => {
      db.query(
        `INSERT INTO test_cases (suite_id, title, priority, status, steps, expected, attachment)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [suiteId, title, priority || 'medium', status || 'pending',
         steps || '', expected || '', attachment],
        (err) => {
          if (err) return res.status(500).send('DB error: ' + err.message);
          res.redirect('/tests');
        }
      );
    });
  });

  router.get('/:id/edit', checkLoggedIn, checkCanEdit, (req, res) => {
    const projectId = getActiveProjectId(req, res);
    if (!projectId) return;

    db.query(
      `SELECT t.*
       FROM test_cases t
       JOIN suites s ON s.id = t.suite_id
       WHERE t.id = ? AND s.project_id = ?`,
      [req.params.id, projectId],
      (err, rows) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        if (!rows.length) return res.redirect('/tests');
        const test = rows[0];
        db.query('SELECT id, name FROM suites WHERE project_id = ? ORDER BY id', [projectId], (err, suites) => {
          if (err) return res.status(500).send('DB error: ' + err.message);
          res.render('test-create', {
            test,
            suites,
            action: `/tests/${test.id}`,
          });
        });
      }
    );
  });

  router.post('/:id', checkLoggedIn, checkCanEdit, upload.single('attachment'), (req, res) => {
    const { title, suiteId, priority, status, steps, expected } = req.body;
    let query = `UPDATE test_cases SET suite_id=?, title=?, priority=?, status=?, steps=?, expected=?`;
    const params = [suiteId, title, priority, status, steps || '', expected || ''];
    
    if (req.file) {
      query += `, attachment=?`;
      params.push(req.file.filename);
    }
    
    query += ` WHERE id=? AND suite_id IN (SELECT id FROM suites WHERE project_id = ?)`;
    params.push(req.params.id, req.session.activeProjectId);

    ensureSuiteInActiveProject(req, res, suiteId, () => {
      db.query(query, params, (err, result) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        if (!result.affectedRows) return res.status(403).render('403');
        res.redirect('/tests');
      });
    });
  });

  router.post('/delete/:id', checkLoggedIn, checkCanEdit, (req, res) => {
    const projectId = getActiveProjectId(req, res);
    if (!projectId) return;

    db.query(
      `DELETE t FROM test_cases t
       JOIN suites s ON s.id = t.suite_id
       WHERE t.id = ? AND s.project_id = ?`,
      [req.params.id, projectId],
      (err) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        res.redirect('/tests');
      }
    );
  });

  router.get('/:id/view', checkLoggedIn, (req, res) => {
    loadAccessibleTest(req, res, req.params.id, (test, canEdit) => {
      db.query(
        `SELECT r.*, u.profile_picture AS user_record_avatar
         FROM test_results r
         LEFT JOIN user u ON u.username = r.user_record
         WHERE r.test_case_id = ?
         ORDER BY r.created_at DESC`,
        [test.id],
        (err, resultRows) => {
          if (err) return res.status(500).send('DB error: ' + err.message);
          test.results = resultRows;
          res.render('test-detail', { test, canEdit });
        }
      );
    });
  });

  router.post('/:id/result', checkLoggedIn, upload.single('attachment'), (req, res) => {
    const { status, actual_steps, actual_result } = req.body;
    const allowed = ['passed', 'failed', 'pending'];
    if (!allowed.includes(status)) return res.status(400).send('Invalid status');
    if (!actual_steps || !actual_steps.trim() || !actual_result || !actual_result.trim()) {
      return res.status(400).send('Actual steps and actual result are required fields.');
    }
    const user_record = req.session.username;

    const attachment = req.file ? req.file.filename : null;

    loadAccessibleTest(req, res, req.params.id, (test) => {
      db.query(
        `INSERT INTO test_results (test_case_id, status, actual_steps, actual_result, user_record, attachment)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [test.id, status, actual_steps || '', actual_result || '', user_record, attachment],
        (err) => {
          if (err) return res.status(500).send('DB error: ' + err.message);

          // Update the status on the test case itself
          db.query(`UPDATE test_cases SET status = ? WHERE id = ?`, [status, test.id], (err) => {
            if (err) return res.status(500).send('DB error: ' + err.message);

            if (status === 'passed') {
              const { notify } = require('./notify');
              const suiteId = test.suite_id;

              db.query(
                `SELECT COUNT(*) AS total, SUM(status = 'passed') AS passed
                 FROM test_cases WHERE suite_id = ?`,
                [suiteId],
                (err, stats) => {
                  if (err) return;
                  const { total, passed } = stats[0];

                  if (total > 0 && Number(total) === Number(passed)) {
                    db.query('SELECT name, project_id FROM suites WHERE id = ?', [suiteId], (err, suiteRows) => {
                      if (err || !suiteRows.length) return;
                      const { name: suiteName, project_id } = suiteRows[0];
                      const io          = req.app.get('io');
                      const userSockets = req.app.get('userSockets');
                      
                      db.query(
                        `SELECT DISTINCT username FROM (
                           SELECT sa.username FROM suite_assignments sa WHERE sa.suite_id = ?
                           UNION
                           SELECT pi.username FROM project_invites pi
                           WHERE pi.project_id = ? AND pi.status = 'accepted'
                             AND pi.role IN ('admin','manager')
                         ) AS notify_users`,
                        [suiteId, project_id],
                        (err, users) => {
                          if (err) return;
                          users.forEach(u => {
                            notify(db, io, userSockets, {
                              username: u.username,
                              type:     'suite_completed',
                              message:  `Suite "${suiteName}" — all ${total} tests passed`,
                            });
                          });
                        }
                      );
                    });
                  }
                }
              );
            }

            res.redirect('/tests/' + test.id + '/view');
          });
        }
      );
    });
  });

  return router;
};
