import React, { useEffect, useState } from 'react';
import { getStudentProfile } from '../../services/studentService';
import { getStudentFriends } from '../../services/friendService';
import StudentSidebar from '../../components/student/StudentSidebar';
import StudentNavbar from '../../components/student/StudentNavbar';
import './StudentFriends.css';

export default function StudentFriends() {
  const [activePage, setActivePage] = useState('Friends');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [friends, setFriends] = useState([]);
  const [profile, setProfile] = useState(null);

  // Invitation Modal States
  const [showInvitation, setShowInvitation] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [shortNote, setShortNote] = useState('Join me for this events');

  // Fetch Friends Data
  // Fetch Friends and Student Profile Data
useEffect(() => {
  let mounted = true;

  const fetchFriends = async () => {
    try {
      const data = await getStudentFriends();

      if (mounted) {
        setFriends(data);
      }
    } catch (error) {
      console.error('Failed to load friends:', error);
    }
  };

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

  fetchFriends();
  fetchProfile();

  return () => {
    mounted = false;
  };
}, []);

// Search and Sort Friends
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

  // Open Invitation Modal
  const handleSendInvitation = (friend) => {
    setSelectedFriend(friend);
    setSelectedEvents([]);
    setShortNote('Join me for this events');
    setShowInvitation(true);
  };

  // Remove Selected Event
  const handleRemoveEvent = (event) => {
    setSelectedEvents((previousEvents) =>
      previousEvents.filter((item) => item !== event)
    );
  };

  // Close Invitation Modal
  const handleCloseInvitation = () => {
    setShowInvitation(false);
    setSelectedFriend(null);
    setSelectedEvents([]);
    setShortNote('Join me for this events');
  };

  // Submit Invitation
  const handleSubmitInvitation = () => {
    // Backend invitation API will be connected later.
    console.log('Invitation details:', {
      recipient: selectedFriend,
      events: selectedEvents,
      note: shortNote,
    });
  };

  return (
    <div className="student-friends-page">

      <StudentSidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="student-friends-main">

        <StudentNavbar username={profile?.username || 'Student'} />

        <div className="student-friends-content">

          <div className="student-friends-header">
            <h1>Friends & Peers</h1>
          </div>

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
                      onClick={() => handleSendInvitation(friend)}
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

        {/* Send Invitation Modal */}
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

                <select disabled value="">
                  <option value="">
                    Select an event
                  </option>
                </select>

              </div>

              {/* Selected Events */}
              <div className="invitation-section invitation-selected">

                <label>Selected</label>

                {selectedEvents.map((event) => (

                  <div
                    className="selected-event"
                    key={event}
                  >
                    <span>{event}</span>

                    <button
                      type="button"
                      onClick={() => handleRemoveEvent(event)}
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
                  onChange={(e) => setShortNote(e.target.value)}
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
