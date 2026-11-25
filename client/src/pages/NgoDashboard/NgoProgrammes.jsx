import React, { useEffect, useState } from 'react';
import NgoSidebar from '../../components/ngo/NgoSidebar';
import NgoNavbar from '../../components/ngo/NgoNavbar';

import {
  getNgoManageProgrammes,
  getNgoProfile
} from '../../services/ngoService';

import './NgoProgrammes.css';

function EventCard({ programme, isPast = false }) {
  const isDraft = programme.status === 'Draft';

  return (
    <article
      className={`ngo-event-card ${isPast ? 'past-event' : ''}`}
    >
      {/* Cover Image */}
      <div className="ngo-event-image">
        {programme.imageUrl ? (
          <img
            src={programme.imageUrl}
            alt={programme.title}
          />
        ) : (
          <span className="ngo-event-no-image">
            No Image
          </span>
        )}

        {/* Status Badge */}
        <span
          className={`ngo-event-status ${
            (programme.status || '').toLowerCase()
          }`}
        >
          {programme.status}
        </span>
      </div>

      {/* Event Information */}
      <div className="ngo-event-info">

        <h3>{programme.title}</h3>

        <div className="ngo-event-details">

          <div className="ngo-event-detail">
            <span>▦</span>
            <span>Date: {programme.date || '—'}</span>
          </div>

          <div className="ngo-event-detail">
            <span>◷</span>
            <span>Time: {programme.time || '—'}</span>
          </div>

          <div className="ngo-event-detail">
            <span>♧</span>
            <span>
              Location: {programme.location || '—'}
            </span>
          </div>

          <div className="ngo-event-detail">
            <span>♟</span>
            <span>
              Slots: {programme.joinedCount ?? '—'}/
              {programme.slots ?? '—'} Joined
            </span>
          </div>

        </div>

        {/* Action Buttons */}
        <div className="ngo-event-actions">

          <button
            type="button"
            className="ngo-event-edit-btn"
            disabled
          >
            Edit
          </button>

          {!isPast && (
            <button
              type="button"
              className={
                isDraft
                  ? 'ngo-event-publish-btn'
                  : 'ngo-event-unpublish-btn'
              }
              disabled
            >
              {isDraft ? 'Publish' : 'Unpublish'}
            </button>
          )}

        </div>
      </div>
    </article>
  );
}

export default function NgoProgrammes() {

  const [category, setCategory] = useState('Volunteer');

  const [programmes, setProgrammes] = useState([]);

  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  // Load programmes and NGO profile
  useEffect(() => {

    let isMounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError('');
        
        const [programmeData, profileData] =
        await Promise.all([
            getNgoManageProgrammes(),
            getNgoProfile()
        ]);

        if (!isMounted) return;

        setProgrammes(
          Array.isArray(programmeData)
            ? programmeData
            : []
        );

        setProfile(profileData);

      } catch (err) {

        if (isMounted) {
          setError('Failed to load programmes.');
          console.error(err);
        }

      } finally {

        if (isMounted) {
          setLoading(false);
        }

      }
    };

    loadData();

    return () => {
      isMounted = false;
    };

  }, []);

  // Filter Volunteer / Learning
  const filteredProgrammes = programmes.filter(
    (programme) => programme.category === category
  );

  // Active Events
  const activeEvents = filteredProgrammes.filter(
    (programme) =>
      ['Pending', 'Ongoing', 'Draft'].includes(
        programme.status
      )
  );

  // Past Events
  const pastEvents = filteredProgrammes.filter(
    (programme) => programme.status === 'Done'
  );

  return (
    <div className="ngo-programmes-page">

      <NgoSidebar activePage="programmes" />

      <div className="ngo-programmes-main">

        <NgoNavbar
          title="Manage Events"
          username={profile?.name}
          profilePic={profile?.profilePic}
        />

        <main className="ngo-programmes-content">

          {/* Top Actions */}
          <div className="ngo-programmes-toolbar">

            {/* Category Toggle */}
            <div className="ngo-category-toggle">

              <button
                type="button"
                className={
                  category === 'Volunteer' ? 'active' : ''
                }
                onClick={() => setCategory('Volunteer')}
              >
                Volunteer
              </button>

              <button
                type="button"
                className={
                  category === 'Learning' ? 'active' : ''
                }
                onClick={() => setCategory('Learning')}
              >
                Learning
              </button>

            </div>

            {/* Create Post */}
            <button
              type="button"
              className="ngo-programmes-create-btn"
              disabled
            >
              Create Post ＋
            </button>

          </div>

          {loading && (
            <p className="ngo-programmes-message">
              Loading programmes...
            </p>
          )}

          {error && (
            <p className="ngo-programmes-error">
              {error}
            </p>
          )}

          {!loading && !error && (
            <>

              {/* Active Events */}
              <section className="ngo-events-section">

                <h2>Active Events</h2>

                {activeEvents.length > 0 ? (

                  <div className="ngo-events-grid">

                    {activeEvents.map((programme) => (
                      <EventCard
                        key={programme.id}
                        programme={programme}
                      />
                    ))}

                  </div>

                ) : (

                  <p className="ngo-programmes-message">
                    No active events available.
                  </p>

                )}

              </section>

              {/* Past Events */}
              <section className="ngo-events-section">

                <h2>Past Events</h2>

                {pastEvents.length > 0 ? (

                  <div className="ngo-events-grid">

                    {pastEvents.map((programme) => (
                      <EventCard
                        key={programme.id}
                        programme={programme}
                        isPast
                      />
                    ))}

                  </div>

                ) : (

                  <p className="ngo-programmes-message">
                    No past events available.
                  </p>

                )}

              </section>

            </>
          )}

        </main>

      </div>
    </div>
  );
}