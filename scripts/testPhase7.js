const assert = require('node:assert/strict');
const path = require('node:path');
const ejs = require('ejs');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { listEventRegistrations } = require('../controllers/registrationController');
const { getRegistrationActionError } = require('../services/registrationWorkflowService');

const now = new Date('2026-06-15T12:00:00.000Z');
const upcomingEvent = {
  startAt: new Date('2026-06-16T12:00:00.000Z'),
  isCancelled: false,
};
const pendingRegistration = { status: 'pending' };
const approvedRegistration = { status: 'approved' };
const rejectedRegistration = { status: 'rejected' };

assert.equal(getRegistrationActionError(pendingRegistration, upcomingEvent, 'approve', now), null);
assert.equal(getRegistrationActionError(pendingRegistration, upcomingEvent, 'reject', now), null);
assert.match(getRegistrationActionError(approvedRegistration, upcomingEvent, 'approve', now), /Only pending/);
assert.match(getRegistrationActionError(pendingRegistration, { ...upcomingEvent, isCancelled: true }, 'approve', now), /cancelled event/);
assert.match(getRegistrationActionError(pendingRegistration, {
  startAt: new Date('2026-06-15T11:00:00.000Z'),
  isCancelled: false,
}, 'approve', now), /after the event has started/);

assert.equal(getRegistrationActionError(approvedRegistration, upcomingEvent, 'cancel', now), null);
assert.equal(getRegistrationActionError(pendingRegistration, upcomingEvent, 'cancel', now), null);
assert.match(getRegistrationActionError(rejectedRegistration, upcomingEvent, 'cancel', now), /Only pending or approved/);
assert.match(getRegistrationActionError(approvedRegistration, {
  startAt: new Date('2026-06-15T11:00:00.000Z'),
  isCancelled: false,
}, 'cancel', now), /after the event has started/);
assert.match(getRegistrationActionError(pendingRegistration, upcomingEvent, 'remove', now), /not supported/);

async function verifyAdminRegistrationPage(notice, expectedMessageType) {
  const eventId = new mongoose.Types.ObjectId();
  const event = {
    _id: eventId,
    title: 'Registration review test',
    startAt: new Date('2027-06-16T12:00:00.000Z'),
    endAt: new Date('2027-06-16T13:00:00.000Z'),
    isCancelled: false,
    capacity: 10,
  };
  const originalFindById = Event.findById;
  const originalFind = Registration.find;
  let page;

  Event.findById = () => ({ lean: async () => event });
  Registration.find = () => ({
    populate() { return this; },
    sort() { return this; },
    lean: async () => [],
  });

  try {
    await listEventRegistrations({
      params: { eventId: String(eventId) },
      query: notice ? { notice } : {},
    }, {
      render(view, locals) {
        assert.equal(view, 'admin/registrations');
        page = locals;
      },
    }, (error) => {
      throw error;
    });

    assert.equal(page.messageType, expectedMessageType);
    await ejs.renderFile(path.join(__dirname, '..', 'views', 'admin', 'registrations.ejs'), {
      ...page,
      currentUser: { fullName: 'Admin', role: 'admin' },
      currentPath: '/admin/events',
      csrfToken: 'csrf-token',
    });
  } finally {
    Event.findById = originalFindById;
    Registration.find = originalFind;
  }
}

async function verifyAdminEventGridPage() {
  const event = {
    _id: '012345678901234567890123',
    title: 'Grid view test event',
    description: 'This is a representative event description.',
    category: 'Workshop',
    venue: 'Main Hall',
    startAt: new Date('2027-06-16T12:00:00.000Z'),
    capacity: 10,
    coverImageUrl: '',
    status: 'Upcoming',
    registrationCounts: { total: 4, reserved: 3 },
  };
  const html = await ejs.renderFile(path.join(__dirname, '..', 'views', 'admin', 'events.ejs'), {
    title: 'Manage events',
    events: [event],
    categories: ['Workshop'],
    filters: { filter: 'active', search: '', category: '', sort: 'date-asc' },
    filterLinks: [{
      label: 'Active',
      value: 'active',
      href: '/admin/events?filter=active',
      active: true,
    }],
    message: null,
    currentUser: { fullName: 'Admin', role: 'admin' },
    currentPath: '/admin/events',
    csrfToken: 'csrf-token',
  });

  assert.match(html, /class="admin-sidebar"/);
  assert.match(html, /class="admin-event-grid"/);
  assert.match(html, /aria-valuenow="30"/);
  assert.match(html, /data-bs-target="#logoutConfirmModal"/);
  assert.match(html, /id="logoutConfirmModal"/);
  assert.match(html, /name="_csrf" value="csrf-token"/);
  assert.doesNotMatch(html, /<table class="table align-middle event-table">/);
}

async function run() {
  await verifyAdminRegistrationPage('', 'success');
  await verifyAdminRegistrationPage('updated', 'success');
  await verifyAdminRegistrationPage('invalid-action', 'danger');
  await verifyAdminEventGridPage();
  console.log('Phase 7 registration workflow and page checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
