const express = require('express');
const router = express.Router();
const multer = require('multer');
const { isLoggedIn } = require('../middleware/auth');
const db = require('../conf/database');
const { getPostsById, makeThumbnail } = require('../middleware/posts');

const storage = multer.diskStorage({
    destination: function(req, file, cb) {
        cb(null, 'public/videos/uploads');
    },
    filename: function(req, file, cb) {
        let fileExt = file.mimetype.split('/')[1];
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `${file.filename}-${uniqueSuffix}.${fileExt}`);
    }
});

const uploader = multer({ storage: storage });

router.post('/create', isLoggedIn, uploader.single('videoUpload'), async function(req, res, next) {
    const userID = req.session.user.userID;
    const { title, description } = req.body;
    const { path } = req.file;

    if (!title || !description || !path) {
        req.flash('error', 'All fields are required');
        return req.session.save((err) => {
            if (err) return next(err);
            res.redirect('/post');
        })
    }

    try {
        const [ resultObj, _ ] = await db.query(`INSERT INTO posts (title, description, video, thumbnail, fk_user_id) VALUES (?, ?, ?, ?, ?)`, [title, description, path, "", userID]);
        
        if (resultObj.affectedRows === 1) {
            console.log(resultObj);
            req.flash('success', 'Post created successfully');
            return req.session.save((err) => {
                if (err) return next(err);
                res.redirect('/post');
            })
        } else {
            req.flash('error', 'Post creation failed');
            return req.session.save((err) => {
                if (err) return next(err);
                res.redirect('/post');
            })
        }
    } catch (err) {
        next(err);
    }router.get('/', function(req, res, next) {
        res.render('registration', { 
          title: 'Registration', 
          description: 'Registration page for users to sign up'
          });
      });
});

router.get('/:id(\\d+)', getPostsById, function (req, res, next) {
    res.render('viewpost', {title: 'View Post', js:['viewpost.js']});
});

module.exports = router;

