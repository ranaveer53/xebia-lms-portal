import { proxyToBackend } from "@/services/backendProxy";

export async function PUT(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/classes/${id}`, {
    method: "PUT",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "class_updated",
  });
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/classes/${id}`, {
    method: "DELETE",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "class_updated",
  });
}
