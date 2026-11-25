
import { apiRequest } from "./api";
import { USE_MOCK_DATA } from "./config";

export const getStudentProgrammes = async () => {
  if (USE_MOCK_DATA) {
    return [];
  }

  return apiRequest("/student-programmes");
};

export const getStudentProgrammeDetails = async (programmeId) => {
  if (USE_MOCK_DATA) {
    return null;
  }

  return apiRequest(`/student-programmes/${programmeId}`);
};
