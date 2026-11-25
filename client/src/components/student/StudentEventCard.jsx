
import React from 'react';

export default function StudentEventCard({ event, onView }) {
  return (
    <div className="student-event-card">

      {/* Event Image */}
      <div className="student-event-image">
        {event.imageUrl ? (
          <img src={event.imageUrl} alt={event.name} />
        ) : (
          <div className="student-event-image-placeholder">
            Event Image
          </div>
        )}

        <span className="student-event-hours">
          +{event.hours} Hours
        </span>
      </div>

      {/* Event Information */}
      <div className="student-event-info">
        <h2>{event.name}</h2>

        <div className="student-event-organization">
          {event.ngoLogoUrl && (
            <img src={event.ngoLogoUrl} alt={event.ngoName} />
          )}

          <span>{event.ngoName}</span>
        </div>

        <button
          type="button"
          className="student-event-view-btn"
          onClick={() => onView(event)}
        >
          {event.category === 'Learning' ? 'View Class' : 'View Event'}
        </button>
      </div>

    </div>
  );
}
