import { proxyToBackend } from "@/services/backendProxy";

export async function POST(request) {
  return proxyToBackend(request, "/certificates/generate", {
    method: "POST",
    requireAuth: true,
    eventType: "certificate_updated",
  });
}
