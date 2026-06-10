"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { StudentListResponse, StudentRecord, SubmissionResponse } from "@/lib/types";

const emptyRecord: StudentRecord = {
  studentId: "",
  name: "",
  certificateLevel: "",
  mandarinLevel: "",
  residencePermitExpiry: "",
  workPermitExpiry: "",
  passportExpiry: "",
};

const certificateLevels = ["乙級", "丙級", "乙丙級"] as const;
const mandarinLevels = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

function hasSavedData(student: StudentRecord) {
  return Boolean(
    student.certificateLevel ||
      student.mandarinLevel ||
      student.residencePermitExpiry ||
      student.workPermitExpiry ||
      student.passportExpiry,
  );
}

export default function Home() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [form, setForm] = useState<StudentRecord>(emptyRecord);
  const [status, setStatus] = useState<"idle" | "loading" | "saving" | "saved" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadStudents() {
      try {
        const response = await fetch("/api/students", { cache: "no-store" });
        const data = (await response.json()) as StudentListResponse;

        if (!mounted) return;

        if (!data.ok) {
          throw new Error(data.message ?? "讀取學生資料失敗");
        }

        setStudents(data.students);
        setStatus("idle");
      } catch (error) {
        if (!mounted) return;
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "讀取學生資料失敗");
      }
    }

    loadStudents();

    return () => {
      mounted = false;
    };
  }, []);

  const selectedStudent = useMemo(
    () => students.find((student) => student.studentId === form.studentId.trim().toUpperCase()),
    [form.studentId, students],
  );

  useEffect(() => {
    if (!selectedStudent) return;
    if (form.name === selectedStudent.name) return;

    setForm(selectedStudent);
    setMessage(hasSavedData(selectedStudent) ? "已帶入先前填寫資料" : "已帶入學生姓名");
  }, [form.name, selectedStudent]);

  const suggestions = useMemo(() => {
    const query = form.studentId.trim().toUpperCase();
    if (!query) return students;
    return students.filter((student) => student.studentId.includes(query)).slice(0, 12);
  }, [form.studentId, students]);

  function update<K extends keyof StudentRecord>(key: K, value: StudentRecord[K]) {
    setMessage("");
    setStatus((current) => (current === "error" || current === "saved" ? "idle" : current));
    setForm((current) => ({ ...current, [key]: value }));
  }

  function applyStudent(studentId: string) {
    const normalizedId = studentId.trim().toUpperCase();
    const student = students.find((item) => item.studentId === normalizedId);

    if (student) {
      setForm(student);
      setMessage(hasSavedData(student) ? "已帶入先前填寫資料" : "已帶入學生姓名");
      return;
    }

    setForm((current) => ({ ...current, studentId: normalizedId, name: "" }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    setMessage("");

    try {
      const payload = selectedStudent ? { ...form, name: selectedStudent.name } : form;
      const response = await fetch("/api/submission", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as SubmissionResponse;

      if (!data.ok || !data.student) {
        throw new Error(data.message ?? "送出失敗");
      }

      const savedStudent = data.student;
      setStudents((current) => current.map((student) => (student.studentId === savedStudent.studentId ? savedStudent : student)));
      setForm(savedStudent);
      setStatus("saved");
      setMessage("已儲存");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "送出失敗");
    }
  }

  const submitDisabled = status === "saving" || status === "loading" || !selectedStudent;

  return (
    <main className="shell">
      <section className="panel" aria-labelledby="page-title">
        <div className="masthead">
          <div>
            <p className="eyebrow">學生資料填報</p>
            <h1 id="page-title">證照與證件效期登錄</h1>
          </div>
          <div className="sheetMark" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>

        <form onSubmit={submit} className="form">
          <label className="field fieldWide">
            <span>學號</span>
            <input
              value={form.studentId}
              list="student-id-list"
              inputMode="text"
              autoComplete="off"
              placeholder="W1124181001"
              onChange={(event) => update("studentId", event.target.value.toUpperCase())}
              onBlur={(event) => applyStudent(event.target.value)}
              required
            />
            <datalist id="student-id-list">
              {suggestions.map((student) => (
                <option key={student.studentId} value={student.studentId}>
                  {student.name}
                </option>
              ))}
            </datalist>
          </label>

          <label className="field">
            <span>姓名</span>
            <input value={selectedStudent?.name ?? form.name} readOnly placeholder="自動帶入" />
          </label>

          <label className="field">
            <span>乙丙級</span>
            <select
              value={form.certificateLevel}
              onChange={(event) => update("certificateLevel", event.target.value as StudentRecord["certificateLevel"])}
            >
              <option value="">未填</option>
              {certificateLevels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>華語認證</span>
            <select
              value={form.mandarinLevel}
              onChange={(event) => update("mandarinLevel", event.target.value as StudentRecord["mandarinLevel"])}
            >
              <option value="">未填</option>
              {mandarinLevels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>居留證效期</span>
            <input
              type="date"
              value={form.residencePermitExpiry}
              onChange={(event) => update("residencePermitExpiry", event.target.value)}
            />
          </label>

          <label className="field">
            <span>工作證效期</span>
            <input
              type="date"
              value={form.workPermitExpiry}
              onChange={(event) => update("workPermitExpiry", event.target.value)}
            />
          </label>

          <label className="field">
            <span>護照效期</span>
            <input
              type="date"
              value={form.passportExpiry}
              onChange={(event) => update("passportExpiry", event.target.value)}
            />
          </label>

          <div className="actions">
            <p className={`status ${status}`} aria-live="polite">
              {message || (status === "loading" ? "讀取中" : selectedStudent ? "資料就緒" : "請輸入學號")}
            </p>
            <button type="submit" disabled={submitDisabled}>
              {status === "saving" ? "儲存中" : "送出"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
