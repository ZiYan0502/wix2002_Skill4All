import { apiRequest } from "./api";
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

export const getNgoVolunteers = async () => {
  if (USE_MOCK_DATA) return [...mockNgoVolunteers];
  if (USE_EMPTY_DATA) return [...emptyNgoVolunteers];
  return apiRequest("/ngo/volunteers");
};

export const getNgoManageProgrammes = async () => {
  if (USE_MOCK_DATA) return [...mockNgoManageProgrammes];
  if (USE_EMPTY_DATA) return [...emptyNgoManageProgrammes];
  return apiRequest("/ngo/programmes");
};

export const getNgoProgrammes = async () => {
  if (USE_MOCK_DATA) {
    return mockNgoManageProgrammes.filter((p) => ["Pending", "Ongoing"].includes(p.status));
  }
  if (USE_EMPTY_DATA) return [...emptyNgoProgrammes];
  const all = await apiRequest("/ngo/programmes");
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
  return apiRequest("/ngo/programmes", {
    method: "POST",
    body: JSON.stringify(programmeData),
  });
};

export const updateNgoProgramme = async (programmeId, updatedData) => {
  return apiRequest(`/ngo/programmes/${programmeId}`, {
    method: "PUT",
    body: JSON.stringify(updatedData),
  });
};

export const publishNgoProgramme = async (programmeId) => {
  return updateNgoProgramme(programmeId, { status: "Pending" });
};

export const unpublishNgoProgramme = async (programmeId) => {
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
  return programmes.filter((p) => p.status === "Pending" && p.joinedCount < p.slots);
};

export const sendNgoInvitations = async ({ programmeId, volunteerIds, message = "" }) => {
  return apiRequest("/ngo/invitations", {
    method: "POST",
    body: JSON.stringify({ programmeId, volunteerIds, message }),
  });
};