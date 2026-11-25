import React, { useEffect, useRef, useState } from "react";

import NgoSidebar from "../../components/ngo/NgoSidebar";
import NgoNavbar from "../../components/ngo/NgoNavbar";

import { USE_MOCK_DATA } from "../../services/config";

import {
  getNgoProfile,
  updateNgoProfile
} from "../../services/ngoService";

import "./NgoSettings.css";

export default function NgoSettings() {

  // =====================================
  // STATE
  // =====================================

  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(null);

  const [isEditing, setIsEditing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [readingPhoto, setReadingPhoto] = useState(false);

  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fileInputRef = useRef(null);

  // =====================================
  // LOAD PROFILE
  // =====================================

  useEffect(() => {

    let isMounted = true;

    const loadProfile = async () => {

      try {

        setLoading(true);
        setError("");

        const profileData = await getNgoProfile();

        if (!isMounted) return;

        if (!profileData) {
          throw new Error("Profile not found.");
        }

        setProfile(profileData);
        setFormData({ ...profileData });

      } catch (err) {

        if (isMounted) {
          setError("Failed to load organization profile.");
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

  // =====================================
  // START EDITING
  // =====================================

  const handleEdit = () => {

    if (!USE_MOCK_DATA || !profile) return;

    setFormData({ ...profile });

    setIsEditing(true);
    setSaveError("");
    setSuccessMessage("");

  };

  // =====================================
  // UPDATE INPUT
  // =====================================

  const handleChange = (e) => {

    const { name, value } = e.target;

    setFormData(previous => ({
      ...previous,
      [name]: value
    }));

    setSaveError("");

  };

  // =====================================
  // CHANGE PHOTO
  // =====================================

  const handleChangePhoto = () => {

    if (!isEditing || saving || readingPhoto) return;

    fileInputRef.current?.click();

  };

  // =====================================
  // UPLOAD PHOTO
  // =====================================

  const handlePhotoUpload = (e) => {

    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file || !isEditing || saving) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png"
    ];

    if (!allowedTypes.includes(file.type)) {

      setSaveError(
        "Please select a JPG or PNG image."
      );

      return;

    }

    if (file.size > 5 * 1024 * 1024) {

      setSaveError(
        "Image size must not exceed 5 MB."
      );

      return;

    }

    setSaveError("");
    setReadingPhoto(true);

    const reader = new FileReader();

    reader.onload = () => {

      setFormData(previous => ({
        ...previous,
        organizationLogo: reader.result
      }));

      setReadingPhoto(false);

    };

    reader.onerror = () => {

      setSaveError("Failed to read image.");
      setReadingPhoto(false);

    };

    reader.readAsDataURL(file);

  };

  // =====================================
  // REMOVE PHOTO
  // =====================================

  const handleRemovePhoto = () => {

    if (!isEditing || saving || readingPhoto) return;

    setFormData(previous => ({
      ...previous,
      organizationLogo: null
    }));

    setSaveError("");

  };

  // =====================================
  // CANCEL EDITING
  // =====================================

  const handleCancel = () => {

    if (saving || readingPhoto) return;

    setFormData({ ...profile });

    setIsEditing(false);
    setSaveError("");
    setSuccessMessage("");

  };

  // =====================================
  // SAVE PROFILE
  // =====================================

  const handleSave = async (e) => {

    e.preventDefault();

    if (!isEditing || saving || readingPhoto) return;

    if (!formData.organizationName?.trim()) {

      setSaveError("Please enter organization name.");
      return;

    }

    if (!formData.email?.trim()) {

      setSaveError("Please enter Siswa Mail.");
      return;

    }

    try {

      setSaving(true);
      setSaveError("");
      setSuccessMessage("");

      const updatedProfile = await updateNgoProfile({
        ...formData,

        organizationName:
          formData.organizationName.trim(),

        email: formData.email.trim(),

        matricNo: formData.matricNo?.trim() || "",

        phone: formData.phone?.trim() || "",

        bio: formData.bio?.trim() || ""
      });

      setProfile(updatedProfile);

      setFormData({ ...updatedProfile });

      setIsEditing(false);

      setSuccessMessage(
        "Profile updated successfully."
      );

    } catch (err) {

      setSaveError(
        err.message || "Failed to update profile."
      );

    } finally {

      setSaving(false);

    }

  };

  const displayProfile = isEditing
    ? formData
    : profile;

  const photoActionsDisabled =
    !isEditing || saving || readingPhoto;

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

          {!loading && !error && displayProfile && (

            <section
              className={`ngo-settings-card ${
                isEditing ? "editing" : ""
              }`}
            >

              {/* ================= LEFT SECTION ================= */}

              <div className="ngo-settings-photo-section">

                {/* Organization Logo */}
                <div className="ngo-settings-logo">

                  {displayProfile.organizationLogo ? (

                    <img
                      src={displayProfile.organizationLogo}
                      alt={
                        displayProfile.organizationName ||
                        "Organization Logo"
                      }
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

                      <span>Organization Logo</span>

                    </div>

                  )}

                </div>

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handlePhotoUpload}
                  hidden
                  disabled={photoActionsDisabled}
                />

                {/* Photo Actions */}
                <div className="ngo-settings-photo-actions">

                  <button
                    type="button"
                    className="ngo-settings-change-photo"
                    onClick={handleChangePhoto}
                    disabled={photoActionsDisabled}
                  >
                    {readingPhoto
                      ? "Loading Photo..."
                      : "Change Photo"}
                  </button>

                  <button
                    type="button"
                    className="ngo-settings-remove-photo"
                    onClick={handleRemovePhoto}
                    disabled={
                      photoActionsDisabled ||
                      !displayProfile.organizationLogo
                    }
                  >
                    Remove
                  </button>

                  {isEditing && (

                    <p className="ngo-settings-photo-hint">
                      JPG or PNG, maximum 5 MB
                    </p>

                  )}

                </div>

              </div>

              {/* Vertical Divider */}
              <div className="ngo-settings-divider" />

              {/* ================= RIGHT SECTION ================= */}

              <div className="ngo-settings-form-section">

                <form
                  className="ngo-settings-form"
                  onSubmit={handleSave}
                >

                  {/* Organization Name */}
                  <div className="ngo-settings-field">

                    <label htmlFor="organizationName">
                      Organization Name
                    </label>

                    <input
                      id="organizationName"
                      name="organizationName"
                      type="text"
                      value={
                        displayProfile.organizationName || ""
                      }
                      onChange={handleChange}
                      readOnly={!isEditing || saving}
                      required={isEditing}
                    />

                  </div>

                  {/* Siswa Mail */}
                  <div className="ngo-settings-field">

                    <label htmlFor="organizationEmail">
                      Siswa Mail
                    </label>

                    <input
                      id="organizationEmail"
                      name="email"
                      type="email"
                      value={displayProfile.email || ""}
                      onChange={handleChange}
                      readOnly={!isEditing || saving}
                      required={isEditing}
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
                        name="matricNo"
                        type="text"
                        value={displayProfile.matricNo || ""}
                        onChange={handleChange}
                        readOnly={!isEditing || saving}
                      />

                    </div>

                    <div className="ngo-settings-field">

                      <label htmlFor="organizationPhone">
                        Phone No.
                      </label>

                      <input
                        id="organizationPhone"
                        name="phone"
                        type="tel"
                        value={displayProfile.phone || ""}
                        onChange={handleChange}
                        readOnly={!isEditing || saving}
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
                      name="bio"
                      value={displayProfile.bio || ""}
                      onChange={handleChange}
                      rows={1}
                      maxLength={500}
                      readOnly={!isEditing || saving}
                    />

                  </div>

                  {/* Error Message */}
                  {saveError && (

                    <p
                      className="ngo-settings-save-error"
                      role="alert"
                    >
                      {saveError}
                    </p>

                  )}

                  {/* Success Message */}
                  {successMessage && (

                    <p
                      className="ngo-settings-success"
                      role="status"
                    >
                      {successMessage}
                    </p>

                  )}

                  {/* Form Actions */}
                  <div className="ngo-settings-form-actions">

                    {isEditing ? (

                      <>

                        <button
                          type="button"
                          className="ngo-settings-cancel-btn"
                          onClick={handleCancel}
                          disabled={saving || readingPhoto}
                        >
                          Cancel
                        </button>

                        <button
                          type="submit"
                          className="ngo-settings-save-btn"
                          disabled={saving || readingPhoto}
                        >
                          {saving ? "Saving..." : "Save"}
                        </button>

                      </>

                    ) : (

                      <button
                        type="button"
                        className="ngo-settings-edit-btn"
                        onClick={handleEdit}
                        disabled={!USE_MOCK_DATA}
                      >
                        Edit
                      </button>

                    )}

                  </div>

                </form>

              </div>

            </section>

          )}

        </main>

      </div>

    </div>

  );

}