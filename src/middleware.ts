import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const protectedRoutes = ["/dashboard", "/admin"];
const authRoutes = [
  "/login",
  "/signup",
  "/forgot-password",
  "/google-callback",
];

function matchesRoute(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function middleware(request: NextRequest) {
  // The real access token is in memory (not in a cookie). These cookies are
  // routing hints only. The page guards and the API check the real session.
  const hasSession = request.cookies.get("ecell_session")?.value === "1";
  const role = request.cookies.get("ecell_role")?.value ?? "";

  const { pathname } = request.nextUrl;

  const isProtected = protectedRoutes.some((route) =>
    matchesRoute(pathname, route),
  );
  const isAuthRoute = authRoutes.some((route) => matchesRoute(pathname, route));
  const isAdminRoute = matchesRoute(pathname, "/admin");

  // No marker → send protected pages to login. Client guards verify the session.
  if (!hasSession && isProtected) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Marker present → keep logged-in users away from login pages.
  if (hasSession && isAuthRoute) {
    const target = role === "ADMIN" ? "/admin/team" : "/dashboard";
    return NextResponse.redirect(new URL(target, request.url));
  }

  if (hasSession && isAdminRoute && role !== "") {
    // A signup user or another role cannot open admin pages.
    if (role !== "ADMIN" && role !== "SUPERADMIN") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    // ADMIN may only open the Team page.
    if (role === "ADMIN" && !matchesRoute(pathname, "/admin/team")) {
      return NextResponse.redirect(new URL("/admin/team", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/dashboard",
    "/login",
    "/signup",
    "/forgot-password",
    "/google-callback",
    "/admin/:path*",
    "/admin",
  ],
};
