var express = require('express');
var router = express.Router();

router.get('/', function(req, res, next) {
  res.render('index', { title: 'Frog Tube', description: 'Free online frog videos'});
});

module.exports = router;
