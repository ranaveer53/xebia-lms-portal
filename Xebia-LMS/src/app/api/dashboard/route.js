import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  if (!url.searchParams.get("role")) {
    url.searchParams.set("role", (user.role || "learner").toLowerCase());
  }
  if (!url.searchParams.get("userId")) {
    url.searchParams.set("userId", user.id);
  }
  const proxiedReq = new Request(url.toString(), {
    method: "GET",
    headers: request.headers,
  });

  return proxyToBackend(proxiedReq, "/dashboard", {
    method: "GET",
    requireAuth: true,
  });
}
