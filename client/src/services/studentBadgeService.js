
import {
  USE_MOCK_DATA,
  USE_EMPTY_DATA
} from "./config";

import {
  mockStudentBadges
} from "../data/student/studentBadgesMockData";

import {
  emptyStudentBadges
} from "../data/empty/emptyStudentData";


// ================= GET STUDENT BADGES =================

export const getStudentBadges = async () => {
  // Mock Mode
  if (USE_MOCK_DATA) {
    return [...mockStudentBadges];
  }

  // Empty Mode
  if (USE_EMPTY_DATA) {
    return [...emptyStudentBadges];
  }

  // API Mode
  throw new Error("Student badges API is not connected yet.");
};
