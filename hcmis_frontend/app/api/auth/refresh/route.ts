import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  const refresh = (await cookies()).get("refresh_token")?.value;
  if (!refresh) {
    return NextResponse.json(
      { detail: "Missing refresh token" },
      { status: 401 },
    );
  }

  const apiURL = process.env.DJANGO_API_URL!;
  const res = await fetch(`${apiURL}/api/v1/auth/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    // Clear cookies on failed refresh
    const response = NextResponse.json(err, { status: 401 });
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

  // With rotation enabled, Django returns a new refresh as well.
  const data = (await res.json()) as { access: string; refresh?: string };

  const response = NextResponse.json({ ok: true });
  const secure = process.env.NODE_ENV === "production";

  response.cookies.set({
    name: "access_token",
    value: data.access,
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15,
  });

  if (data.refresh) {
    response.cookies.set({
      name: "refresh_token",
      value: data.refresh,
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  response.cookies.set({
    name: "logged_in",
    value: "true",
    httpOnly: false,
    path: "/",
  });

  return response;
}
