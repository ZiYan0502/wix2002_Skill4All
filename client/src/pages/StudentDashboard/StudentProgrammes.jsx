
import React, { useState, useEffect } from 'react';

import { getStudentProfile } from '../../services/studentService';
import { getStudentProgrammes } from '../../services/studentProgrammeService';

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

  // ================= FILTER AND SORT =================

  const filteredEvents = events
    .filter((event) => {
      const matchesCategory =
        activeCategory === 'All' ||
        event.category === activeCategory;

      const matchesSearch =
        `${event.name} ${event.ngoName}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }

      if (sortBy === 'hours') {
        return b.hours - a.hours;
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

          {/* Page Header */}
          <div className="student-programmes-header">
            <h1>Browse Events</h1>
          </div>

          {/* Filter and Search */}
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

          {/* Event Cards */}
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
                  onView={setSelectedEvent}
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

      {/* Event Details Modal */}
      <StudentEventDetails
      event={selectedEvent}
      onClose={() => setSelectedEvent(null)}
      />
      </main>

    </div>
  );
}
