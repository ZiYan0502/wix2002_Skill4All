import React, { useEffect, useState } from "react";

import NgoSidebar from "../../components/ngo/NgoSidebar";
import NgoNavbar from "../../components/ngo/NgoNavbar";
import NgoInviteEvent from "../../components/ngo/NgoInviteEvent";

import { USE_MOCK_DATA } from "../../services/config";

import {
  getNgoVolunteers,
  getNgoProfile
} from "../../services/ngoService";

import "./NgoAttendees.css";

export default function NgoAttendees() {

  const [volunteers, setVolunteers] = useState([]);
  const [profile, setProfile] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name-asc");

  const [selectedVolunteers, setSelectedVolunteers] =
    useState([]);

  const [invitingVolunteers, setInvitingVolunteers] =
    useState([]);

  const [showInviteModal, setShowInviteModal] =
    useState(false);

  const [successMessage, setSuccessMessage] =
    useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =====================================
  // LOAD DATA
  // =====================================

  useEffect(() => {

    let isMounted = true;

    const loadData = async () => {

      try {

        setLoading(true);
        setError("");

        const [volunteerData, profileData] =
          await Promise.all([
            getNgoVolunteers(),
            getNgoProfile()
          ]);

        if (!isMounted) return;

        setVolunteers(
          Array.isArray(volunteerData)
            ? volunteerData
            : []
        );

        setProfile(profileData);

      } catch (err) {

        if (isMounted) {
          setError("Failed to load volunteers.");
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

  // =====================================
  // SEARCH
  // =====================================

  const filteredVolunteers = volunteers.filter(
    volunteer => {

      const keyword = searchTerm.trim().toLowerCase();

      return (
        (volunteer.name || "")
          .toLowerCase()
          .includes(keyword) ||

        (volunteer.contact || "")
          .toLowerCase()
          .includes(keyword)
      );
    }
  );

  // =====================================
  // SORT
  // =====================================

  const sortedVolunteers = [...filteredVolunteers].sort(
    (a, b) => {

      switch (sortBy) {

        case "name-asc":
          return (a.name || "").localeCompare(b.name || "");

        case "name-desc":
          return (b.name || "").localeCompare(a.name || "");

        case "hours-desc":
          return (b.hours ?? 0) - (a.hours ?? 0);

        case "hours-asc":
          return (a.hours ?? 0) - (b.hours ?? 0);

        default:
          return 0;
      }
    }
  );

  // =====================================
  // SELECT VOLUNTEERS
  // =====================================

  const handleSelectVolunteer = (volunteerId) => {

    setSelectedVolunteers(previous =>
      previous.includes(volunteerId)
        ? previous.filter(id => id !== volunteerId)
        : [...previous, volunteerId]
    );

  };

  // =====================================
  // INDIVIDUAL INVITATION
  // =====================================

  const handleInviteVolunteer = (volunteer) => {

    setSuccessMessage("");
    setInvitingVolunteers([volunteer]);
    setShowInviteModal(true);

  };

  // =====================================
  // MULTIPLE INVITATIONS
  // =====================================

  const handleInviteSelected = () => {

    const selected = volunteers.filter(
      volunteer =>
        selectedVolunteers.includes(volunteer.id)
    );

    if (selected.length === 0) return;

    setSuccessMessage("");
    setInvitingVolunteers(selected);
    setShowInviteModal(true);

  };

  // =====================================
  // CLOSE MODAL
  // =====================================

  const handleCloseInvite = () => {

    setShowInviteModal(false);
    setInvitingVolunteers([]);

  };

  // =====================================
  // INVITATION RESULT
  // =====================================

  const handleInvitationSent = (result) => {

    let message = "";

    if (result.sentCount > 0) {

      message =
        `${result.sentCount} mock invitation(s) created successfully.`;

    }

    if (result.skippedCount > 0) {

      message +=
        ` ${result.skippedCount} volunteer(s) already invited.`;

    }

    setSuccessMessage(message.trim());

    setSelectedVolunteers(previous =>
      previous.filter(
        id => !invitingVolunteers.some(
          volunteer => volunteer.id === id
        )
      )
    );

  };

  const actionsDisabled =
    !USE_MOCK_DATA || loading || Boolean(error);

  return (
    <div className="ngo-attendees-page">

      <NgoSidebar activePage="attendees" />

      <div className="ngo-attendees-main">

        <NgoNavbar
          title="Volunteers"
          username={profile?.name}
          profilePic={profile?.profilePic}
        />

        <main className="ngo-attendees-content">

          {/* Page Heading */}
          <div className="ngo-attendees-heading">

            <h1>All Volunteers</h1>

            <p>
              Past participants across your organization events
            </p>

          </div>

          {/* Toolbar */}
          <div className="ngo-attendees-toolbar">

            {/* Search */}
            <div className="ngo-attendees-search">

              <input
                type="text"
                placeholder="Search..."
                aria-label="Search volunteers"
                value={searchTerm}
                onChange={(e) =>
                  setSearchTerm(e.target.value)
                }
              />

              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M16 16L21 21" />
              </svg>

            </div>

            {/* Toolbar Right */}
            <div className="ngo-attendees-toolbar-right">

              {/* Sort */}
              <div className="ngo-attendees-sort">

                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7 20V4" />
                  <path d="M3 8L7 4L11 8" />
                  <path d="M17 4V20" />
                  <path d="M13 16L17 20L21 16" />
                </svg>

                <select
                  aria-label="Sort volunteers"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value)
                  }
                >

                  <option value="name-asc">
                    Sort by name
                  </option>

                  <option value="name-desc">
                    Name (Z-A)
                  </option>

                  <option value="hours-desc">
                    Highest hours
                  </option>

                  <option value="hours-asc">
                    Lowest hours
                  </option>

                </select>

              </div>

              {/* Batch Invitation */}
              <button
                type="button"
                className="ngo-invite-selected-btn"
                onClick={handleInviteSelected}
                disabled={
                  actionsDisabled ||
                  selectedVolunteers.length === 0
                }
              >
                Invite Selected ({selectedVolunteers.length})
              </button>

            </div>

          </div>

          {/* Invitation Feedback */}
          {successMessage && (

            <div
              className="ngo-attendees-success"
              role="status"
            >

              <span>{successMessage}</span>

              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                aria-label="Dismiss message"
              >
                ×
              </button>

            </div>

          )}

          {/* Volunteers Table */}
          <section className="ngo-attendees-table-card">

            {loading && (
              <p className="ngo-attendees-message">
                Loading volunteers...
              </p>
            )}

            {error && (
              <p className="ngo-attendees-error">
                {error}
              </p>
            )}

            {!loading && !error && (

              <div className="ngo-attendees-table-wrapper">

                <table className="ngo-attendees-table">

                  <thead>

                    <tr>
                      <th scope="col" colSpan={2}>NAME</th>
                      <th scope="col">CONTACT</th>
                      <th scope="col">HOURS</th>
                      <th scope="col">ACTIONS</th>
                    </tr>

                  </thead>

                  <tbody>

                    {sortedVolunteers.length > 0 ? (

                      sortedVolunteers.map(volunteer => (

                        <tr key={volunteer.id}>

                          {/* Checkbox */}
                          <td className="ngo-volunteer-checkbox">

                            <input
                              type="checkbox"
                              aria-label={`Select ${volunteer.name}`}
                              checked={selectedVolunteers.includes(
                                volunteer.id
                              )}
                              onChange={() =>
                                handleSelectVolunteer(volunteer.id)
                              }
                              disabled={actionsDisabled}
                            />

                          </td>

                          {/* Volunteer Profile */}
                          <td>

                            <div className="ngo-volunteer-name">

                              <div className="ngo-volunteer-avatar">

                                {volunteer.profilePic ? (

                                  <img
                                    src={volunteer.profilePic}
                                    alt={volunteer.name}
                                  />

                                ) : (

                                  <span>
                                    {volunteer.name
                                      ?.charAt(0)
                                      .toUpperCase() || "?"}
                                  </span>

                                )}

                              </div>

                              <span>
                                {volunteer.name}
                              </span>

                            </div>

                          </td>

                          {/* Contact */}
                          <td className="ngo-volunteer-contact">
                            {volunteer.contact || "—"}
                          </td>

                          {/* Hours */}
                          <td className="ngo-volunteer-hours">
                            {volunteer.hours ?? "—"}
                          </td>

                          {/* Individual Invitation */}
                          <td className="ngo-volunteer-actions">

                            <button
                              type="button"
                              className="ngo-volunteer-invite-btn"
                              onClick={() =>
                                handleInviteVolunteer(volunteer)
                              }
                              disabled={actionsDisabled}
                            >
                              Invite to events
                            </button>

                          </td>

                        </tr>

                      ))

                    ) : (

                      <tr>

                        <td
                          colSpan={5}
                          className="ngo-attendees-empty"
                        >
                          No volunteers found.
                        </td>

                      </tr>

                    )}

                  </tbody>

                </table>

              </div>

            )}

          </section>

        </main>

      </div>

      {/* Invitation Modal */}
      {showInviteModal && (

        <NgoInviteEvent
          volunteers={invitingVolunteers}
          onClose={handleCloseInvite}
          onSent={handleInvitationSent}
        />

      )}

    </div>
  );
}