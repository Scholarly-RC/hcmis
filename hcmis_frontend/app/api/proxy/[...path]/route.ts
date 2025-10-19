import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

async function forwardToDjango(req: Request, path: string[]) {
  const apiBase = process.env.DJANGO_API_URL!;
  const url = new URL(req.url);
  const target = `${apiBase}/api/v1/${path.join("/")}${url.search}`;
  const method = req.method;

   const access = (await cookies()).get("access_token")?.value;
  const headers = new Headers(req.headers);
  headers.set("host", new URL(apiBase).host); // avoid host mismatch
  if (access) headers.set("Authorization", `Bearer ${access}`);

  // Reconstruct body for non-GET/HEAD
  const init: RequestInit = { method, headers };
  if (!["GET", "HEAD"].includes(method)) {
    const contentType = headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      init.body = await req.text();
    } else if (contentType.includes("multipart/form-data")) {
      // Streaming form-data: re-use the original request body
      init.body = req.body as any;
    } else {
      init.body = await req.arrayBuffer();
    }
  }

  return fetch(target, init);
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return handle(req, path);
}
export async function POST(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return handle(req, path);
}
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return handle(req, path);
}
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return handle(req, path);
}
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return handle(req, path);
}

async function handle(req: Request, path: string[]) {
  let res = await forwardToDjango(req, path);

  if (res.status !== 401) {
    return toNextResponse(res);
  }

  // Try refresh on 401
  const refreshAttempt = await fetch(
    new URL("/api/auth/refresh", process.env.NEXT_PUBLIC_APP_URL).toString(),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
  );

  if (!refreshAttempt.ok) {
    // Bubble original 401
    return toNextResponse(res);
  }

  // Retry once after refresh
  res = await forwardToDjango(req, path);
  return toNextResponse(res);
}

async function toNextResponse(res: Response) {
  const body = await res.arrayBuffer();
  const nextRes = new NextResponse(body, {
    status: res.status,
    headers: res.headers,
  });
  return nextRes;
}
