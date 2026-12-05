import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { id } = await params;
  return proxyToBackend(request, `/certificates/${id}`, {
    method: "GET",
    requireAuth: true,
  });
}
