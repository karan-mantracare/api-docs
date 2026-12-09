"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, LogOut } from "lucide-react";
import { useState } from "react";
import { withBasePath } from "@/lib/base-path";

interface PortalHeaderProps {
  userName: string;
  userEmail: string;
}

export function PortalHeader({ userName, userEmail }: PortalHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch(withBasePath("/api/auth/logout"), { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center focus:outline-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath("/images/mantracare-logo.png")}
              alt="MantraCare"
              width={168}
              height={40}
              className="h-9 w-auto object-contain"
            />
          </Link>

          {pathname !== "/" && (
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4 text-[#1e2b7b]" />
              Back to Integrations
            </Link>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-900">{userName}</p>
            <p className="text-xs text-slate-500">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4 text-slate-500" />
            {loggingOut ? "Signing out..." : "Log out"}
          </button>
        </div>
      </div>
    </header>
  );
}
