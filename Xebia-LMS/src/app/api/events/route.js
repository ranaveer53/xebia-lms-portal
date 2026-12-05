import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  if ((user.role || "").toLowerCase() === "learner") {
    url.searchParams.set("role", "learner");
    if (user.batch && !url.searchParams.get("batch")) {
      url.searchParams.set("batch", user.batch);
    }
  }
  const proxiedReq = new Request(url.toString(), {
    method: "GET",
    headers: request.headers,
  });

  return proxyToBackend(proxiedReq, "/events", {
    method: "GET",
    requireAuth: true,
  });
}

export async function POST(request) {
  const { user, errorResponse } = await requireSession(["admin", "teacher"]);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  if (!url.searchParams.get("userId")) {
    url.searchParams.set("userId", user.id);
  }
  const proxiedReq = new Request(url.toString(), {
    method: "POST",
    headers: request.headers,
    body: await request.text(),
  });

  return proxyToBackend(proxiedReq, "/events", {
    method: "POST",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "event_updated",
  });
}
