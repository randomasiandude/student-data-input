import { NextResponse } from "next/server";
import type { StudentRecord, SubmissionResponse } from "@/lib/types";

const certificateLevels = new Set(["", "乙級", "丙級", "乙丙級"]);
const mandarinLevels = new Set(["", "A1", "A2", "B1", "B2", "C1", "C2"]);

function gasUrl() {
  const url = process.env.GAS_WEB_APP_URL;
  if (!url) {
    throw new Error("Missing GAS_WEB_APP_URL");
  }
  return url;
}

function isDateOrBlank(value: unknown) {
  return typeof value === "string" && (value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value));
}

function parsePayload(value: unknown): StudentRecord {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid form data");
  }

  const payload = value as Record<string, unknown>;
  const studentId = String(payload.studentId ?? "").trim().toUpperCase();

  if (!/^W\d{10}$/.test(studentId)) {
    throw new Error("請輸入正確的學號");
  }

  const record: StudentRecord = {
    studentId,
    name: String(payload.name ?? "").trim(),
    certificateLevel: String(payload.certificateLevel ?? "") as StudentRecord["certificateLevel"],
    mandarinLevel: String(payload.mandarinLevel ?? "") as StudentRecord["mandarinLevel"],
    residencePermitExpiry: String(payload.residencePermitExpiry ?? ""),
    workPermitExpiry: String(payload.workPermitExpiry ?? ""),
    passportExpiry: String(payload.passportExpiry ?? ""),
  };

  if (!record.name) {
    throw new Error("找不到對應姓名，請確認學號");
  }

  if (!certificateLevels.has(record.certificateLevel)) {
    throw new Error("乙丙級選項不正確");
  }

  if (!mandarinLevels.has(record.mandarinLevel)) {
    throw new Error("華語認證選項不正確");
  }

  for (const key of ["residencePermitExpiry", "workPermitExpiry", "passportExpiry"] as const) {
    if (!isDateOrBlank(record[key])) {
      throw new Error("日期格式不正確");
    }
  }

  return record;
}

export async function POST(request: Request) {
  try {
    const payload = parsePayload(await request.json());

    const response = await fetch(gasUrl(), {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        action: "upsert",
        secret: process.env.GAS_SHARED_SECRET ?? "",
        payload,
      }),
    });

    const data = (await response.json()) as SubmissionResponse;

    if (!response.ok || !data.ok) {
      return NextResponse.json(
        { ok: false, message: data.message ?? "Unable to save submission" },
        { status: response.ok ? 502 : response.status },
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return NextResponse.json({ ok: false, message }, { status: 400 });
  }
}

