const express = require('express');
const bcrypt  = require('bcrypt');
const path    = require('path');
const fs      = require('fs');

module.exports = function (db, checkLoggedIn) {
  const router = express.Router();
  const upload = require('./upload');

  router.get('/', checkLoggedIn, (req, res) => {
    db.query(
      'SELECT id, username, email, profile_picture FROM user WHERE id = ?',
      [req.session.user_id],
      (err, rows) => {
        if (err) return res.status(500).send('DB error');
        if (!rows.length) return res.redirect('/login');

        const user = rows[0];
        const success = req.session.profileSuccess || null;
        const error   = req.session.profileError   || null;
        req.session.profileSuccess = null;
        req.session.profileError   = null;

        res.render('profile', {
          page: 'profile',
          title: 'Profile',
          user,
          success,
          error,
        });
      }
    );
  });
  router.post('/update', checkLoggedIn, (req, res) => {
    upload.single('profile_picture')(req, res, (err) => {
      if (err) {
        const msg = err.code === 'LIMIT_FILE_SIZE'
          ? 'Image must be 5 MB or smaller.'
          : (err.message || 'Invalid file. Please upload an image under 5 MB.');
        req.session.profileError = msg;
        return res.redirect('/profile');
      }

      const { username } = req.body;
      const userId = req.session.user_id;

      if (!username || !username.trim()) {
        req.session.profileError = 'Name cannot be empty.';
        return res.redirect('/profile');
      }
      const fields = ['username = ?'];
      const params = [username.trim()];

      if (req.file) {
        db.query('SELECT profile_picture FROM user WHERE id = ?', [userId], (err, rows) => {
          if (!err && rows.length && rows[0].profile_picture) {
            const oldPath = path.join(__dirname, '../../public/uploads', rows[0].profile_picture);
            if (fs.existsSync(oldPath)) {
              fs.unlink(oldPath, () => {}); 
            }
          }
        });

        fields.push('profile_picture = ?');
        params.push(req.file.filename);
      }

      params.push(userId);

      db.query(
        `UPDATE user SET ${fields.join(', ')} WHERE id = ?`,
        params,
        (err) => {
          if (err) {
            req.session.profileError = 'Failed to update profile.';
            return res.redirect('/profile');
          }

          req.session.username = username.trim();
          if (req.file) {
            req.session.profile_picture = req.file.filename;
          }
          req.session.profileSuccess = 'Profile updated successfully.';
          res.redirect('/profile');
        }
      );
    });
  });

  router.post('/password', checkLoggedIn, (req, res) => {
    const { current_password, new_password, confirm_password } = req.body;
    const userId = req.session.user_id;

    if (!current_password || !new_password || !confirm_password) {
      req.session.profileError = 'All password fields are required.';
      return res.redirect('/profile');
    }

    if (new_password !== confirm_password) {
      req.session.profileError = 'New passwords do not match.';
      return res.redirect('/profile');
    }
    db.query(
      'SELECT user_password FROM user WHERE id = ?',
      [userId],
      (err, rows) => {
        if (err || !rows.length) {
          req.session.profileError = 'Failed to verify current password.';
          return res.redirect('/profile');
        }
        const storedHash = rows[0].user_password;
        bcrypt.compare(current_password, storedHash, (err, match) => {
          if (err) {
            req.session.profileError = 'Error verifying password.';
            return res.redirect('/profile');
          }
          if (!match) {
            req.session.profileError = 'Current password incorrect.';
            return res.redirect('/profile');
          }

          // Hash new password and save
          bcrypt.hash(new_password, 10, (err, hash) => {
            if (err) {
              req.session.profileError = 'Error updating password.';
              return res.redirect('/profile');
            }

            db.query(
              'UPDATE user SET user_password = ? WHERE id = ?',
              [hash, userId],
              (err) => {
                if (err) {
                  req.session.profileError = 'Failed to update password.';
                  return res.redirect('/profile');
                }
                req.session.profileSuccess = 'Password changed successfully.';
                res.redirect('/profile');
              }
            );
          });
        });
      }
    );
  });

  return router;
};
