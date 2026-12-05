import { proxyToBackend } from "@/services/backendProxy";

export async function DELETE(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/materials/${id}`, {
    method: "DELETE",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "material_updated",
  });
}
