import { apiRequest } from "./api";

// ================= GET STUDENT PROGRAMMES =================
export const getStudentProgrammes = async () => {
  return apiRequest("/student-programmes");
};

// ================= GET PROGRAMME DETAILS =================
export const getStudentProgrammeDetails = async (programmeId) => {
  return apiRequest(`/student-programmes/${programmeId}`);
};

// ================= JOIN PROGRAMME =================
export const joinStudentProgramme = async (programmeId) => {
  return apiRequest(`/student/programmes/${programmeId}/join`, {
    method: "POST",
  });
};