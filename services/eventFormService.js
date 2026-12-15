function readString(body, field) {
  return typeof body[field] === 'string' ? body[field].trim() : '';
}

function parseLocalDateTime(value, timezoneOffset) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  const offset = Number(timezoneOffset);

  if (!match || !Number.isInteger(offset) || offset < -840 || offset > 840) {
    return null;
  }

  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const checkDate = new Date(0);
  checkDate.setUTCFullYear(year, month - 1, day);
  checkDate.setUTCHours(hour, minute, 0, 0);
  const localTime = checkDate.getTime();

  if (
    year < 1
    || checkDate.getUTCFullYear() !== year
    || checkDate.getUTCMonth() !== month - 1
    || checkDate.getUTCDate() !== day
    || checkDate.getUTCHours() !== hour
    || checkDate.getUTCMinutes() !== minute
  ) {
    return null;
  }

  return new Date(localTime + offset * 60 * 1000);
}

function validateEventInput(body) {
  const values = {
    title: readString(body, 'title'),
    description: readString(body, 'description'),
    category: readString(body, 'category'),
    venue: readString(body, 'venue'),
    startAt: readString(body, 'startAt'),
    endAt: readString(body, 'endAt'),
    registrationDeadline: readString(body, 'registrationDeadline'),
    capacity: readString(body, 'capacity'),
    startAtTimezoneOffset: readString(body, 'startAtTimezoneOffset'),
    endAtTimezoneOffset: readString(body, 'endAtTimezoneOffset'),
    registrationDeadlineTimezoneOffset: readString(body, 'registrationDeadlineTimezoneOffset'),
  };
  const errors = {};

  if (values.title.length < 3 || values.title.length > 150) {
    errors.title = 'Enter a title between 3 and 150 characters.';
  }
  if (values.description.length < 10 || values.description.length > 10000) {
    errors.description = 'Enter a description between 10 and 10,000 characters.';
  }
  if (!values.category || values.category.length > 50) {
    errors.category = 'Enter a category up to 50 characters.';
  }
  if (!values.venue || values.venue.length > 200) {
    errors.venue = 'Enter a venue up to 200 characters.';
  }

  const startAt = parseLocalDateTime(values.startAt, values.startAtTimezoneOffset);
  const endAt = parseLocalDateTime(values.endAt, values.endAtTimezoneOffset);
  const registrationDeadline = parseLocalDateTime(
    values.registrationDeadline,
    values.registrationDeadlineTimezoneOffset,
  );

  if (!startAt) {
    errors.startAt = 'Choose a valid start date and time.';
  }
  if (!endAt) {
    errors.endAt = 'Choose a valid end date and time.';
  }
  if (!registrationDeadline) {
    errors.registrationDeadline = 'Choose a valid registration deadline.';
  }
  if (startAt && endAt && endAt <= startAt) {
    errors.endAt = 'End date and time must be later than the start.';
  }
  if (startAt && registrationDeadline && registrationDeadline > startAt) {
    errors.registrationDeadline = 'Deadline must be on or before the event start.';
  }

  const capacity = Number(values.capacity);
  if (!/^[1-9]\d*$/.test(values.capacity) || !Number.isSafeInteger(capacity)) {
    errors.capacity = 'Enter a whole number greater than zero.';
  }

  return {
    values,
    errors,
    data: Object.keys(errors).length ? null : {
      title: values.title,
      description: values.description,
      category: values.category,
      venue: values.venue,
      startAt,
      endAt,
      registrationDeadline,
      capacity,
    },
  };
}

function canSetEventCapacity(capacity, reservedRegistrations) {
  return Number.isSafeInteger(capacity)
    && Number.isInteger(reservedRegistrations)
    && reservedRegistrations >= 0
    && capacity >= reservedRegistrations;
}

module.exports = {
  parseLocalDateTime,
  validateEventInput,
  canSetEventCapacity,
};
