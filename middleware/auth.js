function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }

  req.user = req.session.user;
  return next();
}

module.exports = {
  requireAuth,
};
