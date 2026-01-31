const db = require('../conf/database');
const { exec } = require('child_process');
const pathToFFMPEG = require('ffmpeg-static');

module.exports = {
    getCommentsForPostById: async function (req, res, next) {
        let postId = req.params.id;
        let query = `SELECT c.id, c.text, c.created_at, u.username
                    FROM comments c
                    JOIN users u
                    ON u.id = c.fk_user_id
                    WHERE c.fk_post_id = ?
                    ORDER BY c.created_at DESC`;

        try {
            const [comments, _] = await db.execute(query, [postId]);
            if (!comments) {
                req.flash('error', 'Failed to retrieve comments');
                return req.session.save((err) => {
                    if (err) return next(err);
                    res.redirect('/');
                });
            } else {
                res.locals.currentPost.comments = comments;
                next();
            }
        } catch (err) {
            next(err);
        }
    },
    makeThumbnail: async function (req, res, next) {
        if (!req.file) {
            next(new Error("File upload failed"));
        } else {
            try {
                var destinationOfThumbnail = `public/images/uploads/thumbnail-${req.file.filename.split(".")[0]}.png`;
                var thumbnailCommand = `"${pathToFFMPEG}" -ss 00:00:01 -i ${req.file.path} -y -s 200x200 -vframes 1 -f image2 ${destinationOfThumbnail}`;
                var { stdout, stderr } = await exec(thumbnailCommand);
                req.file.thumbnail = destinationOfThumbnail;
                next();
            } catch (error) {
                next(error);
            }
        }
    },
    getPostsById: async function(req, res, next) {
        let postId = req.params.id;
        let query = `SELECT p.id, p.title, p.description, p.created_at, p.video, u.username
                    FROM posts p
                    JOIN users u
                    ON u.id = p.fk_user_id
                    WHERE p.id = ?`;

        try {
            const [rows, _] = await db.execute(query, [postId]);
            const currentPost = rows[0];
            if (!currentPost) {
                req.flash('error', 'Post does not exist');
                return req.session.save((err) => {
                    if (err) return next(err);
                    res.redirect('/');
                });
            } else {
                res.locals.currentPost = currentPost;
                next();
            }
        } catch (err) {
            next(err);
        }
    },
    getRecentPosts: async function (req, res, next) {
        try {
            const [posts, _] = await db.query(`SELECT p.id, p.title, p.description, p.created_at, p.thumbnail, u.username
                                              FROM posts p
                                              JOIN users u
                                              ON u.id = p.fk_user_id
                                              ORDER BY p.created_at DESC
                                              LIMIT 16`);
            res.locals.posts = posts;
            next();
        } catch (error) {
            next(error);
        }
    }
}