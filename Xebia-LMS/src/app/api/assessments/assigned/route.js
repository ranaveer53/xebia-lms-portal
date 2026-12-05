import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  if ((user.role || "").toLowerCase() === "learner" && user.email) {
    url.searchParams.set("email", user.email);
  }
  const proxiedReq = new Request(url.toString(), {
    method: "GET",
    headers: request.headers,
  });

  return proxyToBackend(proxiedReq, "/assessments/assigned", {
    method: "GET",
    requireAuth: true,
  });
}
