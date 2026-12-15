require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { getEventStatus } = require('../services/eventStatusService');

let failed = false;

function check(condition, message) {
  if (condition) {
    console.log(`PASS: ${message}`);
  } else {
    failed = true;
    console.error(`FAIL: ${message}`);
  }
}

const organizerId = new mongoose.Types.ObjectId();
const participantId = new mongoose.Types.ObjectId();
const now = new Date('2026-06-15T12:00:00.000Z');

const upcoming = new Event({
  title: 'Community Technology Workshop',
  description: 'A practical workshop for student developers.',
  category: 'Workshop',
  venue: 'Innovation Hall',
  startAt: new Date('2026-06-15T14:00:00.000Z'),
  endAt: new Date('2026-06-15T17:00:00.000Z'),
  registrationDeadline: new Date('2026-06-15T13:00:00.000Z'),
  capacity: 25,
  createdBy: organizerId,
});

const invalidDates = new Event({
  title: 'Invalid Date Event',
  description: 'This event should fail date validation.',
  category: 'Workshop',
  venue: 'Innovation Hall',
  startAt: new Date('2026-06-15T17:00:00.000Z'),
  endAt: new Date('2026-06-15T14:00:00.000Z'),
  registrationDeadline: new Date('2026-06-15T13:00:00.000Z'),
  capacity: 25,
  createdBy: organizerId,
});

const registration = new Registration({
  participant: participantId,
  event: upcoming._id,
  status: 'pending',
});

async function run() {
  try {
    await upcoming.validate();
    check(true, 'Valid event passes Mongoose validation');
  } catch (error) {
    check(false, 'Valid event passes Mongoose validation');
  }

  try {
    await invalidDates.validate();
    check(false, 'Invalid event end date fails validation');
  } catch (error) {
    check(true, 'Invalid event end date fails validation');
  }

  check(getEventStatus(upcoming, now) === 'Upcoming', 'Upcoming status is calculated correctly');
  check(getEventStatus({ ...upcoming.toObject(), isCancelled: true }, now) === 'Cancelled', 'Cancellation overrides time status');

  try {
    await registration.validate();
    check(true, 'Valid registration passes Mongoose validation');
  } catch (error) {
    check(false, 'Valid registration passes Mongoose validation');
  }

  check(User.schema.path('email').options.unique === true, 'User email is configured as unique');
  check(Registration.schema.indexes().some(([keys]) => keys.participant === 1 && keys.event === 1), 'Compound registration index is configured');

  if (failed) {
    process.exitCode = 1;
  } else {
    console.log('Phase 3 helper and model checks passed.');
  }
}

run();
