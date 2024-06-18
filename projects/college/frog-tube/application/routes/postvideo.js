var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/postvideo', function(req, res, next) {
  res.sendFile('postvideo.html', { root: 'public/html' });
});

module.exports = router;
