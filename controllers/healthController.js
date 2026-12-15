const mongoose = require('mongoose');

function health(req, res) {
  const connected = mongoose.connection.readyState === 1;
  return res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'unavailable',
  });
}

module.exports = health;
