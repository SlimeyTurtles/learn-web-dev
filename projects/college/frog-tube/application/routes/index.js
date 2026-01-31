var express = require('express');
var router = express.Router();
const { getRecentPosts } = require('../middleware/posts');

router.get('/', getRecentPosts, function(req, res, next) {
  res.render('index', { title: 'Frog Tube', description: 'Free online frog videos'});
});

router.get('/login', function(req, res, next) {
  res.render('login', { 
    title: 'Login', 
    description: 'Login page for users to log in'
    });
});

router.get('/post', function(req, res, next) {
  res.render('postvideo', { 
    title: 'Upload', 
    description: 'Postvideo page for users to upload videos'
    });
});

router.get('/register', function(req, res, next) {
  res.render('registration', { 
    title: 'Registration', 
    description: 'Registration page for users to sign up'
    });
});

module.exports = router;
