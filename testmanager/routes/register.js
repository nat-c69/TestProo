var express = require('express');
var router = express.Router();
const bcrypt = require('bcrypt');

router.get('/', function (req, res) {
    res.render('register', { hideNav: true });
});

router.post('/', (req, res) => {
    const { name, email, password, confirm_password } = req.body;

    if (!password || password.length < 6) {
        return res.render('register', {
            error: 'Password must be at least 6 characters.',
            hideNav: true
        });
    }

    if (password !== confirm_password) {
        return res.render('register', {
            error: 'Passwords do not match.',
            hideNav: true
        });
    }

    const checkEmailQuery = 'SELECT * FROM user WHERE email = ?';
    req.db.query(checkEmailQuery, [email], (err, results) => {
        if (err) throw err;
        if (results.length > 0) {
            return res.render('register', {
                error: 'Email already registered!',
                hideNav: true
            });
        }

        bcrypt.hash(password, 10, function (err, hash) {
            if (err) throw err;
            const query = 'INSERT INTO user (username, email, user_password) VALUES(?, ?, ?)';
            req.db.query(query, [name, email, hash], (err, results) => {
                if (err) throw err;
                res.redirect('/login');
            });
        });
    });
});

module.exports = router;
