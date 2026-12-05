import { proxyToBackend } from "@/services/backendProxy";

export async function POST(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/assessments/${id}/unassign`, {
    method: "POST",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "assessment_updated",
  });
}
