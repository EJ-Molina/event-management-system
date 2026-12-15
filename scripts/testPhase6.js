const assert = require('node:assert/strict');
const {
  canSetEventCapacity,
  parseLocalDateTime,
  validateEventInput,
} = require('../services/eventFormService');
const {
  filterAndSortEvents,
  normalizeFilters,
} = require('../services/eventListingService');
const {
  deleteEventImage,
  getEventImageExtension,
  storeEventImage,
} = require('../services/eventImageService');
const { parseEventImageUpload } = require('../middleware/eventImageUpload');
const {
  csrfProtection,
  validateCsrfToken,
} = require('../middleware/csrf');

const validForm = {
  title: 'Community Technology Workshop',
  description: 'A practical workshop for student developers.',
  category: 'Workshop',
  venue: 'Innovation Hall',
  startAt: '2026-06-16T10:00',
  startAtTimezoneOffset: '-480',
  endAt: '2026-06-16T12:00',
  endAtTimezoneOffset: '-480',
  registrationDeadline: '2026-06-16T09:00',
  registrationDeadlineTimezoneOffset: '-480',
  capacity: '25',
};

const parsed = validateEventInput(validForm);
assert.deepEqual(parsed.errors, {});
assert.equal(parsed.data.capacity, 25);
assert.equal(parsed.data.startAt.toISOString(), '2026-06-16T02:00:00.000Z');
assert.equal(parseLocalDateTime('2026-02-30T10:00', '0'), null);
assert.equal(canSetEventCapacity(5, 5), true);
assert.equal(canSetEventCapacity(4, 5), false);

const invalidForm = validateEventInput({
  ...validForm,
  endAt: '2026-06-16T08:00',
  registrationDeadline: '2026-06-16T11:00',
  capacity: '0',
});
assert.ok(invalidForm.errors.endAt);
assert.ok(invalidForm.errors.registrationDeadline);
assert.ok(invalidForm.errors.capacity);

assert.equal(getEventImageExtension({
  mimetype: 'image/png',
  buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
}), 'png');
assert.equal(getEventImageExtension({
  mimetype: 'image/jpeg',
  buffer: Buffer.from([255, 216, 255]),
}), 'jpg');
assert.equal(getEventImageExtension({
  mimetype: 'image/webp',
  buffer: Buffer.from('RIFF0000WEBP'),
}), 'webp');
assert.equal(getEventImageExtension({
  mimetype: 'image/png',
  buffer: Buffer.from('not an image'),
}), null);

const now = new Date('2026-06-15T12:00:00.000Z');
const events = [
  { title: 'Later workshop', category: 'Workshop', startAt: '2026-06-17T10:00:00Z', endAt: '2026-06-17T12:00:00Z' },
  { title: 'Ongoing seminar', category: 'Seminar', startAt: '2026-06-15T11:00:00Z', endAt: '2026-06-15T13:00:00Z' },
  { title: 'Completed event', category: 'Workshop', startAt: '2026-06-14T10:00:00Z', endAt: '2026-06-14T12:00:00Z' },
  { title: 'Cancelled workshop', category: 'Workshop', startAt: '2026-06-18T10:00:00Z', endAt: '2026-06-18T12:00:00Z', isCancelled: true },
];

const activeEvents = filterAndSortEvents(events, normalizeFilters({}), now);
assert.deepEqual(activeEvents.map((event) => event.title), ['Ongoing seminar', 'Later workshop']);

const searchedEvents = filterAndSortEvents(events, normalizeFilters({
  filter: 'all',
  category: 'Workshop',
  search: 'later',
  sort: 'date-desc',
}), now);
assert.deepEqual(searchedEvents.map((event) => event.title), ['Later workshop']);
assert.equal(normalizeFilters({ filter: 'unknown' }).filter, 'active');

async function verifyMultipartImageUpload() {
  const express = require('express');
  const path = require('node:path');
  const app = express();
  const csrfToken = 'a'.repeat(64);

  app.set('views', path.join(__dirname, '..', 'views'));
  app.set('view engine', 'ejs');
  app.use((req, res, next) => {
    req.session = { csrfToken };
    res.locals.currentUser = null;
    res.locals.currentPath = req.path;
    next();
  });
  app.use(csrfProtection);
  app.post('/admin/events', parseEventImageUpload, validateCsrfToken, (req, res) => {
    res.status(req.fileUploadError ? 400 : 200).json({
      error: req.fileUploadError || null,
      extension: getEventImageExtension(req.file) || null,
    });
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  let storedImagePath;

  try {
    storedImagePath = await storeEventImage({
      mimetype: 'image/png',
      buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    });
    assert.match(storedImagePath, /^\/uploads\/events\/[0-9a-f-]{36}\.png$/i);

    const address = server.address();
    const url = `http://127.0.0.1:${address.port}/admin/events`;
    const validForm = new FormData();
    validForm.append('_csrf', csrfToken);
    validForm.append('coverImage', new Blob([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    ], { type: 'image/png' }), 'cover.png');

    const validResponse = await fetch(url, { method: 'POST', body: validForm });
    assert.equal(validResponse.status, 200);
    assert.deepEqual(await validResponse.json(), { error: null, extension: 'png' });

    const invalidForm = new FormData();
    invalidForm.append('_csrf', csrfToken);
    invalidForm.append('coverImage', new Blob(['not an image'], { type: 'image/png' }), 'fake.png');
    const invalidResponse = await fetch(url, { method: 'POST', body: invalidForm });
    assert.equal(invalidResponse.status, 400);
    assert.match((await invalidResponse.json()).error, /valid PNG/);

    const oversizedForm = new FormData();
    oversizedForm.append('_csrf', csrfToken);
    oversizedForm.append('coverImage', new Blob([
      Buffer.alloc(5 * 1024 * 1024 + 1),
    ], { type: 'image/png' }), 'large.png');
    const oversizedResponse = await fetch(url, { method: 'POST', body: oversizedForm });
    assert.equal(oversizedResponse.status, 400);
    assert.match((await oversizedResponse.json()).error, /5 MB/);

    const csrfForm = new FormData();
    csrfForm.append('_csrf', 'invalid');
    const csrfResponse = await fetch(url, { method: 'POST', body: csrfForm });
    assert.equal(csrfResponse.status, 403);
  } finally {
    await deleteEventImage(storedImagePath);
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

verifyMultipartImageUpload()
  .then(() => console.log('Phase 6 event validation, filtering, and image upload checks passed.'))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
