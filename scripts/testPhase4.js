const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { isValidPassword, normalizeEmail, hashPassword, verifyPassword } = require('../services/authService');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { csrfProtection } = require('../middleware/csrf');

async function run() {
  assert.equal(isValidPassword('correct-horse'), true);
  assert.equal(isValidPassword('short'), false);
  assert.equal(isValidPassword('a'.repeat(73)), false);
  assert.equal(normalizeEmail('  PERSON@EXAMPLE.COM '), 'person@example.com');

  const password = 'correct-horse-battery';
  const passwordHash = await hashPassword(password);
  assert.notEqual(passwordHash, password);
  assert.equal(await bcrypt.getRounds(passwordHash), 12);
  assert.equal(await verifyPassword(password, passwordHash), true);
  assert.equal(await verifyPassword('wrong-password', passwordHash), false);

  let redirected = false;
  requireAuth({ session: {} }, { redirect(path) { redirected = path === '/auth/login'; } }, () => {
    assert.fail('Unauthenticated request must not continue.');
  });
  assert.equal(redirected, true);

  let forbiddenStatus;
  let forbiddenView;
  requireRole('admin')({ session: { user: { role: 'participant' } } }, {
    status(code) {
      forbiddenStatus = code;
      return this;
    },
    render(view) {
      forbiddenView = view;
    },
  }, () => assert.fail('Participant must not pass the admin role guard.'));
  assert.equal(forbiddenStatus, 403);
  assert.equal(forbiddenView, 'error');

  let adminPassed = false;
  requireRole('admin')({ session: { user: { role: 'admin' } } }, {}, () => {
    adminPassed = true;
  });
  assert.equal(adminPassed, true);

  const csrfSession = { csrfToken: 'a'.repeat(64) };
  let csrfStatus;
  csrfProtection({ method: 'POST', session: csrfSession, body: { _csrf: 'wrong' } }, {
    get locals() { return {}; },
    status(code) {
      csrfStatus = code;
      return this;
    },
    render() {},
  }, () => assert.fail('Invalid CSRF token must be rejected.'));
  assert.equal(csrfStatus, 403);

  let accepted = false;
  csrfProtection({ method: 'POST', session: csrfSession, body: { _csrf: csrfSession.csrfToken } }, {
    locals: {},
  }, () => {
    accepted = true;
  });
  assert.equal(accepted, true);

  console.log('Phase 4 authentication checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
