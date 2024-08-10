const express = require('express');
const router = express.Router();
const multer = require('multer');
const { isLoggedIn } = require('../middleware/auth');
const db = require('../conf/database');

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
    const userID = req.body.userID;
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
    }

    res.end();
});

router.get('/:id(\\d+)', function (req, res, next) {
    let channel = {
        name: 'Dean Boshoff',
        subscribers: '19K',
        avatar: '/public/thumbnails/Glass_Frog.jpg'
      }
    
      let comment = {
          channel: channel,
          comment: 'I love this video, frogs are so cute!',
          likes: '12K',
          replies: [
            {
              channel: channel,
              comment: 'I love this video, frogs are so cute!',
              likes: '12K',
              replies: [    
              ]
            },
            {
              channel: channel,
              comment: 'I love this video, frogs are so cute!',
              likes: '12K',
              replies: [
                
              ]
            }
          ]
      };
    
      let comments_section = {
        count: 3,
        comments: [
          comment,
          comment,
          comment
        ]
      }
    
      let video = {
        url: '/public/frog_video.mp4',
        title: 'Froggy Goes a Courtin',
        description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Urna nec tincidunt praesent semper feugiat. Nibh sit amet commodo nulla facilisi. Auctor neque vitae tempus quam pellentesque nec nam aliquam. Aliquam ultrices sagittis orci a. Diam sit amet nisl suscipit adipiscing. Malesuada fames ac turpis egestas integer. Arcu cursus vitae congue mauris rhoncus aenean vel elit scelerisque. Sit amet facilisis magna etiam tempor orci eu lobortis elementum. Sit amet luctus venenatis lectus. Eu feugiat pretium nibh ipsum consequat nisl vel pretium lectus. Varius sit amet mattis vulputate enim nulla aliquet. Dignissim suspendisse in est ante. Ac auctor augue mauris augue neque. Vestibulum lectus mauris ultrices eros in cursus. Ipsum dolor sit amet consectetur adipiscing. Viverra mauris in aliquam sem fringilla ut morbi. Mattis pellentesque id nibh tortor id aliquet lectus. Risus commodo viverra maecenas accumsan lacus vel facilisis. Posuere lorem ipsum dolor sit. Elementum nisi quis eleifend quam adipiscing vitae proin sagittis. Turpis in eu mi bibendum neque egestas congue quisque. Sollicitudin tempor id eu nisl nunc. Risus viverra adipiscing at in tellus integer feugiat scelerisque varius. Iaculis urna id volutpat lacus laoreet non curabitur. Fusce ut placerat orci nulla pellentesque dignissim enim sit amet. Enim blandit volutpat maecenas volutpat blandit aliquam etiam erat velit. Nulla facilisi cras fermentum odio eu feugiat pretium nibh ipsum. Quis risus sed vulputate odio. Risus commodo viverra maecenas accumsan lacus vel. Nec ultrices dui sapien eget mi proin sed libero",
        likes: "265K",
        views: "3.6M",
        date: "11 months ago",
        comments_section: comments_section
      };
    
      res.render('viewpost', { 
        title: 'Frog Tube', 
        description: 'Viewpost for users to watch videos',
        video: video,
        channel: channel
      });
});

module.exports = router;

