import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/submissions/${id}`, {
    method: "GET",
    requireAuth: true,
  });
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  let body = {};
  try {
    body = await request.json();
  } catch (_) {}

  return proxyToBackend(request, `/submissions/${id}/grade`, {
    method: "PATCH",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    overrideBody: {
      marks: body.marks ?? body.marksObtained ?? 0,
      feedback: body.feedback ?? "",
    },
    eventType: "submission_graded",
  });
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/submissions/${id}`, {
    method: "DELETE",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "submission_updated",
  });
}
