const test = require('node:test');
const assert = require('node:assert/strict');
const { buildHoursTotals, filterHoursActivities } = require('./hours-report');

test('totals include only verified volunteer and learning activities', () => {
  const activities = [
    { category: 'VOLUNTEER', hours: 2.5, status: 'VERIFIED' },
    { category: 'LEARNING', hours: 4, status: 'VERIFIED' },
    { category: 'VOLUNTEER', hours: 3, status: 'PENDING' },
    { category: 'VOLUNTEER', hours: 8, status: 'REJECTED' }
  ];

  assert.deepEqual(buildHoursTotals(activities), { volunteer: 2.5, learning: 4, total: 6.5 });
});

test('category filter supports all, volunteer, and learning activities', () => {
  const activities = [
    { category: 'VOLUNTEER' },
    { category: 'LEARNING' }
  ];

  assert.equal(filterHoursActivities(activities, 'ALL'), activities);
  assert.deepEqual(filterHoursActivities(activities, 'VOLUNTEER'), [activities[0]]);
  assert.deepEqual(filterHoursActivities(activities, 'LEARNING'), [activities[1]]);
});
