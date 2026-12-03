const ELEVENLABS_API_URL = "https://api.elevenlabs.io";

export function elevenLabsFetch(path: string, apiKey: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set("xi-api-key", apiKey);

  return fetch(ELEVENLABS_API_URL + path, {
    ...options,
    headers,
    cache: "no-store",
    redirect: "error",
  });
}
