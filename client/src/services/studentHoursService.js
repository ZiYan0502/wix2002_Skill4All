import { apiRequest } from "./api";

export const getStudentVerifiedHours = async () => {
  return apiRequest("/student/verified-hours");
};