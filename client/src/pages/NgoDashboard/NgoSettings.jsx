
import React, { useEffect, useState } from 'react';

import NgoSidebar from '../../components/ngo/NgoSidebar';
import NgoNavbar from '../../components/ngo/NgoNavbar';

import { getNgoProfile } from '../../services/ngoService';

import './NgoSettings.css';

export default function NgoSettings() {

  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  // Load NGO profile
  useEffect(() => {

    let isMounted = true;

    const loadProfile = async () => {

      try {

        setLoading(true);
        setError('');

        const profileData = await getNgoProfile();

        if (!isMounted) return;

        if (!profileData) {
          throw new Error('Profile not found.');
        }

        setProfile(profileData);

      } catch (err) {

        if (isMounted) {
          setError('Failed to load organization profile.');
          console.error(err);
        }

      } finally {

        if (isMounted) {
          setLoading(false);
        }

      }

    };

    loadProfile();

    return () => {
      isMounted = false;
    };

  }, []);

  return (
    <div className="ngo-settings-page">

      {/* Sidebar */}
      <NgoSidebar activePage="settings" />

      <div className="ngo-settings-main">

        {/* Navbar */}
        <NgoNavbar
          title="Profile Setting"
          username={profile?.name}
          profilePic={profile?.profilePic}
        />

        <main className="ngo-settings-content">

          {loading && (
            <p className="ngo-settings-message">
              Loading profile...
            </p>
          )}

          {error && (
            <p className="ngo-settings-error">
              {error}
            </p>
          )}

          {!loading && !error && profile && (

            <section className="ngo-settings-card">

              {/* Left Section */}
              <div className="ngo-settings-photo-section">

                <div className="ngo-settings-logo">

                  {profile.organizationLogo ? (

                    <img
                      src={profile.organizationLogo}
                      alt={profile.organizationName}
                    />

                  ) : (

                    <div className="ngo-settings-logo-placeholder">

                      <svg
                        width="80"
                        height="80"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 21h18" />
                        <path d="M5 21V8l7-5 7 5v13" />
                        <path d="M9 21v-5h6v5" />
                        <path d="M9 10h.01" />
                        <path d="M15 10h.01" />
                      </svg>

                      <span>
                        Organization Logo
                      </span>

                    </div>

                  )}

                </div>

                <div className="ngo-settings-photo-actions">

                  <button
                    type="button"
                    className="ngo-settings-change-photo"
                    disabled
                  >
                    Change Photo
                  </button>

                  <button
                    type="button"
                    className="ngo-settings-remove-photo"
                    disabled
                  >
                    Remove
                  </button>

                </div>

              </div>

              {/* Vertical Divider */}
              <div className="ngo-settings-divider" />

              {/* Right Section */}
              <div className="ngo-settings-form-section">

                <div className="ngo-settings-form">

                  {/* Organization Name */}
                  <div className="ngo-settings-field">

                    <label htmlFor="organizationName">
                      Organization Name
                    </label>

                    <input
                      id="organizationName"
                      type="text"
                      value={profile.organizationName || ''}
                      readOnly
                    />

                  </div>

                  {/* Siswa Mail */}
                  <div className="ngo-settings-field">

                    <label htmlFor="organizationEmail">
                      Siswa Mail
                    </label>

                    <input
                      id="organizationEmail"
                      type="email"
                      value={profile.email || ''}
                      readOnly
                    />

                  </div>

                  {/* Matric Number and Phone */}
                  <div className="ngo-settings-form-row">

                    <div className="ngo-settings-field">

                      <label htmlFor="matricNo">
                        Matric No.
                      </label>

                      <input
                        id="matricNo"
                        type="text"
                        value={profile.matricNo || ''}
                        readOnly
                      />

                    </div>

                    <div className="ngo-settings-field">

                      <label htmlFor="organizationPhone">
                        Phone No.
                      </label>

                      <input
                        id="organizationPhone"
                        type="tel"
                        value={profile.phone || ''}
                        readOnly
                      />

                    </div>

                  </div>

                  {/* Organization Bio */}
                  <div className="ngo-settings-field">

                    <label htmlFor="organizationBio">
                      Organization Bio
                    </label>

                    <textarea
                      id="organizationBio"
                      value={profile.bio || ''}
                      rows={1}
                      readOnly
                    />

                  </div>

                  {/* Edit Button */}
                  <div className="ngo-settings-form-actions">

                    <button
                      type="button"
                      className="ngo-settings-edit-btn"
                      disabled
                    >
                      Edit
                    </button>

                  </div>

                </div>

              </div>

            </section>

          )}

        </main>

      </div>

    </div>
  );
}
