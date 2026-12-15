const createError = require('http-errors');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { getEventStatus } = require('../services/eventStatusService');
const { getRegistrationActionError } = require('../services/registrationWorkflowService');
const {
  buildCalendarMonth,
  toCalendarDateKey,
} = require('../services/calendarService');

const reviewNotices = {
  updated: { message: 'Registration status updated.', messageType: 'success' },
  'invalid-action': {
    message: 'That registration can no longer be reviewed in this way.',
    messageType: 'danger',
  },
};

async function participantDashboard(req, res, next) {
  try {
    const registrations = await Registration.find({
      participant: req.user.id,
      status: { $in: ['pending', 'approved'] },
    })
      .populate('event')
      .sort({ registeredAt: -1 })
      .lean();
    const now = new Date();
    const calendarMonth = buildCalendarMonth(req.query.month, now);
    const upcomingRegistrations = registrations
      .filter(({ event }) => event && new Date(event.endAt) > now)
      .map((registration) => ({
        ...registration,
        event: {
          ...registration.event,
          status: getEventStatus(registration.event, now),
        },
      }));
    const calendarEventsByDate = new Map();
    registrations.forEach((registration) => {
      if (!registration.event) {
        return;
      }

      const eventDate = new Date(registration.event.startAt);
      const dateKey = toCalendarDateKey(eventDate);
      if (!calendarEventsByDate.has(dateKey)) {
        calendarEventsByDate.set(dateKey, []);
      }
      calendarEventsByDate.get(dateKey).push({
        eventId: registration.event._id,
        title: registration.event.title,
        category: registration.event.category,
        description: registration.event.description,
        venue: registration.event.venue,
        startAt: eventDate,
        endAt: registration.event.endAt,
        registrationStatus: registration.status,
        eventStatus: getEventStatus(registration.event, now),
        coverImageUrl: registration.event.coverImageUrl,
      });
    });
    const calendarDays = calendarMonth.days.map((day) => ({
      ...day,
      events: day.inMonth ? calendarEventsByDate.get(day.date) || [] : [],
    }));

    return res.render('participant/dashboard', {
      title: 'Participant dashboard',
      registrations: upcomingRegistrations.slice(0, 5),
      pendingCount: registrations.filter(({ status }) => status === 'pending').length,
      calendarMonth,
      calendarDays,
    });
  } catch (error) {
    return next(error);
  }
}

async function listParticipantRegistrations(req, res, next) {
  try {
    const registrations = await Registration.find({ participant: req.user.id })
      .populate('event')
      .sort({ registeredAt: -1 })
      .lean();
    const now = new Date();
    const rows = registrations
      .filter(({ event }) => event)
      .map((registration) => ({
        ...registration,
        event: {
          ...registration.event,
          status: getEventStatus(registration.event, now),
        },
      }));

    return res.render('participant/registrations', {
      title: 'My registrations',
      registrations: rows,
      message: req.query.notice === 'cancelled' ? 'Your registration was cancelled.' : null,
      messageType: 'success',
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelParticipantRegistration(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.registrationId)) {
      return next(createError(404, 'Registration not found.'));
    }

    const registration = await Registration.findOne({
      _id: req.params.registrationId,
      participant: req.user.id,
    });
    if (!registration) {
      return next(createError(404, 'Registration not found.'));
    }

    const event = await Event.findById(registration.event);
    const actionError = getRegistrationActionError(registration, event, 'cancel');
    if (actionError) {
      return res.status(400).render('participant/registrations', {
        title: 'My registrations',
        registrations: await getParticipantRegistrationRows(req.user.id),
        message: actionError,
        messageType: 'danger',
      });
    }

    registration.status = 'cancelled';
    await registration.save();
    return res.redirect('/participant/registrations?notice=cancelled');
  } catch (error) {
    return next(error);
  }
}

async function getParticipantRegistrationRows(participantId) {
  const registrations = await Registration.find({ participant: participantId })
    .populate('event')
    .sort({ registeredAt: -1 })
    .lean();
  const now = new Date();
  return registrations.filter(({ event }) => event).map((registration) => ({
    ...registration,
    event: { ...registration.event, status: getEventStatus(registration.event, now) },
  }));
}

async function listEventRegistrations(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.eventId)) {
      return next(createError(404, 'Event not found.'));
    }
    const event = await Event.findById(req.params.eventId).lean();
    if (!event) {
      return next(createError(404, 'Event not found.'));
    }

    const registrations = await Registration.find({ event: event._id })
      .populate('participant', 'fullName email')
      .sort({ registeredAt: 1 })
      .lean();
    const counts = {
      total: registrations.length,
      pending: registrations.filter(({ status }) => status === 'pending').length,
      approved: registrations.filter(({ status }) => status === 'approved').length,
      rejected: registrations.filter(({ status }) => status === 'rejected').length,
      cancelled: registrations.filter(({ status }) => status === 'cancelled').length,
      reserved: registrations.filter(({ status }) => ['pending', 'approved'].includes(status)).length,
    };

    return res.render('admin/registrations', {
      title: 'Event registrations',
      event: { ...event, status: getEventStatus(event) },
      registrations,
      counts,
      ...(reviewNotices[req.query.notice] || { message: null, messageType: 'success' }),
    });
  } catch (error) {
    return next(error);
  }
}

async function reviewRegistration(req, res, next, requestedAction = req.params.action) {
  try {
    const { registrationId } = req.params;
    const action = requestedAction;
    if (!mongoose.isValidObjectId(registrationId)) {
      return next(createError(404, 'Registration not found.'));
    }

    const registration = await Registration.findById(registrationId);
    if (!registration) {
      return next(createError(404, 'Registration not found.'));
    }
    const event = await Event.findById(registration.event);
    const actionError = getRegistrationActionError(registration, event, action);
    if (actionError) {
      return res.redirect(`/admin/events/${registration.event}/registrations?notice=invalid-action`);
    }

    registration.status = action === 'approve' ? 'approved' : 'rejected';
    await registration.save();
    return res.redirect(`/admin/events/${event.id}/registrations?notice=updated`);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  participantDashboard,
  listParticipantRegistrations,
  cancelParticipantRegistration,
  listEventRegistrations,
  reviewRegistration,
};
