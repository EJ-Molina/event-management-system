var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/', function(req, res) {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }

  return res.redirect(req.session.user.role === 'admin' ? '/admin' : '/participant');
});

module.exports = router;
