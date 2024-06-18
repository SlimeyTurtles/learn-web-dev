var express = require('express');
var router = express.Router();

/* GET sign up page. */
router.get('/', function(req, res, next) {
  res.sendFile('registration.html', { root: 'public/html' });
});

module.exports = router;