
import {
  USE_MOCK_DATA,
  USE_EMPTY_DATA
} from "./config";

import {
  mockStudentHours
} from "../data/student/studentHoursMockData";

import {
  emptyStudentHours
} from "../data/empty/emptyStudentData";

// ================= GET VERIFIED HOURS =================

export const getStudentVerifiedHours = async () => {
  if (USE_MOCK_DATA) {
    return [...mockStudentHours];
  }

  if (USE_EMPTY_DATA) {
    return [...emptyStudentHours];
  }

  // Backend API will be connected later.
  throw new Error(
    "Student verified hours API is not connected yet."
  );
};
