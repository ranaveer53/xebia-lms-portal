import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, getSpringApiUrl } from "@/lib/authOptions";
import { publishRealtimeEvent } from "@/services/realtimeBus";

export async function requireSession(allowedRoles = null) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return {
      session: null,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized: Please sign in to continue" },
        { status: 401 }
      ),
    };
  }

  const userRole = (session.user.role || "learner").toLowerCase();
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const normalized = allowedRoles.map((r) => r.toLowerCase());
    if (!normalized.includes(userRole)) {
      return {
        session,
        user: session.user,
        errorResponse: NextResponse.json(
          { error: "Forbidden: You do not have permission for this action" },
          { status: 403 }
        ),
      };
    }
  }

  return { session, user: session.user, errorResponse: null };
}

function inferEventType(targetPath, method) {
  const clean = targetPath.replace(/^\/+/, "").toLowerCase();
  const verb = (method || "GET").toUpperCase();
  if (clean.startsWith("courses")) return "course_updated";
  if (clean.startsWith("categories")) return "category_updated";
  if (clean.startsWith("modules") || clean.startsWith("submodules") || clean.startsWith("contents")) {
    return "curriculum_updated";
  }
  if (clean.startsWith("assessments")) return "assessment_updated";
  if (clean.startsWith("submissions")) return "submission_updated";
  if (clean.startsWith("events")) return "event_updated";
  if (clean.startsWith("batches")) return "batch_updated";
  if (clean.startsWith("classes")) return "class_updated";
  if (clean.startsWith("materials")) return "material_updated";
  if (clean.startsWith("certificates")) return "certificate_updated";
  if (clean.startsWith("iam")) return "user_updated";
  if (clean.startsWith("notifications")) return "notification_updated";
  if (clean.startsWith("admin")) return "admin_updated";
  return `entity_${verb.toLowerCase()}`;
}

export async function proxyToBackend(
  request,
  targetPath,
  {
    method = null,
    allowedRoles = null,
    requireAuth = true,
    eventType = null,
    overrideBody = null,
    timeoutMs = 15000,
    isMultipart = false,
  } = {}
) {
  let session = null;
  if (requireAuth) {
    const authResult = await requireSession(allowedRoles);
    if (authResult.errorResponse) return authResult.errorResponse;
    session = authResult.session;
  } else {
    session = await getServerSession(authOptions);
  }

  const reqMethod = (method || request?.method || "GET").toUpperCase();
  const cleanPath = targetPath.startsWith("/") ? targetPath : `/${targetPath}`;
  const reqUrl = request?.url ? new URL(request.url) : null;
  const search = reqUrl ? reqUrl.search : "";
  const upstreamUrl = `${getSpringApiUrl()}${cleanPath}${search}`;

  const headers = {};
  if (session?.user) {
    headers["X-User-Id"] = String(session.user.id || "");
    headers["X-User-Role"] = String(session.user.role || "learner");
    headers["X-User-Email"] = String(session.user.email || "");
    headers["X-User-Name"] = String(session.user.name || "");
    if (session.accessToken) {
      headers["Authorization"] = `Bearer ${session.accessToken}`;
    }
  }

  let body;
  if (reqMethod !== "GET" && reqMethod !== "HEAD") {
    if (overrideBody !== null && overrideBody !== undefined) {
      headers["Content-Type"] = "application/json";
      body = typeof overrideBody === "string" ? overrideBody : JSON.stringify(overrideBody);
    } else if (isMultipart && request) {
      const formData = await request.formData();
      body = formData;
    } else if (request) {
      const contentType = request.headers.get("content-type") || "";
      if (contentType.includes("multipart/form-data")) {
        body = await request.formData();
      } else {
        const textBody = await request.text();
        if (textBody) {
          headers["Content-Type"] = contentType || "application/json";
          body = textBody;
        }
      }
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let upstreamRes;
  try {
    upstreamRes = await fetch(upstreamUrl, {
      method: reqMethod,
      headers,
      body,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (err) {
    clearTimeout(timer);
    return NextResponse.json(
      {
        error: "Backend service unavailable",
        message: "Unable to connect to the Xebia LMS Spring Boot backend and database. Ensure port 8080 is running.",
        details: err?.message || "Connection refused",
      },
      { status: 503 }
    );
  }
  clearTimeout(timer);

  const responseContentType = upstreamRes.headers.get("content-type") || "";
  const contentDisposition = upstreamRes.headers.get("content-disposition");

  if (
    upstreamRes.ok &&
    reqMethod !== "GET" &&
    reqMethod !== "HEAD" &&
    !cleanPath.startsWith("/auth/") &&
    !cleanPath.startsWith("/notifications/")
  ) {
    publishRealtimeEvent(eventType || inferEventType(cleanPath, reqMethod), {
      path: cleanPath,
      method: reqMethod,
      actorId: session?.user?.id || null,
      actorRole: session?.user?.role || null,
    });
  }

  if (
    responseContentType.includes("application/pdf") ||
    responseContentType.includes("application/octet-stream") ||
    responseContentType.startsWith("image/") ||
    contentDisposition
  ) {
    const buffer = await upstreamRes.arrayBuffer();
    const outHeaders = new Headers();
    if (responseContentType) outHeaders.set("Content-Type", responseContentType);
    if (contentDisposition) outHeaders.set("Content-Disposition", contentDisposition);
    const contentLength = upstreamRes.headers.get("content-length");
    if (contentLength) outHeaders.set("Content-Length", contentLength);
    return new Response(buffer, {
      status: upstreamRes.status,
      headers: outHeaders,
    });
  }

  const text = await upstreamRes.text();
  if (!text) {
    if (upstreamRes.status >= 200 && upstreamRes.status < 300) {
      return NextResponse.json({ success: true }, { status: upstreamRes.status });
    }
    return NextResponse.json({ error: "Empty error response from backend" }, { status: upstreamRes.status });
  }

  try {
    const json = JSON.parse(text);
    return NextResponse.json(json, { status: upstreamRes.status });
  } catch (_) {
    return new Response(text, {
      status: upstreamRes.status,
      headers: { "Content-Type": responseContentType || "text/plain" },
    });
  }
}
