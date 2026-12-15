const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const health = require('../controllers/healthController');

const originalReadyState = mongoose.connection.readyState;

function getResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

try {
  mongoose.connection.readyState = 1;
  const healthyResponse = health({}, getResponse());
  assert.equal(healthyResponse.statusCode, 200);
  assert.deepEqual(healthyResponse.body, { status: 'ok' });

  mongoose.connection.readyState = 0;
  const unavailableResponse = health({}, getResponse());
  assert.equal(unavailableResponse.statusCode, 503);
  assert.deepEqual(unavailableResponse.body, { status: 'unavailable' });
} finally {
  mongoose.connection.readyState = originalReadyState;
}

console.log('Deployment health check tests passed.');
