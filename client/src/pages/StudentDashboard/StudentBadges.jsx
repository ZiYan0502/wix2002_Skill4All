
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import StudentSidebar from '../../components/student/StudentSidebar';
import StudentNavbar from '../../components/student/StudentNavbar';

import { getStudentProfile } from '../../services/studentService';
import { getStudentBadges } from '../../services/studentBadgeService';

import './StudentBadges.css';

export default function StudentBadges() {
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState('All');

  const [badges, setBadges] = useState([]);
  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const categories = ['All', 'First Aid', 'BIM class'];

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
        console.error('Failed to load profile:', error);
      }
    };

    const fetchBadges = async () => {
      try {
        const data = await getStudentBadges();

        if (mounted) {
          setBadges(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Failed to load badges:', error);

        if (mounted) {
          setError('Unable to load badges.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();
    fetchBadges();

    return () => {
      mounted = false;
    };
  }, []);

  // ================= CATEGORY FILTER =================

  const filteredBadges = badges.filter(
    (badge) =>
      activeCategory === 'All' ||
      badge.category === activeCategory
  );

  // ================= PAGE UI =================

  return (
    <div className="student-badges-page">

      <StudentSidebar activePage="Home" />

      <main className="student-badges-main">

        <StudentNavbar
        username={profile?.username}
        title="My Badges"
        />

        <div className="student-badges-content">

          {/* Page Header */}
          <div className="student-badges-header">
            <h1>My Badges</h1>
          </div>

          {/* Toolbar */}
          <section className="student-badges-toolbar">

            <button
              type="button"
              className="student-badges-back"
              onClick={() => navigate('/student-dashboard')}
            >
              <span>←</span>
              Back To Dashboard
            </button>

            <div className="student-badges-categories">

              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={
                    activeCategory === category
                      ? 'student-badge-category-btn active'
                      : 'student-badge-category-btn'
                  }
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}

            </div>

          </section>

          {/* Badges Grid */}
          <section className="student-badges-grid">

            {loading ? (

              <p className="student-badges-placeholder">
                Loading badges...
              </p>

            ) : error ? (

              <p className="student-badges-placeholder">
                {error}
              </p>

            ) : filteredBadges.length > 0 ? (

              filteredBadges.map((badge) => (

                <article
                  key={badge.id}
                  className="student-badge-card"
                >

                 {/* Badge Image */}
                 <div className="student-badge-image">
                    {badge.imageUrl && (
                        <img
                        src={badge.imageUrl}
                        alt={badge.name}
                        />
                        )}
                        </div>

                  {/* Badge Information */}
                  <div className="student-badge-info">

                    <h2>{badge.name}</h2>

                    <p>
                      Unlocked {badge.unlockedDate}
                    </p>

                  </div>

                  {/* Share / Download */}
                  <div className="student-badge-actions">

                    <button
                      type="button"
                      disabled
                    >
                      Share / Download
                    </button>

                  </div>

                </article>

              ))

            ) : (

              <p className="student-badges-placeholder">
                No badges available yet.
              </p>

            )}

          </section>

        </div>

      </main>

    </div>
  );
}
