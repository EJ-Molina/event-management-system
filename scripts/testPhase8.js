const assert = require('node:assert/strict');
const path = require('node:path');
const ejs = require('ejs');
const Registration = require('../models/Registration');
const { participantDashboard } = require('../controllers/registrationController');
const {
  buildCalendarMonth,
  toCalendarDateKey,
} = require('../services/calendarService');

async function verifyParticipantPageShells() {
  const sharedLocals = {
    currentUser: { fullName: 'Participant', role: 'participant' },
    csrfToken: 'csrf-token',
  };
  const registrationPage = await ejs.renderFile(
    path.join(__dirname, '..', 'views', 'participant', 'registrations.ejs'),
    {
      ...sharedLocals,
      title: 'My registrations',
      currentPath: '/participant/registrations',
      registrations: [],
      message: null,
      messageType: 'success',
    },
  );
  assert.match(registrationPage, /class="participant-sidebar"/);
  assert.match(registrationPage, /href="\/participant\/registrations" aria-current="page"/);

  const browsePage = await ejs.renderFile(
    path.join(__dirname, '..', 'views', 'events', 'index.ejs'),
    {
      ...sharedLocals,
      title: 'Browse events',
      currentPath: '/events',
      events: [],
      categories: [],
      filters: { search: '', category: '' },
    },
  );
  assert.match(browsePage, /class="participant-sidebar"/);
  assert.match(browsePage, /href="\/events" aria-current="page"/);

  const detailPage = await ejs.renderFile(
    path.join(__dirname, '..', 'views', 'events', 'detail.ejs'),
    {
      ...sharedLocals,
      title: 'Participant event',
      currentPath: '/events/012345678901234567890123',
      event: {
        _id: '012345678901234567890123',
        title: 'Participant event',
        status: 'Upcoming',
        category: 'Workshop',
        venue: 'Main Hall',
        startAt: new Date('2027-06-16T12:00:00.000Z'),
        endAt: new Date('2027-06-16T13:00:00.000Z'),
        registrationDeadline: new Date('2027-06-16T11:00:00.000Z'),
        capacity: 10,
        description: 'A participant-facing event detail page.',
        isCancelled: false,
        coverImageUrl: '',
      },
      registration: null,
      reserved: 0,
      canRegister: false,
      registerReason: 'Registration unavailable.',
      message: null,
    },
  );
  assert.match(detailPage, /class="participant-sidebar"/);
  assert.match(detailPage, /href="\/events" aria-current="page"/);
}

async function run() {
  const leapMonth = buildCalendarMonth('2024-02', new Date(2024, 1, 10, 12));
  assert.equal(leapMonth.key, '2024-02');
  assert.equal(leapMonth.days.length, 35);
  assert.equal(leapMonth.days[3].date, '2024-02-01');
  assert.equal(leapMonth.days.find((day) => day.date === '2024-02-29').inMonth, true);
  assert.equal(leapMonth.previousMonth, '2024-01');
  assert.equal(leapMonth.nextMonth, '2024-03');
  assert.equal(buildCalendarMonth('2021-05').days.length, 42);
  assert.equal(toCalendarDateKey(new Date(2026, 5, 9)), '2026-06-09');

  const now = new Date();
  const eventStart = new Date(now.getFullYear(), now.getMonth() + 1, 15, 10, 30);
  const event = {
    _id: '012345678901234567890123',
    title: 'Calendar test event',
    category: 'Workshop',
    description: 'A test event shown in the participant calendar.',
    venue: 'Main Hall',
    startAt: eventStart,
    endAt: undefined,
    isCancelled: false,
    coverImageUrl: '/uploads/calendar-test.webp',
  };
  const originalFind = Registration.find;
  let page;
  Registration.find = () => ({
    populate() { return this; },
    sort() { return this; },
    lean: async () => [{
      _id: '112345678901234567890123',
      status: 'approved',
      event,
    }],
  });

  try {
    const month = `${eventStart.getFullYear()}-${String(eventStart.getMonth() + 1).padStart(2, '0')}`;
    await participantDashboard({
      user: { id: '212345678901234567890123' },
      query: { month },
    }, {
      render(view, locals) {
        assert.equal(view, 'participant/dashboard');
        page = locals;
      },
    }, (error) => {
      throw error;
    });

    const eventDay = page.calendarDays.find((day) => day.date === toCalendarDateKey(eventStart));
    assert.equal(page.calendarMonth.key, month);
    assert.equal(eventDay.events.length, 1);
    assert.equal(eventDay.events[0].title, event.title);
    assert.equal(eventDay.events[0].registrationStatus, 'approved');
    assert.equal(eventDay.events[0].venue, event.venue);

    const html = await ejs.renderFile(
      path.join(__dirname, '..', 'views', 'participant', 'dashboard.ejs'),
      {
        ...page,
        currentUser: { fullName: 'Participant', role: 'participant' },
        currentPath: '/participant',
        csrfToken: 'csrf-token',
      },
    );
    assert.match(html, /My event calendar/);
    assert.match(html, /Calendar test event/);
    assert.match(html, /class="participant-sidebar"/);
    assert.match(html, /class="participant-calendar-layout"/);
    assert.match(html, /id="calendar-event-details"/);
    assert.match(html, /data-event-venue="Main Hall"/);
    assert.match(html, /data-event-end=""/);
    assert.match(html, /data-event-cover="\/uploads\/calendar-test\.webp"/);
    assert.doesNotMatch(html, /View registration history/);
    assert.doesNotMatch(html, /id="upcoming-title"/);
  } finally {
    Registration.find = originalFind;
  }

  await verifyParticipantPageShells();
  console.log('Phase 8 participant calendar checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
