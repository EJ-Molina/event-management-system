const crypto = require('crypto');

function csrfProtection(req, res, next) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }

  res.locals.csrfToken = req.session.csrfToken;

  if (req.method !== 'POST') {
    return next();
  }

  if (
    typeof req.is === 'function'
    && req.is('multipart/form-data')
    && /^\/admin\/events(?:\/[^/]+\/edit)?$/.test(req.path)
  ) {
    return next();
  }

  return validateCsrfToken(req, res, next);
}

function validateCsrfToken(req, res, next) {
  res.locals.csrfToken = req.session.csrfToken;
  const submittedToken = req.body && req.body._csrf;
  const expected = Buffer.from(req.session.csrfToken);
  const received = typeof submittedToken === 'string'
    ? Buffer.from(submittedToken)
    : Buffer.alloc(0);

  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
    return res.status(403).render('error', {
      message: 'Your form session expired. Please try again.',
      error: { status: 403 },
    });
  }

  return next();
}

module.exports = {
  csrfProtection,
  validateCsrfToken,
};
