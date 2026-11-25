import React, { useEffect, useState } from "react";

import {
  getNgoInvitableProgrammes,
  sendNgoInvitations
} from "../../services/ngoService";

import "./NgoInviteEvent.css";

export default function NgoInviteEvent({
  volunteers = [],
  onClose,
  onSent
}) {
  const [programmes, setProgrammes] = useState([]);
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Load available events
  useEffect(() => {
    let isMounted = true;

    const loadProgrammes = async () => {
      try {
        const data = await getNgoInvitableProgrammes();

        if (isMounted) {
          setProgrammes(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load events.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProgrammes();

    return () => {
      isMounted = false;
    };
  }, []);

  // Add selected event
  const handleSelectEvent = (e) => {
    const programme = programmes.find(
      item => String(item.id) === e.target.value
    );

    if (!programme) return;

    setSelectedEvents(previous =>
      previous.some(item => item.id === programme.id)
        ? previous
        : [...previous, programme]
    );

    setError("");
  };

  // Remove selected event
  const handleRemoveEvent = (programmeId) => {
    setSelectedEvents(previous =>
      previous.filter(item => item.id !== programmeId)
    );
  };

  // Hide already selected events from dropdown
  const availableEvents = programmes.filter(
    programme =>
      !selectedEvents.some(
        selected => selected.id === programme.id
      )
  );

  // Send invitations
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (sending || loading) return;

    if (selectedEvents.length === 0) {
      setError("Please select at least one event.");
      return;
    }

    if (volunteers.length === 0) {
      setError("Please select at least one recipient.");
      return;
    }

    setSending(true);
    setError("");

    let sentCount = 0;
    let skippedCount = 0;
    const invitations = [];
    const failedEvents = [];

    try {
      for (const programme of selectedEvents) {
        try {
          const result = await sendNgoInvitations({
            programmeId: programme.id,
            volunteerIds: volunteers.map(
              volunteer => volunteer.id
            ),
            message
          });

          sentCount += result.sentCount;
          skippedCount += result.skippedCount;
          invitations.push(...result.invitations);

        } catch (err) {
          failedEvents.push(
            `${programme.title}: ${err.message}`
          );
        }
      }

      if (failedEvents.length > 0) {
        setError(
          `${sentCount} invitation(s) created. ` +
          failedEvents.join(" ")
        );

        return;
      }

      onSent?.({
        sentCount,
        skippedCount,
        invitations
      });

      onClose();

    } finally {
      setSending(false);
    }
  };

  return (
    <div className="ngo-invite-overlay">

      <form
        className="ngo-invite-modal"
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ngo-invite-title"
      >

        {/* Modal Title */}
        <header className="ngo-invite-header">

          <h2 id="ngo-invite-title">
            Send Invitation
          </h2>

        </header>

        {/* Recipients */}
        <div className="ngo-invite-recipients">

          {volunteers.map(volunteer => (

            <div
              className="ngo-invite-recipient"
              key={volunteer.id}
            >

              <div className="ngo-invite-avatar">

                {volunteer.profilePic ? (

                  <img
                    src={volunteer.profilePic}
                    alt={volunteer.name}
                  />

                ) : (

                  <span>
                    {volunteer.name
                      ?.charAt(0)
                      .toUpperCase() || "?"}
                  </span>

                )}

              </div>

              <div className="ngo-invite-recipient-info">

                <h3>
                  Recipient : {volunteer.name}
                </h3>

                <p>
                  Email: {volunteer.email || "—"}
                </p>

              </div>

            </div>

          ))}

        </div>

        {/* Select Events */}
        <section className="ngo-invite-section">

          <label htmlFor="ngo-invite-event-select">
            Select Events
          </label>

          <select
            id="ngo-invite-event-select"
            className="ngo-invite-select"
            value=""
            onChange={handleSelectEvent}
            disabled={
              loading ||
              sending ||
              availableEvents.length === 0
            }
          >

            <option value="">
              {loading
                ? "Loading events..."
                : availableEvents.length === 0
                  ? "No available events"
                  : "Select an event"}
            </option>

            {availableEvents.map(programme => (

              <option
                key={programme.id}
                value={String(programme.id)}
              >
                {programme.title}
              </option>

            ))}

          </select>

        </section>

        {/* Selected Events */}
        <section className="ngo-invite-section">

          <h3>Selected</h3>

          <div className="ngo-invite-selected-events">

            {selectedEvents.map(programme => (

              <div
                className="ngo-invite-selected-event"
                key={programme.id}
              >

                <span>{programme.title}</span>

                <button
                  type="button"
                  aria-label={`Remove ${programme.title}`}
                  onClick={() =>
                    handleRemoveEvent(programme.id)
                  }
                  disabled={sending}
                >
                  ×
                </button>

              </div>

            ))}

          </div>

        </section>

        {/* Short Note */}
        <section className="ngo-invite-section">

          <label htmlFor="ngo-invite-note">
            Short Note (Optional)
          </label>

          <textarea
            id="ngo-invite-note"
            rows={3}
            maxLength={500}
            placeholder="Join us for these events"
            value={message}
            onChange={(e) =>
              setMessage(e.target.value)
            }
            disabled={sending}
          />

        </section>

        {/* Error Message */}
        {error && (
          <p className="ngo-invite-error" role="alert">
            {error}
          </p>
        )}

        {/* Footer */}
        <footer className="ngo-invite-footer">

          <button
            type="button"
            className="ngo-invite-cancel"
            onClick={onClose}
            disabled={sending}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="ngo-invite-submit"
            disabled={
              sending ||
              loading ||
              selectedEvents.length === 0 ||
              volunteers.length === 0
            }
          >
            {sending ? "Sending..." : "Send Invite"}
          </button>

        </footer>

      </form>

    </div>
  );
}