import { proxyToBackend } from "@/services/backendProxy";

export async function POST(request) {
  return proxyToBackend(request, "/assessments/publish", {
    method: "POST",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "assessment_published",
  });
}
