
import {
  USE_MOCK_DATA,
  USE_EMPTY_DATA
} from "./config";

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

import {
  emptyNgoProfile,
  emptyNgoProgrammes,
  emptyNgoAttendees,
  emptyNgoManageProgrammes,
  emptyNgoVolunteers
} from "../data/empty/emptyNgoData";


// ================= GET VOLUNTEERS =================

export const getNgoVolunteers = async () => {
  if (USE_MOCK_DATA) {
    return [...mockNgoVolunteers];
  }

  if (USE_EMPTY_DATA) {
    return [...emptyNgoVolunteers];
  }

  throw new Error("NGO volunteers API is not connected yet.");
};


// ================= GET MANAGE EVENTS =================

export const getNgoManageProgrammes = async () => {
  if (USE_MOCK_DATA) {
    return [...mockNgoManageProgrammes];
  }

  if (USE_EMPTY_DATA) {
    return [...emptyNgoManageProgrammes];
  }

  throw new Error("NGO manage programmes API is not connected yet.");
};


// ================= GET DASHBOARD PROGRAMMES =================

export const getNgoProgrammes = async () => {
  if (USE_MOCK_DATA) {
    return [...mockNgoProgrammes];
  }

  if (USE_EMPTY_DATA) {
    return [...emptyNgoProgrammes];
  }

  throw new Error("NGO programmes API is not connected yet.");
};


// ================= GET ATTENDEES =================

export const getNgoAttendees = async () => {
  if (USE_MOCK_DATA) {
    return [...mockNgoAttendees];
  }

  if (USE_EMPTY_DATA) {
    return [...emptyNgoAttendees];
  }

  throw new Error("NGO attendees API is not connected yet.");
};


// ================= GET NGO PROFILE =================

export const getNgoProfile = async () => {
  if (USE_MOCK_DATA) {
    return { ...mockNgoProfile };
  }

  if (USE_EMPTY_DATA) {
    return { ...emptyNgoProfile };
  }

  throw new Error("NGO profile API is not connected yet.");
};


// ================= CREATE PROGRAMME =================

export const createNgoProgramme = async (programmeData) => {
  if (USE_MOCK_DATA) {
    const newProgramme = {
      id: Date.now(),
      ...programmeData
    };

    mockNgoProgrammes.push(newProgramme);

    return newProgramme;
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Creating programmes is unavailable in Empty Mode."
    );
  }

  throw new Error("Create programme API is not connected yet.");
};


// ================= UPDATE PROGRAMME =================

export const updateNgoProgramme = async (
  programmeId,
  updatedData
) => {
  if (USE_MOCK_DATA) {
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
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Updating programmes is unavailable in Empty Mode."
    );
  }

  throw new Error("Update programme API is not connected yet.");
};


// ================= DELETE PROGRAMME =================

export const deleteNgoProgramme = async (programmeId) => {
  if (USE_MOCK_DATA) {
    const index = mockNgoProgrammes.findIndex(
      (programme) => programme.id === programmeId
    );

    if (index === -1) {
      throw new Error("Programme not found.");
    }

    mockNgoProgrammes.splice(index, 1);

    return true;
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Deleting programmes is unavailable in Empty Mode."
    );
  }

  throw new Error("Delete programme API is not connected yet.");
};

