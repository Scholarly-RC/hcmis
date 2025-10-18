"use client";

export async function authenticatedFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  // Since we use proxy routes, just fetch to the relative URL
  // The proxy handles authentication server-side
  return fetch(url, options);
}
