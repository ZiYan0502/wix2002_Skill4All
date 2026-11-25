
export const emptyStudentProfile = {
  studentId: "",
  username: "",
  fullName: "",
  email: "",
  matricNo: "",
  phone: "",
  faculty: "",
  profilePic: null,
};

export const emptyStudentDashboard = {
  profile: emptyStudentProfile,

  volunteer: {
    progress: 0,
    totalHours: 0,
    ongoingProgramme: null,
    organization: null,
    completedCount: 0,
    hoursByMonth: [],
    records: [],
  },

  learning: {
    progress: 0,
    totalHours: 0,
    ongoingProgramme: null,
    organization: null,
    completedCount: 0,
    hoursByMonth: [],
    records: [],
  },
};

export const emptyStudentFriends = [];

export const emptyStudentProgrammes = [];

export const emptyStudentBadges = [];

export const emptyStudentHours = [];
