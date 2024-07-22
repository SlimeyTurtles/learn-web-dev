var express = require('express');
var router = express.Router();

router.get('/', function(req, res, next) {
  res.render('registration', { 
    title: 'Registration', 
    description: 'Registration page for users to sign up'
    });
});

module.exports = router;