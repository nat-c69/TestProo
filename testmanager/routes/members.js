const express = require('express');

module.exports = function (db, checkLoggedIn) {
  const router = express.Router();
  function verifyMember(req, res, next) {
    const projectId = req.params.projectId;
    if (!projectId) return res.status(403).render('403');

    db.query(
      `SELECT role FROM project_invites WHERE project_id = ? AND username = ? AND status = 'accepted'`,
      [projectId, req.session.username],
      (err, rows) => {
        if (err || !rows.length) return res.status(403).render('403');
        req.memberRole = rows[0].role;
        next();
      }
    );
  }

  function verifyAdmin(req, res, next) {
    const projectId = req.params.projectId;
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

  router.get('/:projectId/view', checkLoggedIn, verifyMember, (req, res) => {
    const { projectId } = req.params;

    db.query('SELECT id, name FROM projects WHERE id = ?', [projectId], (err, projRows) => {
      if (err || !projRows.length) return res.redirect('/projects');

      db.query(
        `SELECT pi.username, pi.role, pi.status, u.profile_picture, u.email
         FROM project_invites pi
         JOIN user u ON u.username = pi.username
         WHERE pi.project_id = ?
         ORDER BY FIELD(pi.role, 'admin', 'manager', 'tester'), pi.username`,
        [projectId],
        (err, members) => {
          if (err) return res.status(500).send('DB error: ' + err.message);

          res.render('members', {
            project:     projRows[0],
            members,
            viewOnly:    true,
            currentUser: req.session.username,
          });
        }
      );
    });
  });

  router.get('/:projectId', checkLoggedIn, verifyAdmin, (req, res) => {
    const { projectId } = req.params;

    db.query('SELECT id, name FROM projects WHERE id = ?', [projectId], (err, projRows) => {
      if (err || !projRows.length) return res.redirect('/projects');

      db.query(
        `SELECT pi.username, pi.role, pi.status, u.profile_picture, u.email
         FROM project_invites pi
         JOIN user u ON u.username = pi.username
         WHERE pi.project_id = ?
         ORDER BY FIELD(pi.role, 'admin', 'manager', 'tester'), pi.username`,
        [projectId],
        (err, members) => {
          if (err) return res.status(500).send('DB error: ' + err.message);

          const flashError   = req.session.memberError   || null;
          const flashSuccess = req.session.memberSuccess || null;
          delete req.session.memberError;
          delete req.session.memberSuccess;

          res.render('members', {
            project:      projRows[0],
            members,
            flashError,
            flashSuccess,
            currentUser:  req.session.username,
          });
        }
      );
    });
  });

  router.post('/:projectId/assign-role', checkLoggedIn, verifyAdmin, (req, res) => {
    const { projectId } = req.params;
    const { username, role } = req.body;
    const validRoles = ['manager', 'tester'];

    if (!validRoles.includes(role)) {
      req.session.memberError = 'Invalid role.';
      return res.redirect(`/members/${projectId}`);
    }

    if (username === req.session.username && role !== 'admin') {
      db.query(
        `SELECT COUNT(*) AS adminCount FROM project_invites
         WHERE project_id = ? AND role = 'admin' AND status = 'accepted'`,
        [projectId],
        (err, rows) => {
          if (!err && rows[0].adminCount <= 1) {
            req.session.memberError = 'You cannot remove yourself as the only admin.';
            return res.redirect(`/members/${projectId}`);
          }
          doUpdate();
        }
      );
    } else {
      doUpdate();
    }

    function doUpdate() {
      db.query(
        `UPDATE project_invites SET role = ?
         WHERE project_id = ? AND username = ? AND status = 'accepted'`,
        [role, projectId, username],
        (err, result) => {
          if (err) return res.status(500).send('DB error: ' + err.message);
          if (!result.affectedRows) {
            req.session.memberError = `Member "${username}" not found in this project.`;
          } else {
            req.session.memberSuccess = `Role for "${username}" updated to ${role}.`;
          }
          res.redirect(`/members/${projectId}`);
        }
      );
    }
  });

  router.post('/:projectId/remove', checkLoggedIn, verifyAdmin, (req, res) => {
    const { projectId } = req.params;
    const { username }  = req.body;

    if (username === req.session.username) {
      req.session.memberError = 'You cannot remove yourself from the project.';
      return res.redirect(`/members/${projectId}`);
    }

    db.query(
      `DELETE sa FROM suite_assignments sa
       JOIN suites s ON s.id = sa.suite_id
       WHERE s.project_id = ? AND sa.username = ?`,
      [projectId, username],
      (err) => {
        if (err) return res.status(500).send('DB error: ' + err.message);

        db.query(
          'DELETE FROM project_invites WHERE project_id = ? AND username = ?',
          [projectId, username],
          (err) => {
            if (err) return res.status(500).send('DB error: ' + err.message);
            req.session.memberSuccess = `"${username}" has been removed from the project.`;
            res.redirect(`/members/${projectId}`);
          }
        );
      }
    );
  });

  return router;
};
