module.exports = {
    isLoggedIn: function(req, req, next) {
        if (req.session.user) {
            next();
        } else {
            req.flash("error", "You must be logged in to view this page");
            req.session.save((err) => {
                if (err) next(err);
                return res.redirect('/');
            });
        }
    },

    isMyProfile: function(req, res, next) {
        const userID = req.params.id;
        if (req.session.user.userID == userID) {
            next();
        } else {
            req.flash("error", "This is not your profile");
            req.session.save((err) => {
                if (err) next(err);
                return res.redirect('/');
            });
        }
    }
}