
import { apiRequest } from "./api";

import {
  USE_MOCK_DATA,
  USE_EMPTY_DATA
} from "./config";

import {
  mockFriends
} from "../data/student/studentFriendsMockData";

import {
  emptyStudentFriends
} from "../data/empty/emptyStudentData";


// ================= GET STUDENT FRIENDS =================

export const getStudentFriends = async () => {
  // Mock Mode
  if (USE_MOCK_DATA) {
    return [...mockFriends];
  }

  // Empty Mode
  if (USE_EMPTY_DATA) {
    return [...emptyStudentFriends];
  }

  // API Mode
  return apiRequest("/students/me/friends");
};
