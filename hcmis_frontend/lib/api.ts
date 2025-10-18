"use client";

import { getSession } from "next-auth/react";

export async function authenticatedFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  // Trigger session refresh if needed
  const session = await getSession();

  if (!session?.accessToken) {
    window.location.href = "/login";
    throw new Error("No access token");
  }

  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${session.accessToken}`,
    },
  });
}
