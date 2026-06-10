import { NextResponse } from "next/server";
import type { StudentListResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

function gasUrl() {
  const url = process.env.GAS_WEB_APP_URL;
  if (!url) {
    throw new Error("Missing GAS_WEB_APP_URL");
  }
  return url;
}

export async function GET() {
  try {
    const url = new URL(gasUrl());
    url.searchParams.set("action", "students");

    const secret = process.env.GAS_SHARED_SECRET;
    if (secret) {
      url.searchParams.set("secret", secret);
    }

    const response = await fetch(url, {
      cache: "no-store",
      headers: { accept: "application/json" },
    });

    const data = (await response.json()) as StudentListResponse;

    if (!response.ok || !data.ok) {
      return NextResponse.json(
        { ok: false, students: [], message: data.message ?? "Unable to load students" },
        { status: response.ok ? 502 : response.status },
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json({ ok: false, students: [], message }, { status: 500 });
  }
}

