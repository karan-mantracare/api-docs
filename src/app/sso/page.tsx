import { Building2, KeyRound } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth";
import { PortalHeader } from "@/components/PortalHeader";

const SSO_PROVIDERS = [
  {
    name: "Microsoft Entra ID (Azure AD)",
    description:
      "Enterprise identity provider from Microsoft for managing employee authentication and directory access using their existing Microsoft work accounts.",
    icon: Building2,
  },
  {
    name: "PingFederate",
    description:
      "Enterprise federation server from Ping Identity for enabling single sign-on across corporate identity directories and external applications.",
    icon: KeyRound,
  },
];

export default async function SsoPage() {
  const user = await requireAuthenticatedUser("/sso");

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <PortalHeader userName={user.name} userEmail={user.email} />

      <main className="mx-auto max-w-5xl px-6 py-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#29a8f2]">
            Single Sign-On (SSO)
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Supported SSO providers
          </h1>
          <p className="mt-3 text-base text-slate-600">
            MantraCare supports enterprise Single Sign-On for client
            organizations so employees can sign in with their existing work
            credentials. (Portal users sign in to this documentation portal with
            email and password.)
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {SSO_PROVIDERS.map((provider) => {
            const Icon = provider.icon;
            return (
              <div
                key={provider.name}
                className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#1e2b7b]/10 text-[#1e2b7b]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-xl font-semibold text-slate-900">
                  {provider.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {provider.description}
                </p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
