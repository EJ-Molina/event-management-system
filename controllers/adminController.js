const createError = require('http-errors');
const mongoose = require('mongoose');
const {
  deleteEventImage,
  storeEventImage,
} = require('../services/eventImageService');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const {
  countRegistrationsByEvent,
  countReservedRegistrations,
} = require('../services/registrationService');
const { getEventStatus } = require('../services/eventStatusService');
const {
  canSetEventCapacity,
  validateEventInput,
} = require('../services/eventFormService');
const {
  EVENT_FILTERS,
  filterAndSortEvents,
  normalizeFilters,
} = require('../services/eventListingService');

const notices = {
  created: 'Event created.',
  updated: 'Event details saved.',
  cancelled: 'Event cancelled. Existing registration records were preserved.',
  'delete-blocked': 'This event has registrations and cannot be deleted. Cancel it to preserve its history.',
  'already-cancelled': 'This event is already cancelled.',
};

function eventValues(event) {
  return {
    title: event.title || '',
    description: event.description || '',
    category: event.category || '',
    coverImageUrl: event.coverImageUrl || '',
    venue: event.venue || '',
    startAt: '',
    endAt: '',
    registrationDeadline: '',
    capacity: event.capacity ? String(event.capacity) : '',
    startAtTimezoneOffset: '',
    endAtTimezoneOffset: '',
    registrationDeadlineTimezoneOffset: '',
  };
}

function getModelValidationErrors(error) {
  return Object.fromEntries(
    Object.entries(error.errors || {}).map(([field, validationError]) => [
      field,
      validationError.message,
    ]),
  );
}

function renderEventForm(res, {
  status = 200,
  isEditing = false,
  eventId = '',
  values = eventValues({}),
  utcValues = {},
  errors = {},
  message = null,
}) {
  return res.status(status).render('admin/event-form', {
    title: isEditing ? 'Edit event' : 'Create event',
    isEditing,
    eventId,
    values,
    utcValues,
    errors,
    message,
  });
}

function addUploadError(parsed, req) {
  if (req.fileUploadError) {
    parsed.errors.coverImageUrl = req.fileUploadError;
    parsed.data = null;
  }
  return parsed;
}

async function findEventOrNull(eventId) {
  if (!mongoose.isValidObjectId(eventId)) {
    return null;
  }

  return Event.findById(eventId);
}

async function renderEventDetails(req, res, eventId, options = {}) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw createError(404, 'Event not found.');
  }

  const event = await Event.findById(eventId)
    .populate('createdBy', 'fullName')
    .lean();

  if (!event) {
    throw createError(404, 'Event not found.');
  }

  const counts = await countRegistrationsByEvent([event._id]);
  const registrationCounts = counts.get(String(event._id)) || { total: 0, reserved: 0 };
  const notice = options.message || notices[req.query.notice] || null;

  return res.status(options.status || 200).render('admin/event-detail', {
    title: event.title,
    event: {
      ...event,
      status: getEventStatus(event),
    },
    registrationCounts,
    message: notice,
    reasonError: options.reasonError || null,
    cancellationReason: options.cancellationReason || '',
  });
}

async function dashboard(req, res, next) {
  try {
    const [events, pendingRegistrations] = await Promise.all([
      Event.find().populate('createdBy', 'fullName').sort({ startAt: 1 }).lean(),
      Registration.countDocuments({ status: 'pending' }),
    ]);
    const withStatus = events.map((event) => ({
      ...event,
      status: getEventStatus(event),
    }));
    const overviewEvents = withStatus
      .filter((event) => ['Upcoming', 'Ongoing'].includes(event.status))
      .slice(0, 6);

    return res.render('admin/dashboard', {
      title: 'Admin dashboard',
      summary: {
        totalEvents: events.length,
        upcomingEvents: withStatus.filter((event) => event.status === 'Upcoming').length,
        ongoingEvents: withStatus.filter((event) => event.status === 'Ongoing').length,
        pendingRegistrations,
      },
      overviewEvents,
    });
  } catch (error) {
    return next(error);
  }
}

async function listEvents(req, res, next) {
  try {
    const [events, categories] = await Promise.all([
      Event.find().populate('createdBy', 'fullName').sort({ startAt: 1 }).lean(),
      Event.distinct('category'),
    ]);
    const filters = normalizeFilters(req.query);
    const counts = await countRegistrationsByEvent(events.map((event) => event._id));
    const eventsWithCounts = events.map((event) => ({
      ...event,
      registrationCounts: counts.get(String(event._id)) || { total: 0, reserved: 0 },
    }));
    const filteredEvents = filterAndSortEvents(eventsWithCounts, filters);
    const filterLinks = EVENT_FILTERS.map((option) => {
      const params = new URLSearchParams({
        filter: option.value,
        search: filters.search,
        category: filters.category,
        sort: filters.sort,
      });

      return {
        ...option,
        href: `/admin/events?${params.toString()}`,
        active: filters.filter === option.value,
      };
    });

    return res.render('admin/events', {
      title: 'Manage events',
      events: filteredEvents,
      categories: categories.sort((first, second) => first.localeCompare(second)),
      filters,
      filterLinks,
      message: notices[req.query.notice] || null,
    });
  } catch (error) {
    return next(error);
  }
}

function newEventForm(req, res) {
  return renderEventForm(res, {});
}

async function createEvent(req, res, next) {
  let uploadedImagePath;
  try {
    const parsed = addUploadError(validateEventInput(req.body), req);
    if (!parsed.data) {
      return renderEventForm(res, {
        status: 400,
        values: parsed.values,
        errors: parsed.errors,
        message: 'Please correct the highlighted fields.',
      });
    }

    uploadedImagePath = await storeEventImage(req.file);
    await Event.create({
      ...parsed.data,
      coverImageUrl: uploadedImagePath || '',
      createdBy: req.user.id,
    });

    return res.redirect('/admin/events?notice=created');
  } catch (error) {
    if (uploadedImagePath) {
      await deleteEventImage(uploadedImagePath);
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return renderEventForm(res, {
        status: 400,
        values: validateEventInput(req.body).values,
        errors: getModelValidationErrors(error),
        message: 'Please correct the highlighted fields.',
      });
    }

    return next(error);
  }
}

async function editEventForm(req, res, next) {
  try {
    const event = await findEventOrNull(req.params.eventId);
    if (!event) {
      return next(createError(404, 'Event not found.'));
    }

    return renderEventForm(res, {
      isEditing: true,
      eventId: event.id,
      values: eventValues(event),
      utcValues: {
        startAt: event.startAt.toISOString(),
        endAt: event.endAt.toISOString(),
        registrationDeadline: event.registrationDeadline.toISOString(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateEvent(req, res, next) {
  let uploadedImagePath;
  let eventSaved = false;
  let currentImagePath = '';
  try {
    const event = await findEventOrNull(req.params.eventId);
    if (!event) {
      return next(createError(404, 'Event not found.'));
    }

    currentImagePath = event.coverImageUrl || '';
    const parsed = addUploadError(validateEventInput(req.body), req);
    parsed.values.coverImageUrl = currentImagePath;
    if (!parsed.data) {
      return renderEventForm(res, {
        status: 400,
        isEditing: true,
        eventId: event.id,
        values: parsed.values,
        errors: parsed.errors,
        message: 'Please correct the highlighted fields.',
      });
    }

    const reserved = await countReservedRegistrations(event._id);
    if (!canSetEventCapacity(parsed.data.capacity, reserved)) {
      return renderEventForm(res, {
        status: 400,
        isEditing: true,
        eventId: event.id,
        values: parsed.values,
        errors: {
          capacity: `Capacity cannot be lower than the ${reserved} pending or approved registrations.`,
        },
        message: 'Please correct the highlighted fields.',
      });
    }

    const previousImagePath = event.coverImageUrl;
    uploadedImagePath = await storeEventImage(req.file);
    Object.assign(event, parsed.data);
    if (uploadedImagePath) {
      event.coverImageUrl = uploadedImagePath;
    }
    await event.save();
    eventSaved = true;
    if (uploadedImagePath && previousImagePath !== uploadedImagePath) {
      try {
        await deleteEventImage(previousImagePath);
      } catch (error) {
        console.error('Unable to remove the replaced event image:', error);
      }
    }
    return res.redirect(`/admin/events/${event.id}?notice=updated`);
  } catch (error) {
    if (uploadedImagePath && !eventSaved) {
      await deleteEventImage(uploadedImagePath);
    }

    if (error instanceof mongoose.Error.ValidationError) {
      const values = validateEventInput(req.body).values;
      values.coverImageUrl = currentImagePath;
      return renderEventForm(res, {
        status: 400,
        isEditing: true,
        eventId: req.params.eventId,
        values,
        errors: getModelValidationErrors(error),
        message: 'Please correct the highlighted fields.',
      });
    }

    return next(error);
  }
}

async function eventDetails(req, res, next) {
  try {
    return await renderEventDetails(req, res, req.params.eventId);
  } catch (error) {
    return next(error);
  }
}

async function cancelEvent(req, res, next) {
  try {
    const event = await findEventOrNull(req.params.eventId);
    if (!event) {
      return next(createError(404, 'Event not found.'));
    }
    if (event.isCancelled) {
      return res.redirect(`/admin/events/${event.id}?notice=already-cancelled`);
    }

    const cancellationReason = typeof req.body.cancellationReason === 'string'
      ? req.body.cancellationReason.trim()
      : '';
    if (!cancellationReason || cancellationReason.length > 500) {
      return await renderEventDetails(req, res, event.id, {
        status: 400,
        message: 'Please provide a cancellation reason.',
        reasonError: 'Enter a reason up to 500 characters.',
        cancellationReason,
      });
    }

    event.isCancelled = true;
    event.cancellationReason = cancellationReason;
    await event.save();
    return res.redirect(`/admin/events/${event.id}?notice=cancelled`);
  } catch (error) {
    return next(error);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const event = await findEventOrNull(req.params.eventId);
    if (!event) {
      return next(createError(404, 'Event not found.'));
    }

    const hasRegistrations = await Registration.exists({ event: event._id });
    if (hasRegistrations) {
      return res.redirect(`/admin/events/${event.id}?notice=delete-blocked`);
    }

    await event.deleteOne();
    try {
      await deleteEventImage(event.coverImageUrl);
    } catch (error) {
      console.error('Unable to remove the deleted event image:', error);
    }
    return res.redirect('/admin/events');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  dashboard,
  listEvents,
  newEventForm,
  createEvent,
  editEventForm,
  updateEvent,
  eventDetails,
  cancelEvent,
  deleteEvent,
};
