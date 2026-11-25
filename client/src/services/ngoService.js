import {
  mockNgoVolunteers
} from "../data/ngo/ngoAttendeesMockData";

import {
  mockNgoProgrammes,
  mockNgoAttendees
} from "../data/ngo/ngoDashboardMockData";

import {
  mockNgoManageProgrammes
} from "../data/ngo/ngoProgrammesMockData";

import {
  mockNgoProfile
} from "../data/ngo/ngoProfileMockData";

// Get all past volunteers
export const getNgoVolunteers = async () => {
  return [...mockNgoVolunteers];
};

// Get Manage Events programmes
export const getNgoManageProgrammes = async () => {
  return [...mockNgoManageProgrammes];
};

export const getNgoProgrammes = async () => {
  return [...mockNgoProgrammes];
};

export const getNgoAttendees = async () => {
  return [...mockNgoAttendees];
};

export const getNgoProfile = async () => {
  return mockNgoProfile;
};

// Create programme
export const createNgoProgramme = async (programmeData) => {
  const newProgramme = {
    id: Date.now(),
    ...programmeData
  };

  mockNgoProgrammes.push(newProgramme);

  return newProgramme;
};

// Update programme
export const updateNgoProgramme = async (programmeId, updatedData) => {
  const index = mockNgoProgrammes.findIndex(
    (programme) => programme.id === programmeId
  );

  if (index === -1) {
    throw new Error("Programme not found.");
  }

  mockNgoProgrammes[index] = {
    ...mockNgoProgrammes[index],
    ...updatedData
  };

  return mockNgoProgrammes[index];
};

// Delete programme
export const deleteNgoProgramme = async (programmeId) => {
  const index = mockNgoProgrammes.findIndex(
    (programme) => programme.id === programmeId
  );

  if (index === -1) {
    throw new Error("Programme not found.");
  }

  mockNgoProgrammes.splice(index, 1);

  return true;
};
