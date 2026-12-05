import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/events/${id}`, {
    method: "GET",
    requireAuth: true,
  });
}

export async function PUT(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/events/${id}`, {
    method: "PUT",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "event_updated",
  });
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/events/${id}`, {
    method: "DELETE",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "event_updated",
  });
}
