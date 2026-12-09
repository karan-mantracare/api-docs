import fs from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerRequest } from "@/lib/auth";
import { recordPdfDownloadAudit } from "@/lib/audit";
import { getDocumentById, getPrivatePdfPath } from "@/lib/documents";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ documentId: string }> }
) {
  const session = await authenticateBearerRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { documentId } = await context.params;
  const doc = getDocumentById(documentId);
  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const filePath = getPrivatePdfPath(doc);
  let fileBuffer: Buffer;
  try {
    fileBuffer = await fs.readFile(filePath);
  } catch {
    return NextResponse.json(
      { error: "Document file unavailable" },
      { status: 500 }
    );
  }

  await recordPdfDownloadAudit(session.userId, doc.id);

  return new NextResponse(new Uint8Array(fileBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${doc.downloadFilename}"`,
      "Content-Length": String(fileBuffer.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Expose-Headers": "Content-Disposition",
    },
  });
}
