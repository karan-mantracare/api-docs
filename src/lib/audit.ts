import { PoolClient } from "pg";
import { withAppRuntime, withUserContext } from "./db";

export type AuditAction = "login_success" | "login_failed" | "pdf_download";

export async function recordUserAuditLog(
  client: PoolClient,
  params: {
    userId: string;
    page: string;
    action: AuditAction;
    documentId?: string | null;
  }
): Promise<void> {
  await client.query(
    `INSERT INTO audit_logs (user_id, page, action, document_id)
     VALUES ($1::BIGINT, $2, $3, $4)`,
    [params.userId, params.page, params.action, params.documentId ?? null]
  );
}

export async function recordPdfDownloadAudit(
  userId: string,
  documentId: string
): Promise<void> {
  await withUserContext(userId, async (client) => {
    await recordUserAuditLog(client, {
      userId,
      page: "/api-integrations",
      action: "pdf_download",
      documentId,
    });
  });
}

export async function recordLoginFailureAudit(
  page: string,
  userId: string | null = null
): Promise<void> {
  await withAppRuntime(async (client) => {
    await client.query(`SELECT auth_log_failure($1, $2::BIGINT)`, [
      page,
      userId,
    ]);
  });
}
