function getEventStatus(event, now = new Date()) {
  if (event.isCancelled) {
    return 'Cancelled';
  }

  if (now < new Date(event.startAt)) {
    return 'Upcoming';
  }

  if (now >= new Date(event.startAt) && now < new Date(event.endAt)) {
    return 'Ongoing';
  }

  return 'Completed';
}

module.exports = {
  getEventStatus,
};
