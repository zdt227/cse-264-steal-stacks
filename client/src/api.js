// Vite forwards relative API URLs to Express during development.
const API_URL = import.meta.env.DEV ? "" : (import.meta.env.VITE_API_URL || "");

// After login, the browser keeps the session cookie. Including it lets Express
// identify the account on later requests, such as reading bets or settling a market.
async function request(path, options) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // Pass the message to the form and keep the status for decisions like re-login.
    const error = new Error(data?.error || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  if (data === null) throw new Error("The API did not return JSON.");
  return data;
}

// Write requests send the form values to Express as JSON.
function post(path, body) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getMarkets() {
  return request("/api/markets");
}

export function getIncidentCounts() {
  return request("/api/incidents/counts");
}

export function login(username, password) {
  return post("/api/login", { username, password });
}

export function register(username, password) {
  return post("/api/register", { username, password });
}

export function logout() {
  return post("/api/logout", {});
}

export function getCurrentUser() {
  return request("/api/me");
}

export function getBets() {
  // Express uses the session to decide whose bets to return.
  return request("/api/bets");
}

export function placeBet(bet) {
  return post("/api/bets", bet);
}

export function createMarket(market) {
  return post("/api/admin/markets", market);
}

export function settleMarket(eventId) {
  return post(`/api/admin/markets/${encodeURIComponent(eventId)}/settle`, {});
}
