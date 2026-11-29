import React from 'react';
import './StudentEventDetails.css';

export default function StudentEventDetails({
  event,
  onClose,
}) {
  if (!event) return null;

  return (
    <div className="event-details-overlay">
      <div
        className="event-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-details-title"
      >

        {/* Modal Header */}
        <div className="event-details-header">
          <h1 id="event-details-title">
            Event Details
          </h1>

          <button
            type="button"
            className="event-details-close"
            onClick={onClose}
            aria-label="Close event details"
          >
            ×
          </button>
        </div>

        {/* Cover Image */}
        <div className="event-details-cover">
          {event.imageUrl && (
            <img
              src={event.imageUrl}
              alt={event.name}
            />
          )}
        </div>

        {/* Event Name */}
        <h2 className="event-details-name">
          {event.name}
        </h2>

        {/* Organization */}
        <div className="event-details-organization">
          {event.ngoLogo && (
            <img
              src={event.ngoLogo}
              alt={event.ngoName}
            />
          )}

          <span>{event.ngoName}</span>
        </div>

        {/* Category and Hours */}
        <div className="event-details-badges">
          <span className="event-details-category">
            {event.category}
          </span>

          <span className="event-details-hours">
            +{event.hours} Hours
          </span>
        </div>

        {/* Event Information */}
        <div className="event-details-information">

          <div className="event-details-item">
            <span>📅</span>
            <span>
              Date: {event.date || 'Not available'}
            </span>
          </div>

          <div className="event-details-item">
            <span>◷</span>
            <span>
              Time: {event.time || 'Not available'}
            </span>
          </div>

          <div className="event-details-item">
            <span>📍</span>
            <span>
              Location: {event.location || 'Not available'}
            </span>
          </div>

          <div className="event-details-item">
            <span>👥</span>
            <span>
              Slots: {
                event.joinedCount != null
                  ? `${event.joinedCount}/${event.slots} Joined`
                  : event.slots ?? 'Not available'
              }
            </span>
          </div>

        </div>

        {/* Description */}
        <div className="event-details-description">
          <h3>Description</h3>

          <p>
            {event.description || 'No description available.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="event-details-actions">
          <button
            type="button"
            className="event-details-cancel"
            onClick={onClose}
          >
            Cancel
          </button>

          <button
            type="button"
            className="event-details-join"
            disabled
          >
            Confirm & Join
          </button>
        </div>

      </div>
    </div>
  );
}
