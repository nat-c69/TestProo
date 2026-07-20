const express = require('express');

module.exports = function (db, checkLoggedIn) {
  const router = express.Router();

  router.get('/', checkLoggedIn, (req, res) => {
    db.query(
      "UPDATE notifications SET is_read = TRUE WHERE username = ? AND type != 'project_invite'",
      [req.session.username],
      (err) => {
        if (err) console.error('Failed to auto-mark notifications as read:', err.message);

        db.query(
          'SELECT * FROM notifications WHERE username = ? ORDER BY created_at DESC LIMIT 50',
          [req.session.username],
          (err, notifications) => {
            if (err) return res.status(500).send('DB error');
            res.render('notifications', {
              page: 'notifications',
              title: 'Notifications',
              notifications,
            });
          }
        );
      }
    );
  });

  router.post('/:id/accept-invite', checkLoggedIn, (req, res) => {
    const notifId = req.params.id;
    const username = req.session.username;

    db.query(
      'SELECT * FROM notifications WHERE id = ? AND username = ? AND type = ?',
      [notifId, username, 'project_invite'],
      (err, rows) => {
        if (err || !rows.length) return res.status(400).json({ ok: false, error: 'Notification not found.' });

        const inviteId = rows[0].reference_id;
        if (!inviteId) return res.status(400).json({ ok: false, error: 'Invalid invite reference.' });

        db.query(
          "UPDATE project_invites SET status = 'accepted' WHERE id = ? AND username = ?",
          [inviteId, username],
          (err, result) => {
            if (err) return res.status(500).json({ ok: false, error: err.message });
            if (!result.affectedRows) return res.status(400).json({ ok: false, error: 'Invite not found or already processed.' });

            db.query('UPDATE notifications SET is_read = TRUE WHERE id = ?', [notifId]);

            db.query(
              `SELECT p.name, pi.invited_by
               FROM project_invites pi
               JOIN projects p ON p.id = pi.project_id
               WHERE pi.id = ?`,
              [inviteId],
              (err, invRows) => {
                if (!err && invRows.length) {
                  const { notify } = require('./notify');
                  const io          = req.app.get('io');
                  const userSockets = req.app.get('userSockets');

                  notify(db, io, userSockets, {
                    username: invRows[0].invited_by,
                    type:     'invite_accepted',
                    message:  `${username} accepted your invite to project "${invRows[0].name}"`,
                  });
                }
              }
            );

            res.json({ ok: true, action: 'accepted' });
          }
        );
      }
    );
  });

  router.post('/:id/decline-invite', checkLoggedIn, (req, res) => {
    const notifId = req.params.id;
    const username = req.session.username;
    db.query(
      'SELECT * FROM notifications WHERE id = ? AND username = ? AND type = ?',
      [notifId, username, 'project_invite'],
      (err, rows) => {
        if (err || !rows.length) return res.status(400).json({ ok: false, error: 'Notification not found.' });

        const inviteId = rows[0].reference_id;
        if (!inviteId) return res.status(400).json({ ok: false, error: 'Invalid invite reference.' });

        db.query(
          "DELETE FROM project_invites WHERE id = ? AND username = ?",
          [inviteId, username],
          (err, result) => {
            if (err) return res.status(500).json({ ok: false, error: err.message });
            if (!result.affectedRows) return res.status(400).json({ ok: false, error: 'Invite not found or already processed.' });

            db.query('UPDATE notifications SET is_read = TRUE WHERE id = ?', [notifId]);

            res.json({ ok: true, action: 'declined' });
          }
        );
      }
    );
  });

  router.post('/delete-selected', checkLoggedIn, (req, res) => {
    const { ids } = req.body;          
    const username = req.session.username;

    if (!Array.isArray(ids) || !ids.length) {
      return res.status(400).json({ ok: false, error: 'No IDs provided.' });
    }

    const numericIds = ids.map(Number).filter(n => !isNaN(n) && n > 0);
    if (!numericIds.length) {
      return res.status(400).json({ ok: false, error: 'Invalid IDs.' });
    }

    db.query(
      'DELETE FROM notifications WHERE id IN (?) AND username = ?',
      [numericIds, username],
      (err, result) => {
        if (err) return res.status(500).json({ ok: false, error: err.message });
        res.json({ ok: true, deleted: result.affectedRows });
      }
    );
  });

  return router;
};
