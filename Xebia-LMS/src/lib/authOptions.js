import fs from "fs";
import path from "path";
import dns from "node:dns";
import CredentialsProvider from "next-auth/providers/credentials";

try {
  dns.setDefaultResultOrder("ipv4first");
} catch (_) {}

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const raw = fs.readFileSync(envPath, "utf8");
  raw.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const index = trimmed.indexOf("=");
    if (index < 0) return;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  });
}

loadEnvLocal();

const nextAuthSecret = process.env.NEXTAUTH_SECRET || "xebia-lms-local-dev-secret-key-2026";
const nextAuthUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

export function getSpringApiUrl() {
  let apiUrl =
    process.env.SPRING_API_URL ||
    process.env.NEXTAUTH_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:8080/api";
  if (apiUrl.startsWith("/")) {
    apiUrl = "http://127.0.0.1:8080/api";
  }
  apiUrl = apiUrl.replace("://localhost:", "://127.0.0.1:");
  if (!apiUrl.endsWith("/api") && !apiUrl.endsWith("/api/")) {
    apiUrl = `${apiUrl.replace(/\/$/, "")}/api`;
  }
  return apiUrl.replace(/\/$/, "");
}

process.env.NEXTAUTH_SECRET = nextAuthSecret;
process.env.NEXTAUTH_URL = nextAuthUrl;

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Xebia SSO Login",
      credentials: {
        email: { label: "Email Address", type: "email", placeholder: "user@xebia.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials) return null;

        const email = credentials.email?.trim()?.toLowerCase();
        const password = credentials.password?.trim();
        if (!email || !password) return null;

        const apiUrl = getSpringApiUrl();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);

        let res;
        try {
          res = await fetch(`${apiUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
            signal: controller.signal,
            cache: "no-store",
          });
        } catch (err) {
          clearTimeout(timer);
          throw new Error(
            "Database and backend authentication service unavailable. Please verify Spring Boot is running on port 8080."
          );
        }
        clearTimeout(timer);

        if (!res.ok) {
          let errMsg = "Invalid email or password";
          try {
            const payload = await res.json();
            if (payload?.message) errMsg = payload.message;
            else if (payload?.error) errMsg = payload.error;
          } catch (_) {}
          if (res.status >= 500) {
            throw new Error(errMsg || "Authentication server error");
          }
          return null;
        }

        const data = await res.json();
        return {
          id: data.id,
          name: data.name || data.learnerName || email,
          email: data.email || email,
          role: (data.role || "learner").toLowerCase(),
          avatar: data.avatar || "",
          batch: data.batch || "Batch A",
          rollNumber: data.rollNumber || "",
          token: data.token || "",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.accessToken = user.token;
        token.name = user.name;
        token.email = user.email;
        token.avatar = user.avatar;
        token.batch = user.batch;
        token.rollNumber = user.rollNumber;
      }
      return token;
    },
    async session({ session, token }) {
      session.user = session.user || {};
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.name = token.name;
        session.user.email = token.email;
        session.user.avatar = token.avatar;
        session.user.batch = token.batch;
        session.user.rollNumber = token.rollNumber;
        session.accessToken = token.accessToken;
      }
      return session;
    },
  },
  pages: {
    signIn: "/signin",
    error: "/signin",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  secret: nextAuthSecret,
  debug: false,
};
