
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import StudentSidebar from '../../components/student/StudentSidebar';
import StudentNavbar from '../../components/student/StudentNavbar';

import { getStudentProfile } from '../../services/studentService';
import { getStudentVerifiedHours } from '../../services/studentHoursService';

import './StudentVerifiedHours.css';

export default function StudentVerifiedHours() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [records, setRecords] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const categories = ['All', 'Volunteer', 'Learning'];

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

    const fetchHours = async () => {
      try {
        const data = await getStudentVerifiedHours();

        if (mounted) {
          setRecords(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Failed to load verified hours:', error);

        if (mounted) {
          setError('Unable to load verified hours.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();
    fetchHours();

    return () => {
      mounted = false;
    };
  }, []);

  // ================= VERIFIED RECORDS =================

  const verifiedRecords = records.filter(
    (record) => record.status === 'Verified'
  );

  // ================= CALCULATE HOURS =================

  const volunteerHours = verifiedRecords
    .filter((record) => record.category === 'Volunteer')
    .reduce(
      (total, record) => total + (Number(record.hours) || 0),
      0
    );

  const learningHours = verifiedRecords
    .filter((record) => record.category === 'Learning')
    .reduce(
      (total, record) => total + (Number(record.hours) || 0),
      0
    );

  const totalHours = volunteerHours + learningHours;

  // ================= CATEGORY FILTER =================

  const filteredRecords = verifiedRecords.filter(
    (record) =>
      activeCategory === 'All' ||
      record.category === activeCategory
  );

  const summaryCards = [
    {
      title: 'Total Hours',
      hours: totalHours,
    },
    {
      title: 'Volunteer Hours',
      hours: volunteerHours,
    },
    {
      title: 'Learning Hours',
      hours: learningHours,
    },
  ];

  // ================= PAGE UI =================

  return (
    <div className="student-hours-page">

      <StudentSidebar activePage="Home" />

      <main className="student-hours-main">

        <StudentNavbar
        username={profile?.username}
        title="Total Verified Hours"
        />

        <div className="student-hours-content">

          {/* Page Header */}
          <div className="student-hours-header">
            <h1>Total Verified Hours</h1>
          </div>

          {/* Back To Dashboard */}
          <button
            type="button"
            className="student-hours-back"
            onClick={() => navigate('/student-dashboard')}
          >
            <span>←</span>
            Back To Dashboard
          </button>

          {/* Summary Cards */}
          <section className="student-hours-summary">

            {summaryCards.map((card) => (

              <article
                className="student-hours-summary-card"
                key={card.title}
              >

                <h2>{card.title}</h2>

                <strong>
                  {loading || error || verifiedRecords.length === 0
                    ? '—'
                    : `${card.hours} hrs`}
                </strong>

              </article>

            ))}

          </section>

          {/* Verified Hours Records */}
          <section className="student-hours-records">

            {/* Toolbar */}
            <div className="student-hours-toolbar">

              <div className="student-hours-categories">

                {categories.map((category) => (

                  <button
                    key={category}
                    type="button"
                    className={
                      activeCategory === category
                        ? 'student-hours-category-btn active'
                        : 'student-hours-category-btn'
                    }
                    onClick={() => setActiveCategory(category)}
                  >
                    {category}
                  </button>

                ))}

              </div>

              <button
                type="button"
                className="student-hours-download"
                disabled
              >
                Download PDF
              </button>

            </div>

            {/* Records Table */}
            <div className="student-hours-table-wrapper">

              <table className="student-hours-table">

                <thead>
                  <tr>
                    <th>Event Name</th>
                    <th>Category</th>
                    <th>Organizer</th>
                    <th>Date</th>
                    <th>Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (

                    <tr>
                      <td colSpan={6}>
                        Loading verified hours...
                      </td>
                    </tr>

                  ) : error ? (

                    <tr>
                      <td colSpan={6}>{error}</td>
                    </tr>

                  ) : filteredRecords.length > 0 ? (

                    filteredRecords.map((record) => (

                      <tr key={record.id}>

                        <td>{record.name}</td>

                        <td>
                          <span
                            className={
                              `student-hours-category-tag ${
                                record.category.toLowerCase()
                              }`
                            }
                          >
                            {record.category}
                          </span>
                        </td>

                        <td>{record.organizer}</td>

                        <td>{record.date}</td>

                        <td>+{record.hours} hours</td>

                        <td>
                          <span className="student-hours-status">
                            {record.status}
                          </span>
                        </td>

                      </tr>

                    ))

                  ) : (

                    <tr>
                      <td
                        colSpan={6}
                        className="student-hours-empty"
                      >
                        No verified records available.
                      </td>
                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </section>

        </div>

      </main>

    </div>
  );
}
