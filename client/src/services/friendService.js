import { apiRequest } from "./api";

// ================= GET STUDENT FRIENDS =================

export const getStudentFriends = async () => {
  return apiRequest("/student/friends");
};