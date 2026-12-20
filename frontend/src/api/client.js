const API_BASE = (
  import.meta.env.VITE_API_URL ||
  "/api"
).replace(/\/+$/, "");

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  new URL(API_BASE, window.location.origin).origin;

export function formatPKR(amount) {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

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

export function getToken() {
  return localStorage.getItem("ms_token");
}

export function setToken(token) {
  if (token) {
    localStorage.setItem("ms_token", token);
  } else {
    localStorage.removeItem("ms_token");
  }
}

export async function apiFetch(path, options = {}) {
  const token = getToken();

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const headers = {
    ...(!isFormData && options.body !== undefined
      ? { "Content-Type": "application/json" }
      : {}),
    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),
    ...(options.headers || {}),
  };

  const requestPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const url = `${API_BASE}${requestPath}`;

  console.log("API Request:", url);

  let res;

  try {
    res = await fetch(url, {
      ...options,
      headers,
      body:
        options.body !== undefined &&
        !isFormData &&
        typeof options.body !== "string"
          ? JSON.stringify(options.body)
          : options.body,
    });
  } catch (error) {
    console.error("API connection error:", error);

    throw new Error(
      `Cannot reach backend at ${url}. Check your API URL, network, and CORS settings.`
    );
  }

  const contentType =
    res.headers.get("content-type") || "";

  if (contentType.includes("text/csv")) {
    const csv = await res.text();

    if (!res.ok) {
      throw new Error(`CSV download failed (${res.status})`);
    }

    return csv;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data.message || `Request failed (${res.status}) at ${url}`
    );
  }

  return data;
}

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
