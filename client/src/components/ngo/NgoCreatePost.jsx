import { useState } from "react";

import {
  createNgoProgramme,
  updateNgoProgramme
} from "../../services/ngoService";

import "./NgoCreatePost.css";

export default function NgoCreatePost({
  onClose,
  onCreated,
  onUpdated,
  initialProgramme = null,
  initialCategory = "Volunteer"
}) {
  const isEditing = initialProgramme !== null;

  const [form, setForm] = useState({
    category: initialProgramme?.category ?? initialCategory,
    title: initialProgramme?.title ?? "",
    date: initialProgramme?.date ?? "",
    time: initialProgramme?.time ?? "",
    location: initialProgramme?.location ?? "",
    description: initialProgramme?.description ?? "",
    slots: initialProgramme?.slots ?? "",
    hoursReward: initialProgramme?.hoursReward ?? "",
    imageUrl: initialProgramme?.imageUrl ?? "",
    pic_email: initialProgramme?.pic_email ?? "",
    pic_phone: initialProgramme?.pic_phone ?? ""
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  // Handle form input
  const change = (e) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  // Handle cover photo
  const photo = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (
      !["image/jpeg", "image/png"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError(
        "Please select a JPG or PNG image under 5 MB."
      );

      e.target.value = "";
      return;
    }

    setError("");
    setReading(true);

    const reader = new FileReader();

    reader.onload = () => {
      setForm(prev => ({
        ...prev,
        imageUrl: reader.result
      }));

      setReading(false);
    };

    reader.onerror = () => {
      setError("Failed to read image.");
      setReading(false);
    };

    reader.readAsDataURL(file);
  };

  // Create or update programme
  const submit = async (e) => {
    e.preventDefault();

    if (saving || reading) return;

    const isLearning = form.category === "Learning";
    if (!form.title.trim() || (!isLearning && !form.location.trim())) {
      setError(isLearning
        ? "Please enter an event name."
        : "Please enter an event name and location.");
      return;
    }

    const slots = Number(form.slots);
    const hoursReward = Number(form.hoursReward);

    if (!isLearning && (!Number.isInteger(slots) || slots < 1)) {
      setError("Number of participants must be a positive whole number.");
      return;
    }

    if (!Number.isFinite(hoursReward) || (isLearning ? hoursReward <= 0 : hoursReward < 0)) {
      setError(isLearning
        ? "Learning hours must be greater than zero."
        : "Hours reward cannot be negative.");
      return;
    }

    if (
      !isLearning &&
      isEditing &&
      slots < (initialProgramme.joinedCount ?? 0)
    ) {
      setError(
        "Number of participants cannot be fewer than the number already joined."
      );
      return;
    }

    setSaving(true);
    setError("");

    try {
      const programmeData = {
        ...form,
        title: form.title.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        slots: isLearning ? form.slots : slots,
        hoursReward
      };

      if (isEditing) {
        const updated = await updateNgoProgramme(
          initialProgramme.id,
          { ...programmeData, source: initialProgramme.source }
        );

        onUpdated?.(updated);
      } else {
        const created = await createNgoProgramme({
          ...programmeData,
          joinedCount: 0,
          status: "Pending"
        });

        onCreated?.(created);
      }

      onClose();

    } catch (err) {
      setError(
        err.message || "Failed to save programme."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ngo-create-overlay">

      <form
        className="ngo-create-modal"
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ngo-create-title"
      >

        {/* Header */}
        <header className="ngo-create-header">
          <h2 id="ngo-create-title">
            {isEditing ? "Edit Event" : "Create Post"}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            ×
          </button>
        </header>

        {/* Category */}
        <div className="ngo-create-categories">
          {["Volunteer", "Learning"].map(category => (
            <button
              type="button"
              key={category}
              aria-pressed={form.category === category}
              className={
                form.category === category ? "active" : ""
              }
              onClick={() =>
                setForm(prev => ({
                  ...prev,
                  category
                }))
              }
              disabled={saving || (isEditing && initialProgramme.source === "events")}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="ngo-create-grid">

          {/* Left Column */}
          <div className="ngo-create-fields">

            <label>
              Event Name
              <input
                name="title"
                value={form.title}
                onChange={change}
                required
              />
            </label>

            <div className="ngo-create-row">

              <label>
                Date
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={change}
                  required
                />
              </label>

              {form.category === "Volunteer" && (
                <label>
                  Time
                  <input
                    name="time"
                    placeholder="9:00 AM - 12:00 PM"
                    value={form.time}
                    onChange={change}
                    required
                  />
                </label>
              )}

            </div>

            {form.category === "Volunteer" && (
              <label>
                Location
                <input
                  name="location"
                  value={form.location}
                  onChange={change}
                  required
                />
              </label>
            )}

            <div className="ngo-create-row">
              <label>
                PIC Contact Email
                <input
                  type="email"
                  name="pic_email"
                  placeholder="e.g. pic@ngo.org"
                  value={form.pic_email}
                  onChange={change}
                  disabled={saving}
                />
              </label>

              <label>
                PIC Phone Number
                <input
                  type="tel"
                  name="pic_phone"
                  placeholder="e.g. +6012-3456789"
                  value={form.pic_phone}
                  onChange={change}
                  disabled={saving}
                />
              </label>
            </div>

            <label>
              Description
              <textarea
                name="description"
                rows={5}
                value={form.description}
                onChange={change}
                required
              />
            </label>

          </div>

          {/* Right Column */}
          <div className="ngo-create-fields">

            {form.category === "Volunteer" && (
              <label>
                Number of Participants
                <input
                  type="number"
                  name="slots"
                  min={Math.max(
                    1,
                    initialProgramme?.joinedCount ?? 0
                  )}
                  step="1"
                  value={form.slots}
                  onChange={change}
                  required
                />
              </label>
            )}

            <label>
              {form.category === "Volunteer"
                ? "Volunteer"
                : "Learning"} Hours Reward

              <input
                type="number"
                name="hoursReward"
                min={form.category === "Learning" ? "0.5" : "0"}
                step="0.5"
                value={form.hoursReward}
                onChange={change}
                required
              />
            </label>

            <label className="ngo-create-upload">

              {form.imageUrl ? (
                <img
                  src={form.imageUrl}
                  alt="Cover preview"
                />
              ) : (
                <span>
                  + Upload Cover Photo (Optional)
                </span>
              )}

              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={photo}
                disabled={saving || reading}
              />

            </label>

            {form.imageUrl && (
              <button
                type="button"
                disabled={saving || reading}
                onClick={() =>
                  setForm(prev => ({
                    ...prev,
                    imageUrl: ""
                  }))
                }
              >
                Remove Photo
              </button>
            )}

          </div>

        </div>

        {/* Error Message */}
        {error && (
          <p className="ngo-create-error" role="alert">
            {error}
          </p>
        )}

        {/* Footer */}
        <footer className="ngo-create-actions">

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || reading}
          >
            {saving
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Create"}
          </button>

        </footer>

      </form>

    </div>
  );
}