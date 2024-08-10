var express = require('express');
var router = express.Router();

router.get('/', function(req, res, next) {
  res.render('index', { title: 'Frog Tube', description: 'Free online frog videos'});
});

router.get('/post', function(req, res, next) {
  res.render('postvideo', { 
    title: 'Upload', 
    description: 'Postvideo page for users to upload videos'
    });
});

module.exports = router;
