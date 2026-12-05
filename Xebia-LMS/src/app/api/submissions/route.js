import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  if ((user.role || "").toLowerCase() === "learner") {
    url.searchParams.set("learnerId", user.id);
  }
  const proxiedReq = new Request(url.toString(), {
    method: "GET",
    headers: request.headers,
  });

  return proxyToBackend(proxiedReq, "/submissions", {
    method: "GET",
    requireAuth: true,
  });
}

export async function POST(request) {
  const { user, errorResponse } = await requireSession(["admin", "teacher", "learner"]);
  if (errorResponse) return errorResponse;

  let body = {};
  try {
    body = await request.json();
  } catch (_) {}

  const role = (user.role || "learner").toLowerCase();
  const payload = {
    ...body,
    learnerId: role === "learner" ? user.id : body.learnerId || user.id,
    learnerName: role === "learner" ? user.name : body.learnerName || user.name,
    learnerEmail: role === "learner" ? user.email : body.learnerEmail || user.email,
    batch: role === "learner" ? user.batch || "Batch A" : body.batch || user.batch || "Batch A",
  };

  return proxyToBackend(request, "/submissions", {
    method: "POST",
    requireAuth: true,
    overrideBody: payload,
    eventType: "submission_created",
  });
}
