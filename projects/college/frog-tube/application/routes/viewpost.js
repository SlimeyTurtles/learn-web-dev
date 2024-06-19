var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/', function(req, res, next) {
  res.sendFile('viewpost.html', { root: 'public/html' });
});

module.exports = router;
