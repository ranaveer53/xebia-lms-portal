import { proxyToBackend } from "@/services/backendProxy";

export async function POST(request) {
  return proxyToBackend(request, "/uploads", {
    method: "POST",
    requireAuth: true,
    isMultipart: true,
    eventType: "material_updated",
  });
}
