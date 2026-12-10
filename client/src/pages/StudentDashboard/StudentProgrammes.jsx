
import React, { useState, useEffect, useRef } from 'react';

import { getStudentProfile } from '../../services/studentService';

import {
  getStudentProgrammes,
  joinStudentProgramme
} from '../../services/studentProgrammeService';

import StudentSidebar from '../../components/student/StudentSidebar';
import StudentNavbar from '../../components/student/StudentNavbar';
import StudentEventCard from '../../components/student/StudentEventCard';
import StudentEventDetails from '../../components/student/StudentEventDetails';

import './StudentProgrammes.css';

export default function StudentProgrammes() {
  const [activePage, setActivePage] = useState('Programmes');

  const [activeCategory, setActiveCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');

  const [selectedEvent, setSelectedEvent] = useState(null);

  const [events, setEvents] = useState([]);
  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ================= JOINING STATE =================

  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [joinSuccess, setJoinSuccess] = useState('');
  const [joinedEventIds, setJoinedEventIds] = useState([]);

  const joiningRef = useRef(false);

  // ================= FETCH DATA =================

  useEffect(() => {
    let mounted = true;

    const fetchProfile = async () => {
      try {
        const data = await getStudentProfile();

        if (mounted) {
          setProfile(data);
        }
      } catch (error) {
        console.error(
          'Failed to load student profile:',
          error
        );
      }
    };

    const fetchProgrammes = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await getStudentProgrammes();
        console.log('Programme API Data:', data);

        if (mounted) {
          setEvents(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error(
          'Failed to load student programmes:',
          error
        );

        if (mounted) {
          setEvents([]);
          setError('Unable to load events.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();
    fetchProgrammes();

    return () => {
      mounted = false;
    };
  }, []);

  // ================= OPEN EVENT DETAILS =================

  const handleViewEvent = (event) => {
    setJoinError('');
    setJoinSuccess('');
    setSelectedEvent(event);
  };

  // ================= CLOSE EVENT DETAILS =================

  const handleCloseEvent = () => {
    if (joiningRef.current) return;

    setSelectedEvent(null);
    setJoinError('');
    setJoinSuccess('');
  };

  // ================= JOIN EVENT =================

  const handleJoinEvent = async (event) => {
    if (!event || joiningRef.current) return;

    if (event.id == null) {
      setJoinError('Invalid event ID.');
      return;
    }

    if (joinedEventIds.includes(event.id)) {
      setJoinError('You have already joined this event.');
      return;
    }

    const isFull =
      event.joinedCount != null &&
      event.slots != null &&
      Number(event.joinedCount) >= Number(event.slots);

    if (isFull) {
      setJoinError('This event is already full.');
      return;
    }

    joiningRef.current = true;
    setIsJoining(true);
    setJoinError('');
    setJoinSuccess('');

    try {
      await joinStudentProgramme(event.id);

      setJoinedEventIds((previous) =>
        previous.includes(event.id)
          ? previous
          : [...previous, event.id]
      );

      setJoinSuccess('Successfully joined the event!');

      // Refresh event data after successful joining
      try {
        const updatedEvents = await getStudentProgrammes();

        if (Array.isArray(updatedEvents)) {
          setEvents(updatedEvents);

          const updatedEvent = updatedEvents.find(
            (item) => item.id === event.id
          );

          if (updatedEvent) {
            setSelectedEvent(updatedEvent);
          }
        }
      } catch (refreshError) {
        console.error(
          'Joined successfully, but failed to refresh events:',
          refreshError
        );

        setJoinSuccess(
          'Successfully joined! Refresh the page to update event details.'
        );
      }

    } catch (error) {
      console.error('Failed to join event:', error);

      setJoinError(
        error.message || 'Unable to join this event.'
      );

    } finally {
      joiningRef.current = false;
      setIsJoining(false);
    }
  };

  // ================= FILTER AND SORT =================

  const filteredEvents = events
    .filter((event) => {
      const matchesCategory =
        activeCategory === 'All' ||
        event.category === activeCategory;

      const matchesSearch =
        `${event.name || ''} ${event.ngoName || ''}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'name') {
        return (a.name || '').localeCompare(b.name || '');
      }

      if (sortBy === 'hours') {
        return (b.hours ?? 0) - (a.hours ?? 0);
      }

      return 0;
    });

  const categories = ['All', 'Volunteer', 'Learning'];

  // ================= PAGE UI =================

  return (
    <div className="student-programmes-page">

      <StudentSidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="student-programmes-main">

        <StudentNavbar
          username={profile?.username}
          title="Browse Events"
        />

        <div className="student-programmes-content">

          <div className="student-programmes-header">
            <h1>Browse Events</h1>
          </div>

          <section className="student-programmes-toolbar">

            <div className="student-programmes-categories">

              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={
                    activeCategory === category
                      ? 'category-btn active'
                      : 'category-btn'
                  }
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}

            </div>

            <div className="student-programmes-controls">

              <input
                type="text"
                placeholder="Search..."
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

            </div>

          </section>

          <section className="student-events-grid">

            {loading ? (

              <p className="student-events-placeholder">
                Loading events...
              </p>

            ) : error ? (

              <p className="student-events-placeholder">
                {error}
              </p>

            ) : filteredEvents.length > 0 ? (

              filteredEvents.map((event) => (
                <StudentEventCard
                  key={event.id}
                  event={event}
                  onView={handleViewEvent}
                />
              ))

            ) : (

              <p className="student-events-placeholder">
                {events.length === 0
                  ? 'No events available yet.'
                  : 'No matching events found.'}
              </p>

            )}

          </section>

        </div>

        <StudentEventDetails
          event={selectedEvent}
          onClose={handleCloseEvent}
          onJoin={handleJoinEvent}
          isJoining={isJoining}
          isJoined={
            joinedEventIds.includes(selectedEvent?.id)
          }
          joinError={joinError}
          joinSuccess={joinSuccess}
        />

      </main>

    </div>
  );
}
