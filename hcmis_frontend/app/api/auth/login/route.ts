import { NextResponse } from "next/server";

type LoginBody = { username: string; password: string };

export async function POST(req: Request) {
  const { username, password } = (await req.json()) as LoginBody;
  if (!username || !password) {
    return NextResponse.json(
      { detail: "Missing credentials" },
      { status: 400 },
    );
  }

  const apiURL = process.env.DJANGO_API_URL!;
  const res = await fetch(`${apiURL}/api/v1/auth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return NextResponse.json(err, { status: 401 });
  }

  const data = (await res.json()) as { access: string; refresh: string };

  const response = NextResponse.json({ ok: true });
  const secure = process.env.NODE_ENV === "production";

  response.cookies.set({
    name: "access_token",
    value: data.access,
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15, // 15 minutes
  });

  response.cookies.set({
    name: "refresh_token",
    value: data.refresh,
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  // Optional UX helper cookie (non-HttpOnly) just to toggle UI state
  response.cookies.set({
    name: "logged_in",
    value: "true",
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15,
  });

  return response;
}
