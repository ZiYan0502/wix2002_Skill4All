import { apiRequest, apiUpload } from "./api";
import { USE_MOCK_DATA, USE_EMPTY_DATA } from "./config";
import { mockNgoVolunteers } from "../data/ngo/ngoAttendeesMockData";
import { mockNgoAttendees } from "../data/ngo/ngoDashboardMockData";
import { mockNgoManageProgrammes } from "../data/ngo/ngoProgrammesMockData";
import { mockNgoProfile } from "../data/ngo/ngoProfileMockData";
import {
  emptyNgoProfile,
  emptyNgoProgrammes,
  emptyNgoAttendees,
  emptyNgoManageProgrammes,
  emptyNgoVolunteers
} from "../data/empty/emptyNgoData";

const fromEvent = (event) => ({
  id: event.id,
  source: "events",
  title: event.title,
  category: event.event_type === "LEARNING" ? "Learning" : "Volunteer",
  status: event.status === "PUBLISHED" ? "Pending" : "Draft",
  imageUrl: event.image_url || "",
  date: event.event_date,
  time: event.event_time || "",
  location: event.location || "",
  slots: event.slots,
  joinedCount: event.joined_count ?? 0,
  hoursReward: event.event_type === "LEARNING"
    ? event.learning_hours
    : event.volunteer_hours,
  description: event.description || "",
  pic_email: event.pic_email || "",
  pic_phone: event.pic_phone || "",
});

const fromProgramme = (programme) => ({ ...programme, source: "programmes" });

const uploadImageIfNeeded = async (imageUrl) => {
  if (!imageUrl?.startsWith("data:")) return imageUrl || null;

  const [metadata, encoded] = imageUrl.split(",");
  const contentType = metadata.match(/^data:(image\/(?:jpeg|png));base64$/)?.[1];
  if (!contentType || !encoded) {
    throw new Error("The selected cover image could not be uploaded.");
  }

  const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  const result = await apiUpload("/uploads/images", bytes, contentType);
  return result.data.imageUrl;
};

const toEventInput = async (programmeData) => {
  const eventType = programmeData.category === "Learning" ? "LEARNING" : "VOLUNTEER";
  const input = {
    eventType,
    title: programmeData.title,
    description: programmeData.description,
    imageUrl: await uploadImageIfNeeded(programmeData.imageUrl),
    pic_email: programmeData.pic_email || "",
    pic_phone: programmeData.pic_phone || "",
  };

  if (eventType === "LEARNING") {
    input.startDate = programmeData.date;
    input.learningHours = programmeData.hoursReward;
  } else {
    input.eventDate = programmeData.date;
    input.eventTime = programmeData.time;
    input.location = programmeData.location;
    input.slots = programmeData.slots;
    input.volunteerHours = programmeData.hoursReward;
    input.customFields = [];
  }

  return input;
};

const getNgoEvents = async () => {
  const response = await apiRequest("/ngo/events");
  return (response.data || []).map(fromEvent);
};

export const getNgoVolunteers = async () => {
  if (USE_MOCK_DATA) return [...mockNgoVolunteers];
  if (USE_EMPTY_DATA) return [...emptyNgoVolunteers];
  return apiRequest("/ngo/volunteers");
};

export const getNgoManageProgrammes = async () => {
  if (USE_MOCK_DATA) return [...mockNgoManageProgrammes];
  if (USE_EMPTY_DATA) return [...emptyNgoManageProgrammes];
  const [programmes, events] = await Promise.all([
    apiRequest("/ngo/programmes"),
    getNgoEvents(),
  ]);
  return [...programmes.map(fromProgramme), ...events];
};

export const getNgoProgrammes = async () => {
  if (USE_MOCK_DATA) {
    return mockNgoManageProgrammes.filter((p) => ["Pending", "Ongoing"].includes(p.status));
  }
  if (USE_EMPTY_DATA) return [...emptyNgoProgrammes];
  const all = await getNgoManageProgrammes();
  return all.filter((p) => ["Pending", "Ongoing"].includes(p.status));
};

export const getNgoAttendees = async () => {
  if (USE_MOCK_DATA) return [...mockNgoAttendees];
  if (USE_EMPTY_DATA) return [...emptyNgoAttendees];
  return apiRequest("/ngo/attendees");
};

export const getNgoProfile = async () => {
  if (USE_MOCK_DATA) return { ...mockNgoProfile };
  if (USE_EMPTY_DATA) return { ...emptyNgoProfile };
  return apiRequest("/ngo/profile");
};

export const updateNgoProfile = async (updatedData) => {
  return apiRequest("/ngo/profile", {
    method: "PUT",
    body: JSON.stringify(updatedData),
  });
};

export const createNgoProgramme = async (programmeData) => {
  const input = await toEventInput(programmeData);
  const response = await apiRequest("/events", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return fromEvent(response.data);
};

export const updateNgoProgramme = async (programmeId, updatedData) => {
  if (updatedData.source === "events") {
    const input = await toEventInput(updatedData);
    delete input.eventType;
    const response = await apiRequest(`/events/${programmeId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
    return fromEvent(response.data);
  }

  return apiRequest(`/ngo/programmes/${programmeId}`, {
    method: "PUT",
    body: JSON.stringify(updatedData),
  });
};

export const publishNgoProgramme = async (programmeId, source) => {
  if (source === "events") {
    const response = await apiRequest(`/events/${programmeId}/publish`, {
      method: "POST",
    });
    return fromEvent(response.data);
  }
  return updateNgoProgramme(programmeId, { status: "Pending" });
};

export const unpublishNgoProgramme = async (programmeId, source) => {
  if (source === "events") {
    const response = await apiRequest(`/events/${programmeId}/unpublish`, {
      method: "POST",
    });
    return fromEvent(response.data);
  }
  return updateNgoProgramme(programmeId, { status: "Draft" });
};

export const deleteNgoProgramme = async (programmeId) => {
  await apiRequest(`/ngo/programmes/${programmeId}`, {
    method: "DELETE",
  });
  return true;
};

export const getNgoInvitableProgrammes = async () => {
  const programmes = await getNgoManageProgrammes();
  return programmes.filter((p) =>
    p.source !== "events" &&
    p.status === "Pending" &&
    p.joinedCount < p.slots
  );
};

export const sendNgoInvitations = async ({ programmeId, volunteerIds, message = "" }) => {
  return apiRequest("/ngo/invitations", {
    method: "POST",
    body: JSON.stringify({ programmeId, volunteerIds, message }),
  });
};