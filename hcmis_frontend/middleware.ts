import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const isAuthPage = req.nextUrl.pathname.startsWith("/login");
  const hasAccess = Boolean(req.cookies.get("access_token"));

  if (isAuthPage && hasAccess) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  const isApi = req.nextUrl.pathname.startsWith("/api/");
  const isPublic =
    isAuthPage ||
    isApi ||
    req.nextUrl.pathname.startsWith("/_next") ||
    req.nextUrl.pathname.startsWith("/favicon");

  if (!isPublic && !hasAccess) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }

  // Protect root route: if no access and hitting '/', redirect to login
  if (req.nextUrl.pathname === "/" && !hasAccess) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|favicon.ico).*)"],
};
