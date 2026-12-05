import { NextResponse } from "next/server";
import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const { studentId } = await params;
  if ((user.role || "").toLowerCase() === "learner" && studentId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return proxyToBackend(request, `/certificates/student/${studentId}`, {
    method: "GET",
    requireAuth: true,
  });
}
