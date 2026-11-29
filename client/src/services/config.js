
// Mock and empty modes are explicit development options; API mode is the default.

export const DATA_MODE =
  import.meta.env.VITE_DATA_MODE || "api";

export const USE_MOCK_DATA = DATA_MODE === "mock";

export const USE_EMPTY_DATA = DATA_MODE === "empty";

export const USE_API_DATA = DATA_MODE === "api";
