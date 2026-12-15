function requireRole(role) {
  return function roleGuard(req, res, next) {
    if (!req.session.user) {
      return res.redirect('/auth/login');
    }

    if (req.session.user.role !== role) {
      return res.status(403).render('error', {
        message: 'You do not have permission to access this page.',
        error: { status: 403 },
      });
    }

    req.user = req.session.user;
    return next();
  };
}

module.exports = {
  requireRole,
};
