
import { apiRequest } from "./api";

import {
  USE_MOCK_DATA,
  USE_EMPTY_DATA
} from "./config";

import {
  mockStudentProgrammes
} from "../data/student/studentProgrammeMockData";

import {
  emptyStudentProgrammes
} from "../data/empty/emptyStudentData";


// ================= GET STUDENT PROGRAMMES =================

export const getStudentProgrammes = async () => {
  // Mock Mode
  if (USE_MOCK_DATA) {
    return [...mockStudentProgrammes];
  }

  // Empty Mode
  if (USE_EMPTY_DATA) {
    return [...emptyStudentProgrammes];
  }

  // API Mode
  return apiRequest("/student-programmes");
};


// ================= GET PROGRAMME DETAILS =================

export const getStudentProgrammeDetails = async (programmeId) => {
  // Mock Mode
  if (USE_MOCK_DATA) {
    return mockStudentProgrammes.find(
      (programme) => String(programme.id) === String(programmeId)
    ) || null;
  }

  // Empty Mode
  if (USE_EMPTY_DATA) {
    return null;
  }

  // API Mode
  return apiRequest(`/student-programmes/${programmeId}`);
};
