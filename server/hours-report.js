function buildHoursTotals(activities) {
  const totals = activities.reduce((result, activity) => {
    if (activity.status !== 'VERIFIED') return result;
    if (activity.category === 'VOLUNTEER') result.volunteer += activity.hours;
    if (activity.category === 'LEARNING') result.learning += activity.hours;
    return result;
  }, { volunteer: 0, learning: 0 });

  totals.volunteer = Number(totals.volunteer.toFixed(2));
  totals.learning = Number(totals.learning.toFixed(2));
  totals.total = Number((totals.volunteer + totals.learning).toFixed(2));
  return totals;
}

function filterHoursActivities(activities, category) {
  if (!category || category === 'ALL') return activities;
  return activities.filter((activity) => activity.category === category);
}

module.exports = { buildHoursTotals, filterHoursActivities };
