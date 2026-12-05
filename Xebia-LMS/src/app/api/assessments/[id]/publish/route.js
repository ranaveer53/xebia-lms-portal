import { proxyToBackend } from "@/services/backendProxy";

export async function PATCH(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/assessments/${id}/publish`, {
    method: "PATCH",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "assessment_published",
  });
}
