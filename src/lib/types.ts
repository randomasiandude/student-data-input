export type CertificateLevel = "" | "乙級" | "丙級" | "乙丙級";

export type MandarinLevel = "" | "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type StudentRecord = {
  studentId: string;
  name: string;
  certificateLevel: CertificateLevel;
  mandarinLevel: MandarinLevel;
  residencePermitExpiry: string;
  workPermitExpiry: string;
  passportExpiry: string;
};

export type StudentListResponse = {
  ok: boolean;
  students: StudentRecord[];
  message?: string;
};

export type SubmissionResponse = {
  ok: boolean;
  student?: StudentRecord;
  message?: string;
};

