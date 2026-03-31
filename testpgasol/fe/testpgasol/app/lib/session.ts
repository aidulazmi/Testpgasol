export type Role = "Admin" | "User" | null;

const TOKEN_KEY = "pgasol_token";
const ROLE_KEY = "pgasol_role";

export type Session = { token: string | null; role: Role };

export const getSession = (): Session => {
  if (typeof window === "undefined") return { token: null, role: null };
  const token = localStorage.getItem(TOKEN_KEY);
  const role = (localStorage.getItem(ROLE_KEY) as Role) || null;
  return { token, role };
};

export const setSession = (token: string, role: Role) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  if (role) {
    localStorage.setItem(ROLE_KEY, role);
  }
};

export const clearSession = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
};
