const express = require('express');

module.exports = function (db, checkLoggedIn) {
  const router = express.Router();

  router.get('/', checkLoggedIn, (req, res) => {
    const canEdit   = ['admin', 'manager'].includes(req.projectRole);
    const username  = req.session.username;
    const projectId = req.session.activeProjectId || null;

    if (!projectId) return res.redirect('/projects');

    const roleClause = canEdit
      ? ''
      : 'AND s.id IN (SELECT suite_id FROM suite_assignments WHERE username = ?)';
    const roleParam = canEdit ? [] : [username];

    const baseParams = [projectId, ...roleParam];

    const statsSQL = `
      SELECT COUNT(DISTINCT t.id)       AS totalTests,
             SUM(t.status = 'passed')   AS passed,
             SUM(t.status = 'failed')   AS failed,
             SUM(t.status = 'pending')  AS pending
      FROM test_cases t
      JOIN suites s ON s.id = t.suite_id
      WHERE s.project_id = ? ${roleClause}`;

    const suitesSQL = `
      SELECT s.id, s.name, s.description,
             COUNT(DISTINCT t.id)       AS total,
             SUM(t.status = 'passed')   AS passed,
             SUM(t.status = 'failed')   AS failed
      FROM suites s
      LEFT JOIN test_cases t ON t.suite_id = s.id
      WHERE s.project_id = ? ${roleClause}
      GROUP BY s.id, s.name, s.description
      ORDER BY s.id`;

    const testCasesSQL = `
      SELECT t.id, t.suite_id AS suiteId, t.status, t.title
      FROM test_cases t
      JOIN suites s ON s.id = t.suite_id
      WHERE s.project_id = ? ${roleClause}
      ORDER BY t.id`;

    db.query(statsSQL, baseParams, (err, statsRows) => {
      if (err) return res.status(500).send('DB error: ' + err.message);
      db.query(suitesSQL, baseParams, (err, suites) => {
        if (err) return res.status(500).send('DB error: ' + err.message);
        db.query(testCasesSQL, baseParams, (err, testCases) => {
          if (err) return res.status(500).send('DB error: ' + err.message);
          res.render('dashboard', {
            ...statsRows[0],
            suites,
            testCases,
            canEdit,
            projectId,
          });
        });
      });
    });
  });

  return router;
};