import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth?.token;
    const pathname = req.nextUrl.pathname;
    const role = (token?.role || "learner").toLowerCase();

    if (pathname.startsWith("/admin") && role !== "admin") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    const teacherOrAdminPaths = [
      "/submissions",
      "/learners",
      "/assessments/create",
      "/assessments/edit",
      "/teacher",
    ];
    if (
      teacherOrAdminPaths.some((p) => pathname.startsWith(p)) &&
      role !== "admin" &&
      role !== "teacher"
    ) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    secret: process.env.NEXTAUTH_SECRET || "xebia-lms-local-dev-secret-key-2026",
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/signin",
    },
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/courses/:path*",
    "/categories/:path*",
    "/assessments/:path*",
    "/assessment/:path*",
    "/results/:path*",
    "/submissions/:path*",
    "/marks/:path*",
    "/materials/:path*",
    "/events/:path*",
    "/classes/:path*",
    "/certificates/:path*",
    "/deadlines/:path*",
    "/learners/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/learn/:path*",
    "/teacher/:path*",
  ],
};
