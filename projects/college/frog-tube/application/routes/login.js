var express = require('express');
var router = express.Router();

router.get('/', function(req, res, next) {
  res.render('login', { 
    title: 'Login', 
    description: 'Login page for users to log in'
    });
});

module.exports = router;