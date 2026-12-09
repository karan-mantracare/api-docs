import { requireAuthenticatedUser } from "@/lib/auth";
import { API_DOCUMENTS } from "@/lib/documents";
import { ApiGuidesGrid } from "@/components/ApiGuidesGrid";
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

        <ApiGuidesGrid documents={API_DOCUMENTS} />
      </main>
    </div>
  );
}
