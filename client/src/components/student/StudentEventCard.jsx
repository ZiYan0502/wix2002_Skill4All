
import React from 'react';

export default function StudentEventCard({ event, onView }) {
  if (!event) return null;

  const isLearning = event.category === 'Learning';

  return (
    <div className="student-event-card">

      {/* Event Cover Image */}
      <div className="student-event-image">

        {event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.name}
          />
        ) : (
          <div className="student-event-image-placeholder" />
        )}

        {/* Hours Badge */}
        <span className="student-event-hours">
          +{event.hours} Hours
        </span>

      </div>

      {/* Event Information */}
      <div className="student-event-info">

        <h2>{event.name}</h2>

        {/* Organization */}
        <div className="student-event-organization">

          {event.ngoLogo && (
            <img
              src={event.ngoLogo}
              alt={event.ngoName}
            />
          )}

          <span>{event.ngoName}</span>

        </div>

        {/* View Event Button */}
        <button
          type="button"
          className="student-event-view-btn"
          onClick={() => onView(event)}
        >
          {isLearning ? 'View Class' : 'View Event'}
        </button>

      </div>

    </div>
  );
}
