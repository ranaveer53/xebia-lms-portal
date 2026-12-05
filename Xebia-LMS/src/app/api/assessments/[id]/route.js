import { NextResponse } from "next/server";
import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const res = await proxyToBackend(request, `/assessments/${id}`, {
    method: "GET",
    requireAuth: true,
  });

  if ((user.role || "").toLowerCase() === "learner" && res.ok) {
    try {
      const cloned = res.clone();
      const data = await cloned.json();
      if ((data?.status || "").toLowerCase() !== "published") {
        return NextResponse.json(
          { error: "Forbidden: This assessment is not yet published" },
          { status: 403 }
        );
      }
    } catch (_) {}
  }

  return res;
}

export async function PUT(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/assessments/${id}`, {
    method: "PUT",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "assessment_updated",
  });
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  let body = {};
  try {
    body = await request.json();
  } catch (_) {}

  if (!body || Object.keys(body).length === 0 || (body.status === "published" && Object.keys(body).length <= 2)) {
    return proxyToBackend(request, `/assessments/${id}/publish`, {
      method: "PATCH",
      allowedRoles: ["admin", "teacher"],
      requireAuth: true,
      overrideBody: {},
      eventType: "assessment_published",
    });
  }

  return proxyToBackend(request, `/assessments/${id}`, {
    method: "PUT",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    overrideBody: body,
    eventType: "assessment_updated",
  });
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/assessments/${id}`, {
    method: "DELETE",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "assessment_updated",
  });
}
