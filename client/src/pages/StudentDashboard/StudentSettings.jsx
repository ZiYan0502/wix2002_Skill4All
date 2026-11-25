
import React, { useState, useRef, useEffect } from 'react';

import {
  getStudentProfile,
  updateStudentProfile,
} from '../../services/studentService';

import StudentSidebar from '../../components/student/StudentSidebar';
import StudentNavbar from '../../components/student/StudentNavbar';
import './StudentSettings.css';

export default function StudentSettings() {
  const [activePage, setActivePage] = useState('Settings');
  const [isEditing, setIsEditing] = useState(false);

  const [profile, setProfile] = useState(null);
  const [originalProfile, setOriginalProfile] = useState(null);

  const [profilePhoto, setProfilePhoto] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const photoInputRef = useRef(null);

  // Fetch Student Profile
  useEffect(() => {
    let mounted = true;

    const fetchProfile = async () => {
      try {
        const data = await getStudentProfile();

        if (mounted) {
          setProfile(data);
          setOriginalProfile(data);
          setProfilePhoto(data.profilePic || null);
        }
      } catch (error) {
        if (mounted) {
          setError(error.message);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      mounted = false;
    };
  }, []);

  // Handle Input Changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Change Profile Photo
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png'];

    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a JPG, JPEG or PNG image.');
      e.target.value = '';
      return;
    }

    setProfilePhoto(URL.createObjectURL(file));
  };

  // Remove Profile Photo
  const handleRemovePhoto = () => {
    setProfilePhoto(null);

    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
  };

  // Edit Profile
  const handleEdit = () => {
    setOriginalProfile({ ...profile });
    setIsEditing(true);
  };

  // Save Profile
  const handleSave = async () => {
    try {
      setSaving(true);

      const updatedProfile = await updateStudentProfile({
        ...profile,
        username: profile.fullName,
        profilePic: profilePhoto,
      });

      setProfile(updatedProfile);
      setOriginalProfile(updatedProfile);
      setIsEditing(false);

    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Cancel Editing
  const handleCancel = () => {
    setProfile({ ...originalProfile });
    setProfilePhoto(originalProfile.profilePic || null);
    setIsEditing(false);
  };

  // Loading State
  if (loading) {
    return <div>Loading profile...</div>;
  }

  // Error State
  if (error) {
    return <div>{error}</div>;
  }

  // Empty Profile State
  if (!profile) {
    return <div>No profile data available.</div>;
  }

  return (
    <div className="student-settings-page">

      <StudentSidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="student-settings-main">

        <StudentNavbar
          username={profile.fullName || profile.username || 'Student'}
        />

        <div className="student-settings-content">

          <div className="student-settings-card">

            {/* Profile Photo */}
            <section className="student-settings-photo">

              <div className="student-settings-avatar">

                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt="Profile"
                  />
                ) : (
                  (profile.fullName || profile.username || 'S')
                    .charAt(0)
                    .toUpperCase()
                )}

              </div>

              <input
                type="file"
                accept=".jpg,.jpeg,.png"
                ref={photoInputRef}
                onChange={handlePhotoChange}
                hidden
              />

              <button
                type="button"
                className="student-change-photo"
                onClick={() => photoInputRef.current.click()}
                disabled={saving}
              >
                Change Photo
              </button>

              <button
                type="button"
                className="student-remove-photo"
                onClick={handleRemovePhoto}
                disabled={saving}
              >
                Remove
              </button>

            </section>

            {/* Profile Form */}
            <section className="student-settings-form">

              <div className="student-settings-field">

                <label>Full Name</label>

                <input
                  name="fullName"
                  value={profile.fullName || ''}
                  onChange={handleChange}
                  disabled={!isEditing || saving}
                />

              </div>

              <div className="student-settings-field">

                <label>Siswa Mail</label>

                <input
                  name="email"
                  value={profile.email || ''}
                  onChange={handleChange}
                  disabled={!isEditing || saving}
                />

              </div>

              <div className="student-settings-row">

                <div className="student-settings-field">

                  <label>Matric No.</label>

                  <input
                    name="matricNo"
                    value={profile.matricNo || ''}
                    onChange={handleChange}
                    disabled={!isEditing || saving}
                  />

                </div>

                <div className="student-settings-field">

                  <label>Phone No.</label>

                  <input
                    name="phone"
                    value={profile.phone || ''}
                    onChange={handleChange}
                    disabled={!isEditing || saving}
                  />

                </div>

              </div>

              <div className="student-settings-field">

                <label>Faculty</label>

                <input
                  name="faculty"
                  value={profile.faculty || ''}
                  onChange={handleChange}
                  disabled={!isEditing || saving}
                />

              </div>

              {/* Action Buttons */}
              <div className="student-settings-actions">

                {isEditing ? (
                  <>

                    <button
                      type="button"
                      className="student-cancel-btn"
                      onClick={handleCancel}
                      disabled={saving}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      className="student-edit-btn"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </button>

                  </>
                ) : (

                  <button
                    type="button"
                    className="student-edit-btn"
                    onClick={handleEdit}
                  >
                    Edit
                  </button>

                )}

              </div>

            </section>

          </div>

        </div>

      </main>

    </div>
  );
}
