import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/submissions/${id}/scorecard`, {
    method: "GET",
    requireAuth: true,
  });
}
