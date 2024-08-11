var express = require('express');
var router = express.Router();
const db = require('../conf/database');
const bcrypt = require('bcrypt');
const { errorPrint, successPrint } = require('../helpers/debug/debugprinters');
const { isLoggedIn, isMyProfile } = require('../middleware/auth');

/*
 * register user
 * localhost:3000/users/register
 */
router.post('/register', async function(req, res, next) {
  var {username, password, cpassword, email} = req.body;

  try {

    /*
     * username, password, cpassword, email validation
     */

    var [rows, fields] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    if (rows?.length > 0) {
      errorPrint(`Username ${username} already exists`);
      
      req.flash("error", `Username ${username} already exists`);
      req.session.save((err) => {
        if (err) next(err);
        return res.redirect('/register');
      });
      return
    }

    var [rows, fields] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows?.length > 0) {
      errorPrint(`Email ${email} already exists`);
      
      req.flash("error", `Email ${email} already exists`);
      req.session.save((err) => {
        if (err) next(err);
        return res.redirect('/register');
      });
      return
    }

    // all data is good

    var hashedPassword = await bcrypt.hash(password, 3);
    var [resultObject, _] = await db.query(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)', 
      [username, email, hashedPassword]);
    
    if (resultObject.affectedRows === 1) {
      successPrint('User has been created');
      
      req.flash("success", `${username}, you have successfully created an account`);
      req.session.save((err) => {
        if (err) next(err);
        res.redirect('/login');
      });
    } else {
      errorPrint('User could not be created');

      req.flash("success", `Failed to create an account`);
      req.session.save((err) => {
        if (err) next(err);
        res.redirect('/register');
      });
    }
  } catch (err) {
    console.log(err);
    next(err);
  }
  
});

/*
 * login user
 */
router.post('/login', async function(req, res, next) {
  try {
    var {username, password} = req.body;
    var [rows, fields] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    
    const user = rows[0];

    if (!user) {
      errorPrint(`Username ${username} does not exist`);
      req.flash("error", `Username ${username} does not exist`);
      req.session.save((err) => {
        if (err) next(err);
        return res.redirect('/login');
      });
      return
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (passwordMatch) {
      successPrint('User has been logged in');
      req.session.user = {
        username: user.username,
        userID: user.id,
        email: user.email
      };
      req.flash("success", `${user.username}, you have successfully logged in`);
      req.session.save((err) => {
        if (err) next(err);
        res.redirect('/');
      });
    } else {
      errorPrint('Password is incorrect');
      req.flash("error", `Password is incorrect`);
      req.session.save((err) => {
        if (err) next(err);
        return res.redirect('/login');
      });
      return
    }
  } catch (err) {
    console.log(err);
    next(err);
  }
});

/*
 * logout user
 */
router.post('/logout', function(req, res, next) {
  return req.session.destroy((err) => {
    if (err) next(err);
    res.redirect('/');
  });
});

/*
 * register user
 */
router.get('/:id(\\d+)', isLoggedIn, isMyProfile, function(req, res, next) {
  var userID = req.params.id;
  res.render('profile');
});

module.exports = router;
