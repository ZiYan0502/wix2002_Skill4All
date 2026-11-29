import { apiRequest } from "./api";

export const getStudentProfile = async () => {
  return apiRequest("/student/profile");
};

export const getStudentDashboardData = async () => {
  return apiRequest("/student/dashboard");
};

export const updateStudentProfile = async (updatedData) => {
  return apiRequest("/student/profile", {
    method: "PUT",
    body: JSON.stringify(updatedData),
  });
};