
import React, { useState } from 'react';
import StudentSidebar from '../../components/student/StudentSidebar';
import StudentNavbar from '../../components/student/StudentNavbar';
import StudentEventCard from '../../components/student/StudentEventCard';
import './StudentProgrammes.css';


export default function StudentProgrammes() {
  const [activePage, setActivePage] = useState('Programmes');

  const [activeCategory, setActiveCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');

  const [selectedEvent, setSelectedEvent] = useState(null);

  const [events, setEvents] = useState([]);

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

  return (
    <div className="student-programmes-page">
      <StudentSidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="student-programmes-main">
        <StudentNavbar username="Jia Yen" />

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
            {filteredEvents.length > 0 ? (
              filteredEvents.map((event) => (
              <StudentEventCard
              key={event.id}
              event={event}
              onView={setSelectedEvent}
              />
            ))
          ) : (
          <p className="student-events-placeholder">
            No events available yet.
            </p>
          )}
          </section>

        </div>

        {/* Event Details Modal */}
        {selectedEvent && (
          <div className="event-details-overlay">
            <div className="event-details-modal">

              <button
                type="button"
                className="event-details-close"
                onClick={() => setSelectedEvent(null)}
              >
                ×
              </button>

              <h1>Event Details</h1>

              <div className="event-details-content">
                {selectedEvent.imageUrl && (
                  <img
                  src={selectedEvent.imageUrl}
                  alt={selectedEvent.name}
                  className="event-details-image"
                  />
                  )}
                  
                  <h2>{selectedEvent.name}</h2>
                  
                  <p>{selectedEvent.ngoName}</p>
                  
                  <p>
                    Category: {selectedEvent.category}
                  </p>
                  
                  <p>
                    Volunteer Hours: {selectedEvent.hours} Hours
                  </p>

                  <p>
                    Date: {selectedEvent.date || 'Not available'}
                  </p>
                  
                  <p>
                    Time: {selectedEvent.time || 'Not available'}
                  </p>
                  
                  <p>
                    Location: {selectedEvent.location || 'Not available'}
                  </p>
                  
                  <p>
                    Slots: {selectedEvent.slots ?? 'Not available'}
                  </p>
                  
                  <p>
                    Description: {selectedEvent.description || 'Not available'}
                  </p>
                </div>

              <div className="event-details-actions">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                >
                  Cancel
                </button>

                <button type="button" disabled>
                  Confirm & Join
                </button>
              </div>

            </div>
          </div>
        )}

      </main>
    </div>
  );
}
