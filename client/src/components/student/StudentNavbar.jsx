
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './StudentNavbar.css';

export default function StudentNavbar({ username, title }) {
  const navigate = useNavigate();

  const displayName = username || 'Student';
  const initial = displayName.charAt(0).toUpperCase();

  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // ================= DROPDOWN MENU =================

  const menuItems = [
    {
      label: '1. Profile Setting',
      path: '/student-settings',
    },
    {
      label: '2. View My Badges',
      path: '/student-badges',
    },
    {
      label: '3. Total Verified Hours',
      path: '/student-verified-hours',
    },
  ];

  // ================= CLOSE DROPDOWN =================

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // ================= NAVIGATION =================

  const handleMenuClick = (path) => {
    setShowDropdown(false);
    navigate(path);
  };

  return (
    <header className="student-navbar">

      {/* Welcome / Page Title */}
      <div className="student-navbar-welcome">
        <h1>
          {title || `Welcome back, ${displayName}!`}
        </h1>
      </div>

      {/* Right Side */}
      <div className="student-navbar-actions">

        {/* Profile Dropdown */}
        <div
          className="student-profile-wrapper"
          ref={dropdownRef}
        >

          <button
            type="button"
            className="student-profile"
            onClick={() => setShowDropdown((previous) => !previous)}
            aria-expanded={showDropdown}
            aria-controls="student-profile-dropdown"
          >

            <div className="student-profile-avatar">
              {initial}
            </div>

            <span className="student-profile-name">
              {displayName}
            </span>

            <span
              className={`student-profile-arrow ${
                showDropdown ? 'open' : ''
              }`}
            />

          </button>

          {/* Dropdown Menu */}
          {showDropdown && (
            <div
              className="student-profile-dropdown"
              id="student-profile-dropdown"
            >

              {menuItems.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  className="student-profile-dropdown-item"
                  onClick={() => handleMenuClick(item.path)}
                >
                  {item.label}
                </button>
              ))}

            </div>
          )}

        </div>

        {/* Notification */}
        <button
          className="student-notification-btn"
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

          <span className="student-notification-dot"></span>
        </button>

      </div>

    </header>
  );
}
