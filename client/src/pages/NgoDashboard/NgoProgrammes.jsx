import { useEffect, useState } from "react";

import NgoSidebar from "../../components/ngo/NgoSidebar";
import NgoNavbar from "../../components/ngo/NgoNavbar";
import NgoCreatePost from "../../components/ngo/NgoCreatePost";

import {
  getNgoManageProgrammes,
  getNgoProfile,
  publishNgoProgramme,
  unpublishNgoProgramme
} from "../../services/ngoService";

import "./NgoProgrammes.css";

// =====================================
// EVENT CARD
// =====================================

function EventCard({
  programme,
  isPast = false,
  onEdit,
  onTogglePublish,
  disabled = false
}) {
  const isDraft = programme.status === "Draft";

  return (
    <article
      className={`ngo-event-card ${isPast ? "past-event" : ""}`}
    >

      {/* Cover Image */}
      <div className="ngo-event-image">

        {programme.imageUrl && (
          <img
            src={programme.imageUrl}
            alt={programme.title}
          />
        )}

        <span
          className={`ngo-event-status ${
            (programme.status || "").toLowerCase()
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
            <span>Date: {programme.date || "—"}</span>
          </div>

          <div className="ngo-event-detail">
            <span>◷</span>
            <span>Time: {programme.time || "—"}</span>
          </div>

          <div className="ngo-event-detail">
            <span>♧</span>
            <span>
              Location: {programme.location || "—"}
            </span>
          </div>

          <div className="ngo-event-detail">
            <span>♟</span>
            <span>
              Number of Participants: {programme.joinedCount ?? "—"}/
              {programme.slots ?? "—"} Joined
            </span>
          </div>

        </div>

        {/* Action Buttons */}
        <div className="ngo-event-actions">

          <button
            type="button"
            className="ngo-event-edit-btn"
            onClick={() => onEdit(programme)}
            disabled={disabled || (programme.source === "events" && !isDraft)}
            title={programme.source === "events" && !isDraft
              ? "Unpublish this event before editing."
              : undefined}
          >
            Edit
          </button>

          {!isPast && (
            <button
              type="button"
              className={
                isDraft
                  ? "ngo-event-publish-btn"
                  : "ngo-event-unpublish-btn"
              }
              onClick={() => onTogglePublish(programme)}
              disabled={disabled}
            >
              {isDraft ? "Publish" : "Unpublish"}
            </button>
          )}

        </div>

      </div>

    </article>
  );
}

// =====================================
// MANAGE EVENTS PAGE
// =====================================

export default function NgoProgrammes() {

  const [category, setCategory] = useState("Volunteer");

  const [programmes, setProgrammes] = useState([]);

  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [actionError, setActionError] = useState("");

  const [showCreatePost, setShowCreatePost] = useState(false);

  const [editingProgramme, setEditingProgramme] =
    useState(null);

  const [updatingId, setUpdatingId] = useState(null);

  // =====================================
  // LOAD DATA
  // =====================================

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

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
          setError("Failed to load programmes.");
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
  // CREATE POST
  // =====================================

  const handleProgrammeCreated = (createdProgramme) => {
    setProgrammes(prev => [
      ...prev,
      createdProgramme
    ]);

    setCategory(createdProgramme.category);
    setActionError("");
  };

  // =====================================
  // EDIT EVENT
  // =====================================

  const handleEdit = (programme) => {
    setActionError("");
    setEditingProgramme(programme);
  };

  const handleProgrammeUpdated = (updatedProgramme) => {
    setProgrammes(prev =>
      prev.map(programme =>
        programme.id === updatedProgramme.id
          ? updatedProgramme
          : programme
      )
    );

    setCategory(updatedProgramme.category);
    setActionError("");
  };

  // =====================================
  // PUBLISH / UNPUBLISH
  // =====================================

  const handleTogglePublish = async (programme) => {
    if (updatingId !== null) return;

    try {
      setUpdatingId(programme.id);
      setActionError("");

      const updatedProgramme =
        programme.status === "Draft"
          ? await publishNgoProgramme(programme.id, programme.source)
          : await unpublishNgoProgramme(programme.id, programme.source);

      handleProgrammeUpdated(updatedProgramme);

    } catch (err) {
      setActionError(
        err.message || "Failed to update programme."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // =====================================
  // FILTER PROGRAMMES
  // =====================================

  const filteredProgrammes = programmes.filter(
    programme => programme.category === category
  );

  const activeEvents = filteredProgrammes.filter(
    programme =>
      ["Pending", "Ongoing", "Draft"].includes(
        programme.status
      )
  );

  const pastEvents = filteredProgrammes.filter(
    programme => programme.status === "Done"
  );

  // Actions are available in Mock Mode only
  const actionsDisabled = loading || updatingId !== null;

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

          {/* Toolbar */}
          <div className="ngo-programmes-toolbar">

            <div className="ngo-category-toggle">

              <button
                type="button"
                className={
                  category === "Volunteer" ? "active" : ""
                }
                onClick={() => setCategory("Volunteer")}
              >
                Volunteer
              </button>

              <button
                type="button"
                className={
                  category === "Learning" ? "active" : ""
                }
                onClick={() => setCategory("Learning")}
              >
                Learning
              </button>

            </div>

            <button
              type="button"
              className="ngo-programmes-create-btn"
              onClick={() => {
                setActionError("");
                setShowCreatePost(true);
              }}
              disabled={actionsDisabled}
            >
              Create Post ＋
            </button>

          </div>

          {/* Loading */}
          {loading && (
            <p className="ngo-programmes-message">
              Loading programmes...
            </p>
          )}

          {/* Load Error */}
          {error && (
            <p className="ngo-programmes-error">
              {error}
            </p>
          )}

          {/* Action Error */}
          {actionError && (
            <p
              className="ngo-programmes-error"
              role="alert"
            >
              {actionError}
            </p>
          )}

          {!loading && !error && (
            <>

              {/* Active Events */}
              <section className="ngo-events-section">

                <h2>Active Events</h2>

                {activeEvents.length > 0 ? (

                  <div className="ngo-events-grid">

                    {activeEvents.map(programme => (
                      <EventCard
                        key={programme.id}
                        programme={programme}
                        onEdit={handleEdit}
                        onTogglePublish={handleTogglePublish}
                        disabled={actionsDisabled}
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

                    {pastEvents.map(programme => (
                      <EventCard
                        key={programme.id}
                        programme={programme}
                        isPast
                        onEdit={handleEdit}
                        disabled={actionsDisabled}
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

      {/* Create Post Modal */}
      {showCreatePost && (
        <NgoCreatePost
          initialCategory={category}
          onClose={() => setShowCreatePost(false)}
          onCreated={handleProgrammeCreated}
        />
      )}

      {/* Edit Event Modal */}
      {editingProgramme && (
        <NgoCreatePost
          key={editingProgramme.id}
          initialProgramme={editingProgramme}
          onClose={() => setEditingProgramme(null)}
          onUpdated={handleProgrammeUpdated}
        />
      )}

    </div>
  );
}