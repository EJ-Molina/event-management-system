const Registration = require('../models/Registration');

async function countReservedRegistrations(eventId) {
  return Registration.countDocuments({
    event: eventId,
    status: { $in: ['pending', 'approved'] },
  });
}

async function countRegistrationsByEvent(eventIds) {
  if (!eventIds.length) {
    return new Map();
  }

  const counts = await Registration.aggregate([
    { $match: { event: { $in: eventIds } } },
    {
      $group: {
        _id: '$event',
        total: { $sum: 1 },
        reserved: {
          $sum: {
            $cond: [{ $in: ['$status', ['pending', 'approved']] }, 1, 0],
          },
        },
      },
    },
  ]);

  return new Map(counts.map((count) => [String(count._id), {
    total: count.total,
    reserved: count.reserved,
  }]));
}

async function findRegistration(participantId, eventId) {
  return Registration.findOne({
    participant: participantId,
    event: eventId,
  });
}

async function canRegister(participantId, event) {
  if (event.isCancelled) {
    return { allowed: false, reason: 'This event has been cancelled.' };
  }

  if (new Date(event.registrationDeadline) <= new Date()) {
    return { allowed: false, reason: 'The registration deadline has passed.' };
  }

  if (new Date(event.startAt) <= new Date()) {
    return { allowed: false, reason: 'Registration is closed because the event has started.' };
  }

  const existing = await findRegistration(participantId, event._id);
  if (existing && existing.status !== 'cancelled' && existing.status !== 'rejected') {
    return { allowed: false, reason: 'You already have a registration for this event.' };
  }

  const reserved = await countReservedRegistrations(event._id);
  if (reserved >= event.capacity) {
    return { allowed: false, reason: 'This event is full.' };
  }

  return { allowed: true, existing };
}

module.exports = {
  countReservedRegistrations,
  countRegistrationsByEvent,
  findRegistration,
  canRegister,
};
