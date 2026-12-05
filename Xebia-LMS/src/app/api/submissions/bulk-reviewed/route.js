import { proxyToBackend } from "@/services/backendProxy";

export async function POST(request) {
  return proxyToBackend(request, "/submissions/bulk-reviewed", {
    method: "POST",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "submission_graded",
  });
}
