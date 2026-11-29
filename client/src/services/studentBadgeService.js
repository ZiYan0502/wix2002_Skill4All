import { apiRequest } from "./api";

// ================= GET STUDENT BADGES =================

export const getStudentBadges = async () => {
  return apiRequest("/student/badges");
};