"use client";

import { Building2, KeyRound } from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { PortalHeader } from "@/components/PortalHeader";

export default function SsoPage() {
  return (
    <AuthGate>
      {(data, sessionToken) => (
        <div className="min-h-screen bg-[#f6f8fc]">
          <PortalHeader
            userName={data.user.name}
            userEmail={data.user.email}
            sessionToken={sessionToken}
          />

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
                credentials.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {data.ssoProviders.map((provider, idx) => {
                const Icon = idx === 0 ? Building2 : KeyRound;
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
      )}
    </AuthGate>
  );
}
