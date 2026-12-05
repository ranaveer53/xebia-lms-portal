import { proxyToBackend, requireSession } from "@/services/backendProxy";

export async function GET(request) {
  const { user, errorResponse } = await requireSession();
  if (errorResponse) return errorResponse;

  return proxyToBackend(request, `/certificates/student/${user.id}`, {
    method: "GET",
    requireAuth: true,
  });
}
