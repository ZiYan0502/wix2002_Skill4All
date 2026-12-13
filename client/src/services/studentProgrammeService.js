import { apiRequest } from "./api";

// ================= NORMALIZE PROGRAMME DATA =================

const normalizeProgramme = (programme) => {
  return {
    ...programme,

    name: programme.name ?? programme.title ?? "",

    hours: programme.hoursReward ?? programme.hours ?? null,

    ngoName: programme.organization ?? programme.ngoName ?? "",

    ngoLogo: programme.ngoLogo ?? null,

    imageUrl: programme.imageUrl || programme.image || "",
  };
};

// ================= GET STUDENT PROGRAMMES =================

export const getStudentProgrammes = async () => {
  const data = await apiRequest("/student-programmes");

  return Array.isArray(data)
    ? data.map(normalizeProgramme)
    : [];
};

// ================= GET PROGRAMME DETAILS =================

export const getStudentProgrammeDetails = async (programmeId) => {
  const data = await apiRequest(
    `/student-programmes/${programmeId}`
  );

  return data ? normalizeProgramme(data) : null;
};

// ================= JOIN PROGRAMME =================

export const joinStudentProgramme = async (programmeId) => {
  return apiRequest(
    `/student/programmes/${programmeId}/join`,
    {
      method: "POST",
    }
  );
};