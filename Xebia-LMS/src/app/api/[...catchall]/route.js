import { proxyToBackend, requireSession } from "@/services/backendProxy";

function resolveAllowedRoles(path, method) {
  const upper = method.toUpperCase();
  const clean = path.replace(/^\/+/, "").toLowerCase();

  if (clean.startsWith("admin/")) {
    return ["admin"];
  }
  if (clean.startsWith("analytics/")) {
    return ["admin", "teacher"];
  }
  if (clean.startsWith("iam/")) {
    return upper === "GET" ? ["admin", "teacher"] : ["admin"];
  }
  if (clean.startsWith("categories")) {
    return upper === "GET" ? null : ["admin"];
  }
  if (clean.startsWith("courses")) {
    if (upper === "GET") return null;
    if (clean.endsWith("/progress")) return ["admin", "teacher", "learner"];
    if (clean.includes("/assign-teacher")) return ["admin"];
    if (clean.includes("/enroll")) return ["admin", "teacher"];
    return ["admin", "teacher"];
  }
  if (clean.startsWith("modules") || clean.startsWith("submodules") || clean.startsWith("contents")) {
    return upper === "GET" ? null : ["admin", "teacher"];
  }
  if (clean.startsWith("assessments")) {
    if (clean === "assessments/results/all") return ["admin", "teacher"];
    return upper === "GET" ? null : ["admin", "teacher"];
  }
  if (clean.startsWith("notifications")) {
    return null;
  }

  return upper === "GET" ? null : ["admin", "teacher"];
}

async function handle(request, context, method) {
  const { catchall } = await context.params;
  const path = Array.isArray(catchall) ? catchall.join("/") : String(catchall || "");
  const clean = path.replace(/^\/+/, "").toLowerCase();

  // For learners querying personal results or assigned assessments, enforce their own email
  if (method === "GET" && (clean === "assessments/assigned" || clean === "assessments/results")) {
    const { user, errorResponse } = await requireSession();
    if (errorResponse) return errorResponse;
    if ((user.role || "").toLowerCase() === "learner" && user.email) {
      const url = new URL(request.url);
      url.searchParams.set("email", user.email);
      const proxiedReq = new Request(url.toString(), {
        method: "GET",
        headers: request.headers,
      });
      return proxyToBackend(proxiedReq, `/${path}`, {
        method: "GET",
        requireAuth: true,
      });
    }
  }

  return proxyToBackend(request, `/${path}`, {
    method,
    allowedRoles: resolveAllowedRoles(path, method),
    requireAuth: true,
  });
}

export async function GET(request, context) {
  return handle(request, context, "GET");
}

export async function POST(request, context) {
  return handle(request, context, "POST");
}

export async function PUT(request, context) {
  return handle(request, context, "PUT");
}

export async function PATCH(request, context) {
  return handle(request, context, "PATCH");
}

export async function DELETE(request, context) {
  return handle(request, context, "DELETE");
}
