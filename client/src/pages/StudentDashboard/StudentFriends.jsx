
import React, { useEffect, useState } from 'react';

import { getStudentProfile } from '../../services/studentService';
import { getStudentFriends } from '../../services/friendService';
import { getStudentProgrammes } from '../../services/studentProgrammeService';

import StudentSidebar from '../../components/student/StudentSidebar';
import StudentNavbar from '../../components/student/StudentNavbar';

import './StudentFriends.css';

export default function StudentFriends() {
  const [activePage, setActivePage] = useState('Friends');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');

  const [friends, setFriends] = useState([]);
  const [profile, setProfile] = useState(null);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  // ================= INVITATION MODAL STATES =================

  const [showInvitation, setShowInvitation] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [shortNote, setShortNote] = useState(
    'Join me for these events!'
  );

  // ================= FETCH DATA =================

  useEffect(() => {
    let mounted = true;

    // Fetch Friends
    const fetchFriends = async () => {
      try {
        const data = await getStudentFriends();

        if (mounted) {
          setFriends(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Failed to load friends:', error);
      }
    };

    // Fetch Student Profile
    const fetchProfile = async () => {
      try {
        const data = await getStudentProfile();

        if (mounted) {
          setProfile(data);
        }
      } catch (error) {
        console.error('Failed to load student profile:', error);
      }
    };

    // Fetch Available Events
    const fetchEvents = async () => {
      try {
        const data = await getStudentProgrammes();

        if (mounted) {
          setEvents(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Failed to load events:', error);

        if (mounted) {
          setEvents([]);
        }
      } finally {
        if (mounted) {
          setEventsLoading(false);
        }
      }
    };

    fetchFriends();
    fetchProfile();
    fetchEvents();

    return () => {
      mounted = false;
    };
  }, []);

  // ================= SEARCH AND SORT FRIENDS =================

  const filteredFriends = friends
    .filter((friend) =>
      `${friend.name} ${friend.email}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }

      if (sortBy === 'hours') {
        return b.hours - a.hours;
      }

      return 0;
    });

  // ================= AVAILABLE EVENTS =================

  const availableEvents = events.filter(
    (event) =>
      !selectedEvents.some(
        (selectedEvent) => selectedEvent.id === event.id
      )
  );

  // ================= OPEN INVITATION MODAL =================

  const handleSendInvitation = (friend) => {
    setSelectedFriend(friend);
    setSelectedEvents([]);
    setShortNote('Join me for these events!');
    setShowInvitation(true);
  };

  // ================= SELECT EVENT =================

  const handleSelectEvent = (e) => {
    const eventId = e.target.value;

    if (!eventId) return;

    const selectedEvent = events.find(
      (event) => String(event.id) === eventId
    );

    if (!selectedEvent) return;

    setSelectedEvents((previousEvents) => {
      const alreadySelected = previousEvents.some(
        (event) => event.id === selectedEvent.id
      );

      if (alreadySelected) {
        return previousEvents;
      }

      return [...previousEvents, selectedEvent];
    });
  };

  // ================= REMOVE SELECTED EVENT =================

  const handleRemoveEvent = (eventId) => {
    setSelectedEvents((previousEvents) =>
      previousEvents.filter((event) => event.id !== eventId)
    );
  };

  // ================= CLOSE INVITATION MODAL =================

  const handleCloseInvitation = () => {
    setShowInvitation(false);
    setSelectedFriend(null);
    setSelectedEvents([]);
    setShortNote('Join me for these events!');
  };

  // ================= SUBMIT INVITATION =================

  const handleSubmitInvitation = () => {
    if (!selectedFriend || selectedEvents.length === 0) {
      return;
    }

    // Backend invitation API will be connected later.
    const invitationData = {
      recipientId: selectedFriend.id,
      eventIds: selectedEvents.map((event) => event.id),
      note: shortNote.trim(),
    };

    console.log('Invitation details:', invitationData);

    alert(
      'Invitation preview completed. Sending API is not connected yet.'
    );

    handleCloseInvitation();
  };

  // ================= PAGE UI =================

  return (
    <div className="student-friends-page">

      <StudentSidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="student-friends-main">

        <StudentNavbar username={profile?.username || 'Student'}
        title="Friends & Peers"
        />

        <div className="student-friends-content">

          {/* Find Friends */}
          <section className="student-find-friends">

            <h2>Find Friends</h2>

            <input
              type="text"
              placeholder="Search the name or email"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Sort by name</option>
              <option value="hours">Sort by hours</option>
            </select>

          </section>

          {/* My Friends */}
          <section className="student-my-friends">

            <h2>My Friends</h2>

            <div className="student-friends-list">

              {filteredFriends.length > 0 ? (

                filteredFriends.map((friend) => (

                  <div
                    className="student-friend-card"
                    key={friend.id}
                  >

                    <div className="student-friend-profile">

                      <div className="student-friend-avatar">
                        👤
                      </div>

                      <div className="student-friend-info">
                        <h3>{friend.name}</h3>
                        <p>{friend.email}</p>
                      </div>

                    </div>

                    <div className="student-friend-stats">

                      <strong>
                        {friend.hours} Volunteer Hours
                      </strong>

                      <span>
                        {friend.badges} badges
                      </span>

                    </div>

                    <button
                      type="button"
                      className="student-send-invitation-btn"
                      onClick={() =>
                        handleSendInvitation(friend)
                      }
                    >
                      Send invitation
                    </button>

                  </div>

                ))

              ) : (

                <p className="student-no-friends">
                  No friends found.
                </p>

              )}

            </div>

          </section>

        </div>

        {/* ================= SEND INVITATION MODAL ================= */}

        {showInvitation && selectedFriend && (

          <div className="invitation-overlay">

            <div className="invitation-modal">

              <h1>Send Invitation</h1>

              {/* Recipient Information */}
              <div className="invitation-recipient">

                <div className="invitation-avatar">
                  👤
                </div>

                <div className="invitation-recipient-info">

                  <h2>
                    Recipient : {selectedFriend.name}
                  </h2>

                  <p>
                    Email: {selectedFriend.email}
                  </p>

                </div>

              </div>

              {/* Select Events */}
              <div className="invitation-section">

                <label>Select Events</label>

                <select
                  value=""
                  onChange={handleSelectEvent}
                  disabled={
                    eventsLoading ||
                    availableEvents.length === 0
                  }
                >

                  <option value="">
                    {eventsLoading
                      ? 'Loading events...'
                      : events.length === 0
                      ? 'No events available'
                      : availableEvents.length === 0
                      ? 'All events selected'
                      : 'Select an event'}
                  </option>

                  {availableEvents.map((event) => (
                    <option
                      key={event.id}
                      value={event.id}
                    >
                      {event.name}
                    </option>
                  ))}

                </select>

              </div>

              {/* Selected Events */}
              <div className="invitation-section invitation-selected">

                <label>Selected</label>

                {selectedEvents.map((event) => (

                  <div
                    className="selected-event"
                    key={event.id}
                  >

                    <span>{event.name}</span>

                    <button
                      type="button"
                      aria-label={`Remove ${event.name}`}
                      onClick={() =>
                        handleRemoveEvent(event.id)
                      }
                    >
                      ×
                    </button>

                  </div>

                ))}

              </div>

              {/* Short Note */}
              <div className="invitation-section invitation-note">

                <label>Short Note (Optional)</label>

                <textarea
                  value={shortNote}
                  onChange={(e) =>
                    setShortNote(e.target.value)
                  }
                />

              </div>

              {/* Modal Buttons */}
              <div className="invitation-actions">

                <button
                  type="button"
                  className="invitation-cancel-btn"
                  onClick={handleCloseInvitation}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="invitation-submit-btn"
                  onClick={handleSubmitInvitation}
                  disabled={selectedEvents.length === 0}
                >
                  Send Invite
                </button>

              </div>

            </div>

          </div>

        )}

      </main>

    </div>
  );
}
