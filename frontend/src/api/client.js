
const API_BASE = (
  import.meta.env.VITE_API_URL || "/api"
).replace(/\/+$/, "");

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  new URL(API_BASE, window.location.origin).origin;

/**
 * Convert relative asset paths into absolute URLs.
 */
export function assetUrl(path) {
  if (
    !path ||
    /^(?:[a-z]+:)?\/\//i.test(path) ||
    path.startsWith("data:")
  ) {
    return path;
  }

  const baseOrigin = new URL(
    API_BASE,
    window.location.origin
  ).origin;

  return new URL(path, baseOrigin).toString();
}

/**
 * Get authentication token.
 */
export function getToken() {
  return localStorage.getItem("ms_token");
}

/**
 * Save or remove authentication token.
 */
export function setToken(token) {
  if (token) {
    localStorage.setItem("ms_token", token);
  } else {
    localStorage.removeItem("ms_token");
  }
}

/**
 * Common API request function.
 */
export async function apiFetch(path, options = {}) {
  const token = getToken();

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const headers = {
    ...(!isFormData &&
    options.body !== undefined
      ? { "Content-Type": "application/json" }
      : {}),
    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),
    ...(options.headers || {}),
  };

  // Prevent duplicate slashes.
  const requestPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const url = `${API_BASE}${requestPath}`;

  let res;

  try {
    res = await fetch(url, {
      ...options,
      headers,
      body:
        options.body &&
        !isFormData &&
        typeof options.body !== "string"
          ? JSON.stringify(options.body)
          : options.body,
    });
  } catch (error) {
    console.error("API connection error:", error);

    throw new Error(
      "Unable to connect to the backend. Check your API URL and internet connection."
    );
  }

  const contentType =
    res.headers.get("content-type") || "";

  if (contentType.includes("text/csv")) {
    const csv = await res.text();

    if (!res.ok) {
      throw new Error("Failed to download report");
    }

    return csv;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg =
      data.details && Array.isArray(data.details)
        ? `${data.message}: ${data.details
            .map((d) => d.message)
            .join(", ")}`
        : data.message || `Request failed (${res.status})`;

    throw new Error(msg);
  }

  return data;
}

/**
 * Download CSV reports.
 */
export async function downloadCsvReport(path, filename) {
  const csv = await apiFetch(path);

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;

  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}
