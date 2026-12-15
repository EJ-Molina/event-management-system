const { getEventStatus } = require('./eventStatusService');

const EVENT_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function normalizeFilters(query = {}) {
  const filter = typeof query.filter === 'string' ? query.filter : 'active';
  return {
    filter: EVENT_FILTERS.some((option) => option.value === filter) ? filter : 'active',
    category: typeof query.category === 'string' ? query.category.trim() : '',
    search: typeof query.search === 'string' ? query.search.trim() : '',
    sort: query.sort === 'date-desc' ? 'date-desc' : 'date-asc',
  };
}

function filterAndSortEvents(events, filters, now = new Date()) {
  const search = filters.search.toLocaleLowerCase();
  const results = events
    .map((event) => ({ ...event, status: getEventStatus(event, now) }))
    .filter((event) => {
      if (filters.filter === 'active' && !['Upcoming', 'Ongoing'].includes(event.status)) {
        return false;
      }
      if (filters.filter !== 'active' && filters.filter !== 'all'
        && event.status.toLowerCase() !== filters.filter) {
        return false;
      }
      if (filters.category && event.category !== filters.category) {
        return false;
      }
      if (search && !event.title.toLocaleLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

  results.sort((first, second) => {
    const difference = new Date(first.startAt) - new Date(second.startAt);
    return filters.sort === 'date-desc' ? -difference : difference;
  });

  return results;
}

module.exports = {
  EVENT_FILTERS,
  normalizeFilters,
  filterAndSortEvents,
};
