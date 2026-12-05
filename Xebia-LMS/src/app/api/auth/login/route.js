import { NextResponse } from "next/server";
import { getSpringApiUrl } from "@/lib/authOptions";

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const cleanEmail = email?.trim()?.toLowerCase();
    const cleanPassword = password?.trim();

    if (!cleanEmail || !cleanPassword) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const res = await fetch(`${getSpringApiUrl()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
      cache: "no-store",
    });

    const text = await res.text();
    let payload = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch (_) {
      payload = { message: text };
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: payload.message || payload.error || "Invalid credentials" },
        { status: res.status }
      );
    }

    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      { error: "Authentication backend unavailable. Ensure Spring Boot is running." },
      { status: 503 }
    );
  }
}
