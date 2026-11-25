
import { apiRequest } from "./api";

import {
  USE_MOCK_DATA,
  USE_EMPTY_DATA
} from "./config";

import {
  mockStudentData
} from "../data/student/studentDashboardMockData";

import {
  mockStudentProfile
} from "../data/student/studentProfileMockData";

import {
  emptyStudentProfile,
  emptyStudentDashboard
} from "../data/empty/emptyStudentData";


// ================= GET STUDENT PROFILE =================

export const getStudentProfile = async () => {
  // Mock Mode
  if (USE_MOCK_DATA) {
    return { ...mockStudentProfile };
  }

  // Empty Mode
  if (USE_EMPTY_DATA) {
    return { ...emptyStudentProfile };
  }

  // API Mode
  return apiRequest("/students/me");
};


// ================= GET STUDENT DASHBOARD =================

export const getStudentDashboardData = async () => {
  // Mock Mode
  if (USE_MOCK_DATA) {
    return {
      ...mockStudentData,
      profile: await getStudentProfile(),
    };
  }

  // Empty Mode
  if (USE_EMPTY_DATA) {
    return {
      ...emptyStudentDashboard,
      profile: await getStudentProfile(),
    };
  }

  // API Mode
  const [profile, volunteer, learning] = await Promise.all([
    getStudentProfile(),
    apiRequest("/students/me/volunteering"),
    apiRequest("/students/me/learning"),
  ]);

  return {
    profile,
    volunteer,
    learning,
  };
};


// ================= UPDATE STUDENT PROFILE =================

export const updateStudentProfile = async (updatedProfile) => {
  // Mock Mode
  if (USE_MOCK_DATA) {
    Object.assign(mockStudentProfile, updatedProfile);

    return { ...mockStudentProfile };
  }

  // Empty Mode
  if (USE_EMPTY_DATA) {
    throw new Error("Profile editing is unavailable in Empty Mode.");
  }

  // API Mode
  throw new Error("Profile update API is not connected yet.");
};
