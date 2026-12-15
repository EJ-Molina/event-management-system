document.addEventListener('DOMContentLoaded', () => {
  const details = document.querySelector('[data-calendar-detail-content]');
  const emptyState = document.querySelector('[data-calendar-empty]');
  const eventButtons = [...document.querySelectorAll('[data-calendar-event]')];

  if (!details || !emptyState || !eventButtons.length) {
    return;
  }

  const title = details.querySelector('[data-calendar-detail-title]');
  const category = details.querySelector('[data-calendar-detail-category]');
  const description = details.querySelector('[data-calendar-detail-description]');
  const venue = details.querySelector('[data-calendar-detail-venue]');
  const start = details.querySelector('[data-calendar-detail-start]');
  const end = details.querySelector('[data-calendar-detail-end]');
  const eventStatus = details.querySelector('[data-calendar-detail-event-status]');
  const registrationStatus = details.querySelector('[data-calendar-detail-registration-status]');
  const image = details.querySelector('[data-calendar-detail-image]');
  const link = details.querySelector('[data-calendar-detail-link]');

  const setDate = (element, value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      element.textContent = 'Not available';
      element.removeAttribute('datetime');
      return;
    }

    element.dateTime = date.toISOString();
    element.textContent = date.toLocaleString();
  };

  const selectEvent = (button) => {
    eventButtons.forEach((eventButton) => {
      eventButton.setAttribute('aria-pressed', String(eventButton === button));
    });

    const event = button.dataset;
    title.textContent = event.eventTitle;
    category.textContent = event.eventCategory;
    description.textContent = event.eventDescription;
    venue.textContent = event.eventVenue;
    setDate(start, event.eventStart);
    setDate(end, event.eventEnd);
    eventStatus.textContent = event.eventStatus;
    eventStatus.className = `status-badge status-${event.eventStatus.toLowerCase()}`;
    registrationStatus.textContent = event.eventRegistrationStatus;
    registrationStatus.className = `status-badge status-${event.eventRegistrationStatus}`;
    link.href = `/events/${encodeURIComponent(event.eventId)}`;

    if (event.eventCover) {
      image.src = event.eventCover;
      image.classList.remove('d-none');
    } else {
      image.removeAttribute('src');
      image.classList.add('d-none');
    }

    emptyState.classList.add('d-none');
    details.classList.remove('d-none');
  };

  eventButtons.forEach((button) => {
    button.addEventListener('click', () => selectEvent(button));
  });

  selectEvent(eventButtons[0]);
});
