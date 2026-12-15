const createError = require('http-errors');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { getEventStatus } = require('../services/eventStatusService');
const {
  canRegister,
  countReservedRegistrations,
  findRegistration,
} = require('../services/registrationService');

const notices = {
  registered: 'Your registration request was submitted.',
  'already-registered': 'A registration request already exists for this event.',
};

function normalizeSearch(value) {
  return typeof value === 'string' ? value.trim().slice(0, 100) : '';
}

async function listEvents(req, res, next) {
  try {
    const search = normalizeSearch(req.query.search);
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const query = { isCancelled: false };
    if (search) {
      query.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }
    if (category) {
      query.category = category;
    }

    const [events, categories] = await Promise.all([
      Event.find(query).sort({ startAt: 1 }).lean(),
      Event.distinct('category', { isCancelled: false }),
    ]);
    const now = new Date();
    const upcomingEvents = events
      .filter((event) => ['Upcoming', 'Ongoing'].includes(getEventStatus(event, now)))
      .map((event) => ({ ...event, status: getEventStatus(event, now) }));

    return res.render('events/index', {
      title: 'Browse events',
      events: upcomingEvents,
      categories: categories.sort((first, second) => first.localeCompare(second)),
      filters: { search, category },
    });
  } catch (error) {
    return next(error);
  }
}

async function eventDetails(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.eventId)) {
      return next(createError(404, 'Event not found.'));
    }

    const event = await Event.findById(req.params.eventId).lean();
    if (!event) {
      return next(createError(404, 'Event not found.'));
    }

    const [registration, reserved] = await Promise.all([
      findRegistration(req.user.id, event._id),
      countReservedRegistrations(event._id),
    ]);
    const now = new Date();
    const status = getEventStatus(event, now);
    const availability = await canRegister(req.user.id, event);

    return res.render('events/detail', {
      title: event.title,
      event: { ...event, status },
      registration,
      reserved,
      canRegister: availability.allowed,
      registerReason: availability.reason || null,
      message: notices[req.query.notice] || null,
    });
  } catch (error) {
    return next(error);
  }
}

async function registerForEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.eventId)) {
      return next(createError(404, 'Event not found.'));
    }

    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return next(createError(404, 'Event not found.'));
    }

    const availability = await canRegister(req.user.id, event);
    if (!availability.allowed) {
      return res.status(400).render('events/detail', {
        title: event.title,
        event: { ...event.toObject(), status: getEventStatus(event) },
        registration: availability.existing || null,
        reserved: await countReservedRegistrations(event._id),
        canRegister: false,
        registerReason: availability.reason,
        message: null,
      });
    }

    if (availability.existing) {
      availability.existing.status = 'pending';
      availability.existing.registeredAt = new Date();
      await availability.existing.save();
    } else {
      await Registration.create({
        participant: req.user.id,
        event: event._id,
      });
    }

    return res.redirect(`/events/${event.id}?notice=registered`);
  } catch (error) {
    if (error.code === 11000) {
      return res.redirect(`/events/${req.params.eventId}?notice=already-registered`);
    }
    return next(error);
  }
}

module.exports = {
  listEvents,
  eventDetails,
  registerForEvent,
};
