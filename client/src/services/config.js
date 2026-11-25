
// mock = use Mock Data
// empty = Empty Data
// api = use Backend API

export const DATA_MODE =
  import.meta.env.VITE_DATA_MODE || "mock";

export const USE_MOCK_DATA = DATA_MODE === "mock";

export const USE_EMPTY_DATA = DATA_MODE === "empty";

export const USE_API_DATA = DATA_MODE === "api";
