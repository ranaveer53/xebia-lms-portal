import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/batches/${id}`, {
    method: "GET",
    requireAuth: true,
  });
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/batches/${id}`, {
    method: "PATCH",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "batch_updated",
  });
}

export async function PUT(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/batches/${id}`, {
    method: "PATCH",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "batch_updated",
  });
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/batches/${id}`, {
    method: "DELETE",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "batch_updated",
  });
}
