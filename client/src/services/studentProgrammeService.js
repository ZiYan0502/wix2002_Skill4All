import { apiRequest } from "./api";

// ================= NORMALIZE PROGRAMME DATA =================

const normalizeProgramme = (programme) => {
  return {
    ...programme,
    source: programme.source || "programmes",

    name: programme.name ?? programme.title ?? "",

    hours: programme.hoursReward ?? programme.hours ?? null,

    ngoName: programme.organization ?? programme.ngoName ?? "",

    ngoLogo: programme.ngoLogo ?? null,

    imageUrl: programme.imageUrl || programme.image || "",
  };
};

// ================= GET STUDENT PROGRAMMES =================

export const getStudentProgrammes = async () => {
  const [programmes, eventResponse] = await Promise.all([
    apiRequest("/student-programmes"),
    apiRequest("/events"),
  ]);

  const legacyProgrammes = Array.isArray(programmes)
    ? programmes.map((programme) => normalizeProgramme({
        ...programme,
        source: "programmes",
      }))
    : [];
  const events = (eventResponse.data || []).map((event) => normalizeProgramme({
    ...event,
    source: "events",
    title: event.title,
    category: event.event_type === "LEARNING" ? "Learning" : "Volunteer",
    hoursReward: event.event_type === "LEARNING"
      ? event.learning_hours
      : event.volunteer_hours,
    imageUrl: event.image_url || "",
    date: event.event_date,
    time: event.event_time || "",
    location: event.location || "",
    slots: event.slots,
    joinedCount: event.joined_count,
    pic_email: event.pic_email,
    pic_phone: event.pic_phone,
  }));

  return [...legacyProgrammes, ...events];
};

// ================= GET PROGRAMME DETAILS =================

export const getStudentProgrammeDetails = async (programmeId) => {
  const isEventId = String(programmeId).includes("-");
  const response = await apiRequest(
    isEventId ? `/events/${programmeId}` : `/student-programmes/${programmeId}`
  );
  const data = isEventId
    ? {
        ...response.data,
        source: "events",
        category: response.data.event_type === "LEARNING" ? "Learning" : "Volunteer",
        hoursReward: response.data.event_type === "LEARNING"
          ? response.data.learning_hours
          : response.data.volunteer_hours,
        imageUrl: response.data.image_url || "",
        date: response.data.event_date,
        time: response.data.event_time || "",
        location: response.data.location || "",
        slots: response.data.slots,
        joinedCount: response.data.joined_count,
        pic_email: response.data.pic_email,
        pic_phone: response.data.pic_phone,
      }
    : response;

  return data ? normalizeProgramme(data) : null;
};

// ================= JOIN PROGRAMME =================

export const joinStudentProgramme = async (programmeId, programme) => {
  if (programme?.source === "events") {
    const auth = await apiRequest("/auth/me");
    return apiRequest(`/events/${programmeId}/join`, {
      method: "POST",
      body: JSON.stringify({ profile: auth.user?.profile }),
    });
  }

  return apiRequest(
    `/student/programmes/${programmeId}/join`,
    {
      method: "POST",
    }
  );
};