import { proxyToBackend } from "@/services/backendProxy";

export async function POST(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/events/${id}/publish`, {
    method: "POST",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "event_published",
  });
}
