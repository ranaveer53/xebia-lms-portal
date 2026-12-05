import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/events/${id}/registrations`, {
    method: "GET",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
  });
}
