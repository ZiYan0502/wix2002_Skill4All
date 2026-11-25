
import { apiRequest } from "./api";
import { USE_MOCK_DATA } from "./config";

import {
  mockStudentData
} from "../data/student/studentDashboardMockData";

// Get current student's dashboard information
export const getStudentDashboardData = async () => {

  if (USE_MOCK_DATA) {
    return mockStudentData;
  }

  const [profile, volunteer, learning] = await Promise.all([
    apiRequest("/students/me"),
    apiRequest("/students/me/volunteering"),
    apiRequest("/students/me/learning"),
  ]);

  return {
    profile,
    volunteer,
    learning,
  };
};
