"use client";

import Link from "next/link";
import { ArrowRight, Code2, ShieldCheck } from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { PortalHeader } from "@/components/PortalHeader";

export default function IntegrationSelectionPage() {
  return (
    <AuthGate>
      {(data, sessionToken) => (
        <div className="min-h-screen bg-[#f6f8fc]">
          <PortalHeader
            userName={data.user.name}
            userEmail={data.user.email}
            sessionToken={sessionToken}
          />

          <main className="mx-auto max-w-5xl px-6 py-14">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#29a8f2]">
                MantraCare Integration Portal
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Which integration would you like to explore?
              </h1>
              <p className="mt-3 text-base text-slate-600">
                Choose an integration path below to review supported options or
                download client-ready documentation.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <Link
                href="/sso"
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:border-[#29a8f2] hover:shadow-md"
              >
                <div>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#1e2b7b]/10 text-[#1e2b7b]">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <h2 className="mt-5 text-xl font-semibold text-slate-900">
                    Single Sign-On (SSO)
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Let employees sign in to MantraCare using their existing
                    work account.
                  </p>
                </div>

                <div className="mt-8">
                  <span className="inline-flex items-center gap-2 rounded-lg bg-[#1e2b7b] px-4 py-2.5 text-sm font-semibold text-white transition group-hover:bg-[#162163]">
                    Explore SSO
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>

              <Link
                href="/api-integrations"
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:border-[#29a8f2] hover:shadow-md"
              >
                <div>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#29a8f2]/15 text-[#1e2b7b]">
                    <Code2 className="h-6 w-6" />
                  </div>
                  <h2 className="mt-5 text-xl font-semibold text-slate-900">
                    API Integration
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Connect your system to MantraCare so it can share
                    information automatically.
                  </p>
                </div>

                <div className="mt-8">
                  <span className="inline-flex items-center gap-2 rounded-lg bg-[#1e2b7b] px-4 py-2.5 text-sm font-semibold text-white transition group-hover:bg-[#162163]">
                    Explore API
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </div>
          </main>
        </div>
      )}
    </AuthGate>
  );
}
