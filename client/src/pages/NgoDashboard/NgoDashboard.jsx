import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NgoSidebar from '../../components/ngo/NgoSidebar';
import NgoNavbar from '../../components/ngo/NgoNavbar';
import './NgoDashboard.css';
import NgoCreatePost from '../../components/ngo/NgoCreatePost';
import { USE_MOCK_DATA } from '../../services/config';

import {
  getNgoProgrammes,
  getNgoAttendees,
  getNgoProfile,
  updateNgoProgramme
} from '../../services/ngoService';

export default function Dashboard() {
  const navigate = useNavigate();
  const cardsTrackRef = useRef(null);

  const [cards, setCards] = useState([]);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [editingStatusId, setEditingStatusId] = useState(null);
  const [editingProgramme, setEditingProgramme] = useState(null);
  const [attendees, setAttendees] = useState([]);

  const [userName, setUserName] = useState('');
  const [profilePic, setProfilePic] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [attendeeSearch, setAttendeeSearch] = useState('');

  const [sortBy, setSortBy] = useState('name');
  const [attendeeSortBy, setAttendeeSortBy] = useState('name');

  const [editingAttendance, setEditingAttendance] = useState(false);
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
// Filter and sort programmes
const filteredCards = [...cards]
  .filter((card) => card.status !== 'Done')
  .filter((card) =>
    (card.title || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  )
  .sort((a, b) => {
    if (sortBy === 'name') {
      return (a.title || '').localeCompare(b.title || '');
    }

    if (sortBy === 'category') {
      return (a.category || '').localeCompare(b.category || '');
    }

    if (sortBy === 'status') {
      return (a.status || '').localeCompare(b.status || '');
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
      if (attendeeSortBy === 'hours') return (b.hours ?? 0) - (a.hours ?? 0);
      return 0;
    });

  // Update programme status through the service
  const handleStatusChange = async (programmeId, newStatus) => {
    try {
      const updated = await updateNgoProgramme(programmeId, {
        status: newStatus
      });
      setCards(previous => previous.map(card =>
        card.id === programmeId ? { ...card, ...updated } : card
      ));
      setEditingStatusId(null);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to update programme status.');
    }
  };

  const handleProgrammeUpdated = (updatedProgramme) => {
    setCards(previous => previous.map(card =>
      card.id === updatedProgramme.id ? { ...card, ...updatedProgramme } : card
    ));
    setEditingProgramme(null);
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
    setSelectedAttendees(previous => previous.includes(id) ? previous : [...previous, id]);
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
            pendingAttendance[person.id] || person.attendance || 'Not recorded'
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
                  <option value="category">Sort by category</option>
                  <option value="status">Sort by status</option>
                </select>

                <button
                  className="create-btn"
                  type="button"
                  onClick={() => setShowCreatePost(true)}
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

                          {card.imageUrl && (
                            <img
                              src={card.imageUrl}
                              alt={card.title}
                            />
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
                          {card.source !== 'events' && (
                            <>
                              <button
                                className="edit-btn"
                                type="button"
                                onClick={() =>
                                  setEditingStatusId(
                                    editingStatusId === card.id ? null : card.id
                                  )
                                }
                              >
                                Status
                              </button>

                              {editingStatusId === card.id && (
                                <div className="status-dropdown">
                                  {["Ongoing", "Pending", "Done"].map((status) => (
                                    <button
                                      key={status}
                                      type="button"
                                      className={`status-option ${status.toLowerCase()}`}
                                      onClick={() => handleStatusChange(card.id, status)}
                                    >
                                      {status}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </>
                          )}

                          <button
                            className="edit-btn"
                            type="button"
                            onClick={() => setEditingProgramme(card)}
                            disabled={card.source === 'events' && card.status !== 'Draft'}
                            title={card.source === 'events' && card.status !== 'Draft'
                              ? 'Unpublish this event before editing.'
                              : undefined}
                          >
                            Edit
                          </button>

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
                  <div className="attendance-tools-left">
                    <div className="search-bar small-search">
                      <input type="text" placeholder="Search..." value={attendeeSearch}
                        onChange={e => setAttendeeSearch(e.target.value)} />
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
                    </div>
                    <select className="sort-btn" value={attendeeSortBy} onChange={e => setAttendeeSortBy(e.target.value)}>
                      <option value="name">Sort by name</option>
                      <option value="hours">Sort by hours</option>
                    </select>
                  </div>
                  <div className="attendance-tools-right">
                    <button type="button" className="attendance-edit-btn" disabled={!USE_MOCK_DATA || !attendees.length} onClick={() => setEditingAttendance(v => !v)}>{editingAttendance ? 'Done' : 'Edit'}</button>
                    <button className="confirm-attendance-btn" type="button" onClick={handleConfirmAttendance} disabled={!USE_MOCK_DATA || !selectedAttendees.length}>Confirm Attendance</button>
                  </div>
                </div>

                <div className="table-container">

                  <table>

                    <thead>
                      <tr>
                        <th colSpan="2">NAME</th>
                        <th>CONTACT</th>
                        <th>HOURS</th>
                        <th>ATTENDANCE</th>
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
                                      (person.name || '?').charAt(0).toUpperCase()
                                    )}
                                  </div>

                                  <span>{person.name}</span>

                                </div>
                              </td>

                              <td>
                                {person.contact || person.email || '—'}
                              </td>

                              <td>
                                {editingAttendance ? (
                                  <input className="attendance-hours-input" type="number" min="0" step="0.5" aria-label={`Hours for ${person.name}`} value={person.hours ?? ''} onChange={e => { const value = e.target.value; if (value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0)) return; setAttendees(previous => previous.map(item => item.id === person.id ? { ...item, hours: value === '' ? null : Number(value) } : item)); }} />
                                ) : (person.hours ?? '—')}
                              </td>

                              <td>
                                <div className="attendance-cell">

                                  <button
                                    className={`attend-btn present ${currentAttendance === 'Present' ? 'active' : ''}`}
                                    aria-pressed={currentAttendance === 'Present'}
                                    type="button"
                                    title="Present"
                                    onClick={() =>
                                      handleAttendanceChange(person.id, 'Present')
                                    }
                                  >
                                    ✓
                                  </button>

                                  <button
                                    className={`attend-btn absent ${currentAttendance === 'Absent' ? 'active' : ''}`}
                                    aria-pressed={currentAttendance === 'Absent'}
                                    type="button"
                                    title="Absent"
                                    onClick={() =>
                                      handleAttendanceChange(person.id, 'Absent')
                                    }
                                  >
                                    ✕
                                  </button>

                                </div>
                              </td>

                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan="5">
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

        {showCreatePost && (
          <NgoCreatePost
            onClose={() => setShowCreatePost(false)}
            onCreated={(programme) => {
              setCards(previous => [...previous, programme]);
              setSearchTerm('');
            }}
          />
        )}

        {editingProgramme && (
          <NgoCreatePost
            key={editingProgramme.id}
            initialProgramme={editingProgramme}
            onClose={() => setEditingProgramme(null)}
            onUpdated={handleProgrammeUpdated}
          />
        )}
      </main>
    </div>
  );
}
