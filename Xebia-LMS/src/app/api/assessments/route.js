import { NextResponse } from "next/server";
import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  if ((user.role || "").toLowerCase() === "learner") {
    url.searchParams.set("role", "learner");
  }
  const proxiedReq = new Request(url.toString(), {
    method: "GET",
    headers: request.headers,
  });

  return proxyToBackend(proxiedReq, "/assessments", {
    method: "GET",
    requireAuth: true,
  });
}

export async function POST(request) {
  return proxyToBackend(request, "/assessments", {
    method: "POST",
    allowedRoles: ["admin", "teacher"],
    requireAuth: true,
    eventType: "assessment_updated",
  });
}
