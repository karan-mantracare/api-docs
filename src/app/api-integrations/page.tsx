import { Download, FileText } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth";
import { withBasePath } from "@/lib/base-path";
import { API_DOCUMENTS } from "@/lib/documents";
import { PortalHeader } from "@/components/PortalHeader";

export default async function ApiIntegrationsPage() {
  const user = await requireAuthenticatedUser("/api-integrations");

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <PortalHeader userName={user.name} userEmail={user.email} />

      <main className="mx-auto max-w-5xl px-6 py-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#29a8f2]">
            API Integration
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            API Integration Guides
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Download client-ready PDF integration guides for provisioning and
            authenticating users and dependents with MantraCare.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {API_DOCUMENTS.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#29a8f2]/15 text-[#1e2b7b]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium text-slate-700">
                    {doc.method} {doc.endpoint}
                  </span>
                </div>

                <h2 className="mt-4 text-xl font-semibold text-slate-900">
                  {doc.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#1e2b7b]">
                  {doc.authType}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {doc.description}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <a
                  href={withBasePath(`/api/documents/${doc.id}`)}
                  download={doc.downloadFilename}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1e2b7b] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#162163] focus:outline-none focus:ring-2 focus:ring-[#29a8f2] focus:ring-offset-2"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </a>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
