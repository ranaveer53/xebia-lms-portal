import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request) {
  return proxyToBackend(request, "/materials", {
    method: "GET",
    requireAuth: true,
  });
}

export async function POST(request) {
  return proxyToBackend(request, "/materials", {
    method: "POST",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "material_updated",
  });
}
