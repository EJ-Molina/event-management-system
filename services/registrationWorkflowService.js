function getRegistrationActionError(registration, event, action, now = new Date()) {
  if (!registration || !event) {
    return 'Registration or event could not be found.';
  }

  if (action === 'approve' || action === 'reject') {
    if (registration.status !== 'pending') {
      return 'Only pending registrations can be reviewed.';
    }

    if (action === 'approve' && event.isCancelled) {
      return 'Registrations cannot be approved for a cancelled event.';
    }

    if (action === 'approve' && new Date(event.startAt) <= now) {
      return 'Registrations cannot be approved after the event has started.';
    }

    return null;
  }

  if (action === 'cancel') {
    if (!['pending', 'approved'].includes(registration.status)) {
      return 'Only pending or approved registrations can be cancelled.';
    }

    if (new Date(event.startAt) <= now) {
      return 'Registrations cannot be cancelled after the event has started.';
    }

    return null;
  }

  return 'This registration action is not supported.';
}

module.exports = {
  getRegistrationActionError,
};
