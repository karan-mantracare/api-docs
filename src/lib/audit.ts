import { withAppRuntime } from "./db";

export async function recordPdfDownloadAudit(
  documentId: string
): Promise<void> {
  await withAppRuntime(async (client) => {
    await client.query(`SELECT auth_log_pdf_download($1, $2)`, [
      "/api-integrations",
      documentId,
    ]);
  });
}
