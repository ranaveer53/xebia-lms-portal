import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request) {
  return proxyToBackend(request, "/assessments/results/all", {
    method: "GET",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
  });
}
