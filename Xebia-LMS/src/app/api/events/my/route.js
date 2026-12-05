import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  if ((user.role || "").toLowerCase() === "learner" || !url.searchParams.get("userId")) {
    url.searchParams.set("userId", user.id);
  }
  const proxiedReq = new Request(url.toString(), {
    method: "GET",
    headers: request.headers,
  });

  return proxyToBackend(proxiedReq, "/events/my", {
    method: "GET",
    requireAuth: true,
  });
}
