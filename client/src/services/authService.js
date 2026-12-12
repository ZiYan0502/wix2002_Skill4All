import { apiRequest } from "./api";

export const login = ({ email, password }) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const register = ({ name, email, password, role }) =>
  apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password, role }),
  });

export const resendConfirmationEmail = (email) =>
  apiRequest("/auth/resend-confirmation", {
    method: "POST",
    body: JSON.stringify({ email }),
  });

export const getCurrentUser = () => apiRequest("/auth/me");
