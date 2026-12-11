import React from 'react';
import './NgoNavbar.css';

export default function NgoNavbar({
  username,
  profilePic,
  title
}) {
  const displayName = username || 'NGO Admin';
  const initial = displayName.charAt(0).toUpperCase();
  const welcomeText = title || `Welcome back, ${displayName}!`;

  return (
    <header className="ngo-navbar">

      {/* Welcome */}
      <div className="ngo-navbar-welcome">
        <h1 title={welcomeText}>
          {welcomeText}
        </h1>
      </div>

      {/* Right Side */}
      <div className="ngo-navbar-actions">

        {/* Profile */}
        <div className="ngo-profile">

          <div className="ngo-profile-avatar">
            {profilePic ? (
              <img
                src={profilePic}
                alt="Profile"
                className="ngo-profile-image"
              />
            ) : (
              initial
            )}
          </div>

          <span
            className="ngo-profile-name"
            title={displayName}
          >
            {displayName}
          </span>

          <span className="ngo-profile-arrow"></span>
        </div>

        {/* Notification */}
        <button
          className="ngo-notification-btn"
          type="button"
          aria-label="Notifications"
        >
          <svg
            width="27"
            height="27"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4" />
          </svg>

          <span className="ngo-notification-dot"></span>
        </button>

      </div>
    </header>
  );
}