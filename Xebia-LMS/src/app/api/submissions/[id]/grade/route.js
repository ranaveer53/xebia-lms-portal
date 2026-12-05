import { proxyToBackend } from "@/services/backendProxy";

export async function PATCH(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/submissions/${id}/grade`, {
    method: "PATCH",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "submission_graded",
  });
}
