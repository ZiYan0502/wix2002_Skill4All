
import './StudentEventDetails.css';

export default function StudentEventDetails({
  event,
  onClose,
  onJoin,
  isJoining = false,
  isJoined = false,
  joinError = '',
  joinSuccess = '',
}) {
  if (!event) return null;

  // ================= CHECK AVAILABLE SLOTS =================

  const isFull =
    event.joinedCount != null &&
    event.slots != null &&
    Number(event.joinedCount) >= Number(event.slots);
  const isLearningEvent = event.source === 'events' && event.category === 'Learning';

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
            disabled={isJoining}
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
            {event.hours != null
              ? `+${event.hours} Hours`
              : 'Hours unavailable'}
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
              Number of Participants: {
                event.joinedCount != null &&
                event.slots != null
                  ? `${event.joinedCount}/${event.slots} Joined`
                  : event.slots ?? 'Not available'
              }
            </span>
          </div>

          <div className="event-details-item">
            <span>✉</span>
            <span>
              PIC Email: {event.pic_email?.trim() || 'Not provided'}
            </span>
          </div>

          <div className="event-details-item">
            <span>☎</span>
            <span>
              PIC Phone: {event.pic_phone?.trim() || 'Not provided'}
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

        {/* Success Message */}
        {joinSuccess && (
          <div
            className="event-details-success"
            role="status"
          >
            {joinSuccess}
          </div>
        )}

        {/* Error Message */}
        {joinError && (
          <div
            className="event-details-error"
            role="alert"
          >
            {joinError}
          </div>
        )}

        {/* Action Buttons */}
        <div className="event-details-actions">

          <button
            type="button"
            className="event-details-cancel"
            onClick={onClose}
            disabled={isJoining}
          >
            {isJoined || isLearningEvent ? 'Close' : 'Cancel'}
          </button>

          {!isLearningEvent && (
            <button
              type="button"
              className="event-details-join"
              onClick={() => onJoin(event)}
              disabled={
                isJoining ||
                isJoined ||
                isFull ||
                typeof onJoin !== 'function'
              }
            >
              {isJoining
                ? 'Joining...'
                : isJoined
                  ? 'Joined'
                  : isFull
                    ? 'Event Full'
                    : 'Confirm & Join'}
            </button>
          )}

        </div>

      </div>
    </div>
  );
}
