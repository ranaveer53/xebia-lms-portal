import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request) {
  return proxyToBackend(request, "/events/admin", {
    method: "GET",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
  });
}
