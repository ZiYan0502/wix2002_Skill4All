import { apiRequest } from "./api";
import { USE_MOCK_DATA } from "./config";

const mockFriends = [
  { id: 1, name: "Alex Tan", email: "alex@siswa.um.edu.my", hours: 12, badges: 5 },
  { id: 2, name: "Sarah Lee", email: "sarah@siswa.um.edu.my", hours: 10, badges: 4 },
  { id: 3, name: "Jason Lim", email: "jason@siswa.um.edu.my", hours: 8, badges: 3 },
  { id: 4, name: "Emily Wong", email: "emily@siswa.um.edu.my", hours: 8, badges: 3 },
  { id: 5, name: "Daniel Tan", email: "daniel@siswa.um.edu.my", hours: 7, badges: 2 },
];

export const getStudentFriends = async () => {
  if (USE_MOCK_DATA) {
    return mockFriends;
  }

  return apiRequest("/students/me/friends");
};