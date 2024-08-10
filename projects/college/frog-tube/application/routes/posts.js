const express = require('express');
const router = express.Router();
const multer = require('multer');
const { isLoggedIn } = require('../middleware/auth');
const db = require('../conf/database');
const { getPostsById, getCommentsForPostById, makeThumbnail } = require('../middleware/posts');
const { search } = require('./posts');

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

router.post('/create', isLoggedIn, uploader.single('videoUpload'), makeThumbnail, async function(req, res, next) {
    const userID = req.session.user.userID;
    const { title, description } = req.body;
    const { path, thumbnail } = req.file;

    if (!title || !description || !path) {
        req.flash('error', 'All fields are required');
        return req.session.save((err) => {
            if (err) return next(err);
            res.redirect('/post');
        })
    }

    try {
        const [ resultObj, _ ] = await db.query(`INSERT INTO posts (title, description, video, thumbnail, fk_user_id) VALUES (?, ?, ?, ?, ?)`, [title, description, path, thumbnail, userID]);

        if (resultObj.affectedRows === 1) {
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

router.get('/:id(\\d+)', getPostsById, getCommentsForPostById, function (req, res, next) {
    res.render('viewpost', {title: 'View Post', js:['viewpost.js']});
});

router.get("/search", async function(req, res, next) {
    try {
        const searchTerm = req.query.searchTerm;
        console.log(searchTerm);
        // const searchTerm = "a";
        const [posts, _] = await db.query(`SELECT id, p.title, p.description, p.thumbnail, CONCAT_WS(" ", p.title, p.description) AS haystack
        FROM posts p
        HAVING haystack LIKE ?;`, [`%${searchTerm}%`]);
        
        if (posts.length > 0) {
            res.locals.posts = posts;
            res.render('index', {title: 'Search Results', js: ['index.js'], searchTerm });
        } else {
            req.flash('error', 'No results found');
            return req.session.save((err) => {
                if (err) return next(err);
                res.redirect('/');
            });
        }
    } catch (error) {
        next(error);
    }
})

module.exports = router;

