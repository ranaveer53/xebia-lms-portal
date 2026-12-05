import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function POST(request, { params }) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const url = new URL(request.url);
  if ((user.role || "").toLowerCase() === "learner" || !url.searchParams.get("userId")) {
    url.searchParams.set("userId", user.id);
  }
  const proxiedReq = new Request(url.toString(), {
    method: "POST",
    headers: request.headers,
  });

  return proxyToBackend(proxiedReq, `/events/${id}/register`, {
    method: "POST",
    requireAuth: true,
    eventType: "event_updated",
  });
}

export async function DELETE(request, { params }) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const url = new URL(request.url);
  if ((user.role || "").toLowerCase() === "learner" || !url.searchParams.get("userId")) {
    url.searchParams.set("userId", user.id);
  }
  const proxiedReq = new Request(url.toString(), {
    method: "DELETE",
    headers: request.headers,
  });

  return proxyToBackend(proxiedReq, `/events/${id}/register`, {
    method: "DELETE",
    requireAuth: true,
    eventType: "event_updated",
  });
}
