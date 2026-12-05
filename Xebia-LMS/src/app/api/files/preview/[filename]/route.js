import { proxyToBackend } from "@/services/backendProxy";

export async function GET(request, { params }) {
  const { filename } = await params;
  return proxyToBackend(request, `/files/preview/${encodeURIComponent(filename)}`, {
    method: "GET",
    requireAuth: true,
  });
}
