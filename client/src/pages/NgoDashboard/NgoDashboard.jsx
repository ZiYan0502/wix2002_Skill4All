
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NgoSidebar from '../../components/ngo/NgoSidebar';
import NgoNavbar from '../../components/ngo/NgoNavbar';
import './NgoDashboard.css';

import {
  getNgoProgrammes,
  getNgoAttendees,
  getNgoProfile
} from '../../services/ngoService';

export default function Dashboard() {
  const navigate = useNavigate();
  const cardsTrackRef = useRef(null);

  const [cards, setCards] = useState([]);
  const [editingStatusId, setEditingStatusId] = useState(null);
  const [attendees, setAttendees] = useState([]);

  const [userName, setUserName] = useState('');
  const [profilePic, setProfilePic] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [attendeeSearch, setAttendeeSearch] = useState('');

  const [sortBy, setSortBy] = useState('name');
  const [attendeeSortBy, setAttendeeSortBy] = useState('name');

  const [selectedAttendees, setSelectedAttendees] = useState([]);
  const [pendingAttendance, setPendingAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Role protection
  useEffect(() => {
    const role = localStorage.getItem('userRole');

    if (role === 'student') {
      navigate('/student-dashboard', { replace: true });
    } else if (!role) {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  // Load dashboard data
  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      try {
        setLoading(true);
        setError('');

        const [programmes, attendeeList, profile] =
          await Promise.all([
            getNgoProgrammes(),
            getNgoAttendees(),
            getNgoProfile()
          ]);

        if (!isMounted) return;

        setCards(Array.isArray(programmes) ? programmes : []);
        setAttendees(Array.isArray(attendeeList) ? attendeeList : []);

        setUserName(profile?.name || '');
        setProfilePic(profile?.profilePic || null);
      } catch (err) {
        if (isMounted) {
          setError('Failed to load dashboard data.');
          console.error('Failed to load NGO dashboard:', err);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter and sort programmes
  const filteredCards = [...cards]
    .filter((card) =>
      (card.title || '')
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'name') {
        return (a.title || '').localeCompare(b.title || '');
      }
      return 0;
    });

  // Filter and sort attendees
  const filteredAttendees = [...attendees]
    .filter((person) =>
      (person.name || '')
        .toLowerCase()
        .includes(attendeeSearch.toLowerCase())
    )
    .sort((a, b) => {
      if (attendeeSortBy === 'name') {
        return (a.name || '').localeCompare(b.name || '');
      }
      return 0;
    });

    // Update programme status
    const handleStatusChange = (programmeId, newStatus) => {
      setCards((previousCards) =>
        previousCards.map((card) =>
          card.id === programmeId
      ? { ...card, status: newStatus }
      : card
    )
   );
   setEditingStatusId(null);
  };

  // Carousel
  const scrollCards = (direction) => {
    cardsTrackRef.current?.scrollBy({
      left: direction * 280,
      behavior: 'smooth'
    });
  };

  // Profile picture upload
  const handleProfilePicUpload = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      alert('Please upload a JPG or PNG image.');
      e.target.value = '';
      return;
    }

    setProfilePic(URL.createObjectURL(file));
  };

  // Select attendee
  const handleSelectAttendee = (id) => {
    setSelectedAttendees((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  // Select all attendees currently displayed
  const handleSelectAll = () => {
    const visibleIds = filteredAttendees.map((person) => person.id);

    const allSelected = visibleIds.every((id) =>
      selectedAttendees.includes(id)
    );

    if (allSelected) {
      setSelectedAttendees((previous) =>
        previous.filter((id) => !visibleIds.includes(id))
      );
    } else {
      setSelectedAttendees((previous) =>
        [...new Set([...previous, ...visibleIds])]
      );
    }
  };

  // Set temporary attendance status
  const handleAttendanceChange = (id, status) => {
    setPendingAttendance((previous) => ({
      ...previous,
      [id]: status
    }));
  };

  // Confirm selected attendance locally
  const handleConfirmAttendance = () => {
    if (selectedAttendees.length === 0) {
      alert('Please select at least one attendee.');
      return;
    }

    setAttendees((previous) =>
      previous.map((person) => {
        if (!selectedAttendees.includes(person.id)) {
          return person;
        }

        return {
          ...person,
          attendance:
            pendingAttendance[person.id] ||
            person.attendance ||
            'Present'
        };
      })
    );

    setSelectedAttendees([]);
    setPendingAttendance({});
    alert('Attendance updated in the current page.');
  };

  return (
    <div className="dashboard-container">

      {/* Sidebar */}
      <NgoSidebar activePage="dashboard" />

      {/* Main Content */}
      <main className="main-content">

        {/* Navbar */}
        <NgoNavbar
        username={userName}
        profilePic={profilePic}
        />

        {/* Dashboard Body */}
        <div className="dashboard-body">

          {error && (
            <p className="error-message">{error}</p>
          )}

          {loading && <p>Loading...</p>}

          {/* Dashboard */}
          {!loading && (
            <>

              {/* Actions Row */}
              <div className="actions-row">

              <div className="search-bar">
                <span className="search-icon">⌕</span>
                
                <input
                type="text"
                placeholder="Search programmes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                />
                </div>

                <select
                  className="sort-btn"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="name">Sort by name</option>
                </select>

                <button
                  className="create-btn"
                  type="button"
                  disabled
                  title="Waiting for Backend API"
                >
                  Create Post ＋
                </button>

              </div>

              {/* Programme Carousel */}
              <div className="cards-carousel">

                <button
                  className="carousel-arrow left"
                  type="button"
                  onClick={() => scrollCards(-1)}
                  disabled={filteredCards.length === 0}
                >
                  〈
                </button>

                <div
                  className="cards-track"
                  ref={cardsTrackRef}
                >

                  {filteredCards.length > 0 ? (
                    filteredCards.map((card) => (
                      <div className="program-card" key={card.id}>

                        <div className="card-image-area">

                          {card.imageUrl ? (
                            <img
                              src={card.imageUrl}
                              alt={card.title}
                            />
                          ) : (
                            <span>No Image</span>
                          )}

                          {card.status && (
                            <span
                              className={`status-badge ${card.status.toLowerCase()}`}
                            >
                              {card.status}
                            </span>
                          )}

                        </div>

                        <div className="card-info-area">

                          <h3>{card.title}</h3>
                          <p>{card.category}</p>

                        <div className="edit-status-wrapper">
                          <button
                          className="edit-btn"
                          type="button"
                          onClick={() =>
                            setEditingStatusId(
                              editingStatusId === card.id ? null : card.id
                            )
                          }
                          >
                            Edit
                            </button>
                            
                            {editingStatusId === card.id && (
                              <div className="status-dropdown">
                                
                                {["Ongoing", "Pending", "Done"].map((status) => (
                                  <button
                                  key={status}
                                  type="button"
                                  className={`status-option ${status.toLowerCase()}`}
                                  onClick={() =>
                                    handleStatusChange(card.id, status)
                                  }
                                  >
                                    {status}
                                    </button>
                                  ))}
                                  
                                  </div>
                                )}
                                
                              </div>

                        </div>

                      </div>
                    ))
                  ) : (
                    <p className="student-events-placeholder">
                      No programmes available yet.
                    </p>
                  )}

                </div>

                <button
                  className="carousel-arrow right"
                  type="button"
                  onClick={() => scrollCards(1)}
                  disabled={filteredCards.length === 0}
                >
                  〉
                </button>

              </div>

              {/* Attendance Section */}
              <div className="table-section">

                <div className="table-header-row">

                  <div className="table-title">
                    <h2>Attendance List</h2>
                  </div>

                  <div className="table-actions">

                    <button type="button" disabled>
                      + Add Name
                    </button>

                    <div className="search-bar small-search">
                      <input
                        type="text"
                        placeholder="Search attendee..."
                        value={attendeeSearch}
                        onChange={(e) => setAttendeeSearch(e.target.value)}
                      />
                      <span className="search-icon">🔍</span>
                    </div>

                    <select
                      className="sort-btn"
                      value={attendeeSortBy}
                      onChange={(e) => setAttendeeSortBy(e.target.value)}
                    >
                      <option value="name">Sort by name</option>
                    </select>

                    <button
                      className="confirm-attendance-btn"
                      type="button"
                      onClick={handleConfirmAttendance}
                      disabled={selectedAttendees.length === 0}
                    >
                      Confirm Attendance
                    </button>

                  </div>

                </div>

                <div className="table-container">

                  <table>

                    <thead>
                      <tr>
                        <th>
                          <input
                            type="checkbox"
                            className="attendance-checkbox"
                            checked={
                              filteredAttendees.length > 0 &&
                              filteredAttendees.every((person) =>
                                selectedAttendees.includes(person.id)
                              )
                            }
                            onChange={handleSelectAll}
                          />
                        </th>
                        <th>NAME</th>
                        <th>CONTACT</th>
                        <th>HOURS</th>
                        <th>ATTENDANCE</th>
                        <th>ACTION</th>
                      </tr>
                    </thead>

                    <tbody>

                      {filteredAttendees.length > 0 ? (
                        filteredAttendees.map((person) => {

                          const currentAttendance =
                            pendingAttendance[person.id] ||
                            person.attendance ||
                            'Not recorded';

                          return (
                            <tr key={person.id}>

                              <td>
                                <input
                                  type="checkbox"
                                  className="attendance-checkbox"
                                  checked={selectedAttendees.includes(person.id)}
                                  onChange={() => handleSelectAttendee(person.id)}
                                />
                              </td>

                              <td>
                                <div className="name-cell">

                                  <div className="avatar small-avatar">
                                    {person.profilePic ? (
                                      <img
                                        src={person.profilePic}
                                        alt={person.name}
                                        className="profile-img"
                                      />
                                    ) : (
                                      '👤'
                                    )}
                                  </div>

                                  <span>{person.name}</span>

                                </div>
                              </td>

                              <td>
                                {person.contact || person.email || '—'}
                              </td>

                              <td>
                                {person.hours ?? '—'}
                              </td>

                              <td>
                                <div className="attendance-cell">

                                  <button
                                    className="attend-btn present"
                                    type="button"
                                    title="Present"
                                    onClick={() =>
                                      handleAttendanceChange(person.id, 'Present')
                                    }
                                  >
                                    ✓
                                  </button>

                                  <button
                                    className="attend-btn absent"
                                    type="button"
                                    title="Absent"
                                    onClick={() =>
                                      handleAttendanceChange(person.id, 'Absent')
                                    }
                                  >
                                    ✕
                                  </button>

                                  <span className="attendance-status">
                                    {currentAttendance}
                                  </span>

                                </div>
                              </td>

                              <td>
                                <button
                                  className="delete-post-btn"
                                  type="button"
                                  disabled
                                  title="Waiting for Backend API"
                                >
                                  Delete
                                </button>
                              </td>

                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan="6">
                            No attendees available yet.
                          </td>
                        </tr>
                      )}

                    </tbody>

                  </table>

                </div>

              </div>

            </>
          )}

        </div>

      </main>
    </div>
  );
}
