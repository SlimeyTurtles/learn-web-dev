const express = require('express');
const router = express.Router();

router.post('/create', function(req, res, next) {
    console.log(req);
    res.json(req.file);
});

module.exports = router;

