import { getPool } from "./db";

export type AuditAction = "login_success" | "login_failed" | "pdf_download";

export interface AuditLogInput {
  userId: string | null;
  page: string;
  action: AuditAction;
  documentId?: string | null;
}

export async function recordAuditLog({
  userId,
  page,
  action,
  documentId = null,
}: AuditLogInput): Promise<void> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO audit_logs (user_id, page, action, document_id)
     VALUES ($1, $2, $3, $4)`,
    [userId, page, action, documentId]
  );
}
