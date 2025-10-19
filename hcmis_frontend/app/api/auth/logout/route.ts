import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  const refresh = (await cookies()).get("refresh_token")?.value;
  const apiURL = process.env.DJANGO_API_URL!;

  // Try to blacklist the refresh token (best-effort)
  if (refresh) {
    await fetch(`${apiURL}/api/v1/auth/token/blacklist/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    }).catch(() => {});
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete("access_token");
  response.cookies.delete("refresh_token");
  response.cookies.set({
    name: "logged_in",
    value: "false",
    httpOnly: false,
    path: "/",
  });
  return response;
}
