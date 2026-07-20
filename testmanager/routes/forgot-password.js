const express = require('express');
const bcrypt  = require('bcrypt');

module.exports = (db) => {
  const router = express.Router();

  router.get('/', (req, res) => {
    if (req.session.loggedin) return res.redirect('/dashboard');
    res.render('forgot-password', { hideNav: true, step: 'email' });
  });

  router.post('/check-email', (req, res) => {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.render('forgot-password', {
        hideNav: true,
        step: 'email',
        error: 'Please enter your email address.',
      });
    }

    db.query('SELECT id, email FROM user WHERE email = ?', [email.trim()], (err, results) => {
      if (err) {
        return res.render('forgot-password', {
          hideNav: true,
          step: 'email',
          error: 'Database error. Please try again.',
        });
      }

      if (!results.length) {
        return res.render('forgot-password', {
          hideNav: true,
          step: 'email',
          error: 'No account found with that email address.',
        });
      }

      res.render('forgot-password', {
        hideNav: true,
        step: 'reset',
        email: email.trim(),
      });
    });
  });

  router.post('/reset', (req, res) => {
    const { email, new_password, confirm_password } = req.body;

    if (!email || !new_password || !confirm_password) {
      return res.render('forgot-password', {
        hideNav: true,
        step: 'reset',
        email,
        error: 'All fields are required.',
      });
    }

    if (new_password.length < 6) {
      return res.render('forgot-password', {
        hideNav: true,
        step: 'reset',
        email,
        error: 'Password must be at least 6 characters.',
      });
    }

    if (new_password !== confirm_password) {
      return res.render('forgot-password', {
        hideNav: true,
        step: 'reset',
        email,
        error: 'Passwords do not match.',
      });
    }

    db.query('SELECT id FROM user WHERE email = ?', [email], (err, results) => {
      if (err || !results.length) {
        return res.render('forgot-password', {
          hideNav: true,
          step: 'email',
          error: 'Session expired. Please start again.',
        });
      }

      bcrypt.hash(new_password, 10, (err, hash) => {
        if (err) {
          return res.render('forgot-password', {
            hideNav: true,
            step: 'reset',
            email,
            error: 'Error processing request. Please try again.',
          });
        }

        db.query(
          'UPDATE user SET user_password = ? WHERE email = ?',
          [hash, email],
          (err) => {
            if (err) {
              return res.render('forgot-password', {
                hideNav: true,
                step: 'reset',
                email,
                error: 'Failed to update password. Please try again.',
              });
            }

            res.render('forgot-password', {
              hideNav: true,
              step: 'email',
              success: 'Password updated successfully! You can now log in.',
            });
          }
        );
      });
    });
  });

  return router;
};
