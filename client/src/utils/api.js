export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function apiRequest(path, options = {}) {
  const mergedOptions = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  };

  console.log("API Request:", {
    method: mergedOptions.method || "GET",
    url: `${API_BASE_URL}${path}`,
    headers: mergedOptions.headers,
    bodyPreview: mergedOptions.body ? mergedOptions.body.substring(0, 100) + "..." : null
  });

  const response = await fetch(`${API_BASE_URL}${path}`, mergedOptions);

  console.log("API Response status:", response.status);

  let payload = null;
  try {
    payload = await response.json();
  } catch (error) {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.message || "Something went wrong";
    throw new Error(message);
  }

  return payload;
}
