import { baseApiUrl } from "@openimis/fe-core";

const TOKEN_KEY = "empanelment.applicant";

// The applicant session lives in the browser tab only (sessionStorage), never in a cookie.
export const getSession = () => {
  try {
    return JSON.parse(sessionStorage.getItem(TOKEN_KEY));
  } catch (e) {
    return null;
  }
};
export const setSession = (s) => {
  try {
    if (s) sessionStorage.setItem(TOKEN_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch (e) {
    /* storage can be blocked */
  }
};

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.status = status;
    this.body = body || {};
  }
}

// the public REST API of the empanelment portal
export async function api(path, { method = "GET", body, form, auth = true } = {}) {
  const headers = {};
  const session = getSession();
  if (auth && session?.token) headers.Authorization = `Applicant ${session.token}`;
  let payload;
  if (form) {
    payload = form; // the browser sets the multipart boundary
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(`${baseApiUrl}/empanelment/${path}`, { method, headers, body: payload });
  } catch (e) {
    throw new ApiError("The server cannot be reached. Please try again.", 0);
  }
  if (response.status === 204) return null;
  let data = null;
  try {
    data = await response.json();
  } catch (e) {
    /* not json */
  }
  if (response.status === 401 && auth) setSession(null);
  if (!response.ok) {
    const message =
      data?.error || (response.status === 429 ? "Too many attempts. Please wait a minute." : `Error ${response.status}`);
    throw new ApiError(message, response.status, data);
  }
  return data;
}

// the staff GraphQL API (IMIS login)
export async function staffGraphql(query, variables) {
  const response = await fetch(`${baseApiUrl}/graphql`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const data = await response.json();
  if (data.errors && data.errors.length) throw new Error(data.errors[0].message);
  return data.data;
}
