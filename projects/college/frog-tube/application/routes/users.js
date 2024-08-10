var express = require('express');
var router = express.Router();
const db = require('../conf/database');
const bcrypt = require('bcrypt');
const { errorPrint, successPrint } = require('../helpers/debug/debugprinters');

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
      return res.redirect('/register');
    }

    var [rows, fields] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows?.length > 0) {
      errorPrint(`Email ${email} already exists`);
      return res.redirect('/register');
    }

    // all data is good

    var hashedPassword = await bcrypt.hash(password, 3);
    var [resultObject, _] = await db.query(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)', 
      [username, email, hashedPassword]);
    
    if (resultObject.affectedRows === 1) {
      successPrint('User has been created');
      res.redirect('/login');
    } else {
      errorPrint('User could not be created');
      res.redirect('/register');
    }
  } catch (err) {
    console.log(err);
    next(err);
  }
  
});

/*
 * login user
 */
router.post('/login', function(req, res, next) {

});

/*
 * logout user
 */
router.get('/logout', function(req, res, next) {

});

/*
 * register user
 */
router.get('./:id(\\d+)', function(req, res, next) {
  
});

module.exports = router;
