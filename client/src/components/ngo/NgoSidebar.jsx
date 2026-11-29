
import React from 'react';
import { useNavigate } from 'react-router-dom';

import './NgoSidebar.css';

import logoImage from '../../assets/logo.jpeg';

import homeIcon from '../../assets/sidebar-icons/homeIcon.png';
import programIcon from '../../assets/sidebar-icons/programIcon.png';
import friendsIcon from '../../assets/sidebar-icons/friendsIcon.png';
import settingIcon from '../../assets/sidebar-icons/settingIcon.png';
import logoutIcon from '../../assets/sidebar-icons/logoutIcon.png';

export default function NgoSidebar({
  activePage = 'dashboard'
}) {

  const navigate = useNavigate();

  const menuItems = [
    {
      name: 'Home',
      value: 'dashboard',
      icon: homeIcon,
      path: '/org-dashboard'
    },
    {
      name: 'Programmes',
      value: 'programmes',
      icon: programIcon,
      path: '/ngo-programmes'
    },
    {
      name: 'Attendees',
      value: 'attendees',
      icon: friendsIcon,
      path: '/ngo-attendees'
    },
    {
      name: 'Settings',
      value: 'settings',
      icon: settingIcon,
      path: '/ngo-settings'
    }
  ];

  const handleMenuClick = (path) => {
    navigate(path);
  };

  const handleLogout = () => {

    localStorage.removeItem('userRole');
    localStorage.removeItem('authToken');

    navigate('/login', { replace: true });

  };

  return (
    <aside className="ngo-sidebar">

      {/* Logo */}
      <div className="ngo-sidebar-logo">

        <img
          src={logoImage}
          alt="Skill4All Logo"
          className="ngo-logo-image"
        />

        <span>Skill4All</span>

      </div>

      {/* Navigation Menu */}
      <nav className="ngo-sidebar-menu">

        {menuItems.map((item) => (

          <button
            key={item.value}
            type="button"
            className={`ngo-menu-btn ${
              activePage === item.value ? 'active' : ''
            }`}
            onClick={() => handleMenuClick(item.path)}
            title={item.name}
            aria-label={item.name}
            aria-current={
              activePage === item.value
                ? 'page'
                : undefined
            }
          >

            <img
              src={item.icon}
              alt=""
              className="ngo-menu-icon"
            />

            <span>{item.name}</span>

          </button>

        ))}

      </nav>

      {/* Logout */}
      <div className="ngo-sidebar-bottom">

        <button
          type="button"
          className="ngo-menu-btn ngo-logout-btn"
          onClick={handleLogout}
          title="Logout"
          aria-label="Logout"
        >

          <img
            src={logoutIcon}
            alt=""
            className="ngo-menu-icon"
          />

          <span>Logout</span>

        </button>

      </div>

    </aside>
  );
}
