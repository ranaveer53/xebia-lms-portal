import { NextResponse } from "next/server";
import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function POST(request, { params }) {
  const { user, errorResponse } = await requireSession(["admin", "teacher", "learner"]);
  if (errorResponse) return errorResponse;

  const { id } = await params;
  let body = {};
  try {
    body = await request.json();
  } catch (_) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const normalizedRole = (user.role || "learner").toLowerCase();
  const enforcedPayload = {
    ...body,
    learnerId: normalizedRole === "learner" ? user.id : body.learnerId || user.id,
    learnerName: normalizedRole === "learner" ? user.name : body.learnerName || user.name,
    learnerEmail: normalizedRole === "learner" ? user.email : body.learnerEmail || user.email,
    batch: normalizedRole === "learner" ? (user.batch || "Batch A") : body.batch || user.batch || "Batch A",
  };

  return proxyToBackend(request, `/assessments/${id}/submit`, {
    method: "POST",
    requireAuth: true,
    overrideBody: enforcedPayload,
    eventType: "submission_created",
  });
}
