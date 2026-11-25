import { USE_MOCK_DATA, USE_EMPTY_DATA } from "./config";

import { mockNgoVolunteers } from "../data/ngo/ngoAttendeesMockData";
import { mockNgoAttendees } from "../data/ngo/ngoDashboardMockData";
import { mockNgoManageProgrammes } from "../data/ngo/ngoProgrammesMockData";
import { mockNgoProfile } from "../data/ngo/ngoProfileMockData";
import { mockNgoInvitations } from "../data/ngo/ngoInvitationsMockData";

import {
  emptyNgoProfile,
  emptyNgoProgrammes,
  emptyNgoAttendees,
  emptyNgoManageProgrammes,
  emptyNgoVolunteers
} from "../data/empty/emptyNgoData";

// =====================================
// GET VOLUNTEERS
// =====================================

export const getNgoVolunteers = async () => {
  if (USE_MOCK_DATA) {
    return [...mockNgoVolunteers];
  }

  if (USE_EMPTY_DATA) {
    return [...emptyNgoVolunteers];
  }

  throw new Error("NGO volunteers API is not connected yet.");
};

// =====================================
// GET MANAGE EVENTS
// =====================================

export const getNgoManageProgrammes = async () => {
  if (USE_MOCK_DATA) {
    return [...mockNgoManageProgrammes];
  }

  if (USE_EMPTY_DATA) {
    return [...emptyNgoManageProgrammes];
  }

  throw new Error("NGO manage programmes API is not connected yet.");
};

// =====================================
// GET DASHBOARD PROGRAMMES
// =====================================

export const getNgoProgrammes = async () => {
  if (USE_MOCK_DATA) {
    return mockNgoManageProgrammes.filter(
      programme =>
        ["Pending", "Ongoing"].includes(programme.status)
    );
  }

  if (USE_EMPTY_DATA) {
    return [...emptyNgoProgrammes];
  }

  throw new Error("NGO programmes API is not connected yet.");
};

// =====================================
// GET ATTENDEES
// =====================================

export const getNgoAttendees = async () => {
  if (USE_MOCK_DATA) {
    return [...mockNgoAttendees];
  }

  if (USE_EMPTY_DATA) {
    return [...emptyNgoAttendees];
  }

  throw new Error("NGO attendees API is not connected yet.");
};

// =====================================
// GET NGO PROFILE
// =====================================

export const getNgoProfile = async () => {
  if (USE_MOCK_DATA) {
    return { ...mockNgoProfile };
  }

  if (USE_EMPTY_DATA) {
    return { ...emptyNgoProfile };
  }

  throw new Error("NGO profile API is not connected yet.");
};

// =====================================
// UPDATE NGO PROFILE
// =====================================

export const updateNgoProfile = async (updatedData) => {

  if (USE_MOCK_DATA) {

    Object.assign(mockNgoProfile, {
      organizationName: updatedData.organizationName,
      email: updatedData.email,
      matricNo: updatedData.matricNo,
      phone: updatedData.phone,
      bio: updatedData.bio,
      organizationLogo: updatedData.organizationLogo
    });

    return { ...mockNgoProfile };

  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Updating profile is unavailable in Empty Mode."
    );
  }

  throw new Error(
    "Update NGO profile API is not connected yet."
  );

};

// =====================================
// CREATE PROGRAMME
// =====================================

export const createNgoProgramme = async (programmeData) => {
  if (USE_MOCK_DATA) {
    const newProgramme = {
      ...programmeData,
      id: Date.now(),
      joinedCount: 0,
      status: "Pending"
    };

    mockNgoManageProgrammes.push(newProgramme);

    return newProgramme;
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Creating programmes is unavailable in Empty Mode."
    );
  }

  throw new Error("Create programme API is not connected yet.");
};

// =====================================
// UPDATE PROGRAMME
// =====================================

export const updateNgoProgramme = async (
  programmeId,
  updatedData
) => {
  if (USE_MOCK_DATA) {
    const index = mockNgoManageProgrammes.findIndex(
      programme => programme.id === programmeId
    );

    if (index === -1) {
      throw new Error("Programme not found.");
    }

    mockNgoManageProgrammes[index] = {
      ...mockNgoManageProgrammes[index],
      ...updatedData,
      id: programmeId
    };

    return mockNgoManageProgrammes[index];
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Updating programmes is unavailable in Empty Mode."
    );
  }

  throw new Error("Update programme API is not connected yet.");
};

// =====================================
// PUBLISH PROGRAMME
// =====================================

export const publishNgoProgramme = async (programmeId) => {
  if (USE_MOCK_DATA) {
    const programme = mockNgoManageProgrammes.find(
      item => item.id === programmeId
    );

    if (!programme || programme.status !== "Draft") {
      throw new Error("Only draft programmes can be published.");
    }

    return updateNgoProgramme(programmeId, {
      status: "Pending"
    });
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Publishing programmes is unavailable in Empty Mode."
    );
  }

  throw new Error("Publish programme API is not connected yet.");
};

// =====================================
// UNPUBLISH PROGRAMME
// =====================================

export const unpublishNgoProgramme = async (programmeId) => {
  if (USE_MOCK_DATA) {
    const programme = mockNgoManageProgrammes.find(
      item => item.id === programmeId
    );

    if (
      !programme ||
      !["Pending", "Ongoing"].includes(programme.status)
    ) {
      throw new Error("This programme cannot be unpublished.");
    }

    return updateNgoProgramme(programmeId, {
      status: "Draft"
    });
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Unpublishing programmes is unavailable in Empty Mode."
    );
  }

  throw new Error("Unpublish programme API is not connected yet.");
};

// =====================================
// DELETE PROGRAMME
// =====================================

export const deleteNgoProgramme = async (programmeId) => {
  if (USE_MOCK_DATA) {
    const index = mockNgoManageProgrammes.findIndex(
      programme => programme.id === programmeId
    );

    if (index === -1) {
      throw new Error("Programme not found.");
    }

    mockNgoManageProgrammes.splice(index, 1);

    return true;
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Deleting programmes is unavailable in Empty Mode."
    );
  }

  throw new Error("Delete programme API is not connected yet.");
};

// =====================================
// GET INVITABLE PROGRAMMES
// =====================================

export const getNgoInvitableProgrammes = async () => {
  const programmes = await getNgoManageProgrammes();

  return programmes.filter(
    programme =>
      programme.status === "Pending" &&
      programme.joinedCount < programme.slots
  );
};

// =====================================
// SEND INVITATIONS
// =====================================

export const sendNgoInvitations = async ({
  programmeId,
  volunteerIds,
  message = ""
}) => {

  if (USE_MOCK_DATA) {

    const programme = mockNgoManageProgrammes.find(
      item => item.id === programmeId
    );

    if (!programme || programme.status !== "Pending") {
      throw new Error(
        "This event is not available for invitations."
      );
    }

    if (programme.joinedCount >= programme.slots) {
      throw new Error("This event is already full.");
    }

    if (!Array.isArray(volunteerIds) || volunteerIds.length === 0) {
      throw new Error("Please select at least one volunteer.");
    }

    const uniqueIds = [...new Set(volunteerIds)];

    const validVolunteers = uniqueIds.every(id =>
      mockNgoVolunteers.some(volunteer => volunteer.id === id)
    );

    if (!validVolunteers) {
      throw new Error("Invalid volunteer selection.");
    }

    const newInvitations = [];
    let skippedCount = 0;

    uniqueIds.forEach(volunteerId => {

      const alreadyInvited = mockNgoInvitations.some(
        invitation =>
          invitation.programmeId === programmeId &&
          invitation.volunteerId === volunteerId
      );

      if (alreadyInvited) {
        skippedCount++;
        return;
      }

      const invitation = {
        id: globalThis.crypto.randomUUID(),
        programmeId,
        volunteerId,
        message: message.trim(),
        status: "Pending",
        createdAt: new Date().toISOString()
      };

      newInvitations.push(invitation);
    });

    mockNgoInvitations.push(...newInvitations);

    return {
      sentCount: newInvitations.length,
      skippedCount,
      invitations: newInvitations
    };
  }

  if (USE_EMPTY_DATA) {
    throw new Error(
      "Invitations are unavailable in Empty Mode."
    );
  }

  throw new Error(
    "Send invitation API is not connected yet."
  );
};