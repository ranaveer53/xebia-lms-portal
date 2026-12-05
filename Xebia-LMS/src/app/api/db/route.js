import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { error: "Legacy local collection store is disabled. Use dedicated Spring Boot /api endpoints." },
    { status: 410 }
  );
}

export async function POST() {
  return NextResponse.json(
    { error: "Legacy local collection store is disabled. Use dedicated Spring Boot /api endpoints." },
    { status: 410 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Legacy local collection store is disabled. Use dedicated Spring Boot /api endpoints." },
    { status: 410 }
  );
}
