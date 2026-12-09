"use client";

import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { withBasePath } from "@/lib/base-path";

export const SESSION_STORAGE_TOKEN_KEY = "mc_session_token";
export const SESSION_STORAGE_USER_ID_KEY = "mc_user_id";

export interface PortalUser {
  user_id: string;
  name: string;
  email: string;
}

export interface SsoProviderItem {
  name: string;
  description: string;
}

export interface ApiDocumentItem {
  id: string;
  title: string;
  endpoint: string;
  method: "POST";
  authType: string;
  description: string;
  downloadFilename: string;
}

export interface PortalData {
  user: PortalUser;
  ssoProviders: SsoProviderItem[];
  apiDocuments: ApiDocumentItem[];
}

function clearClientSessionAndRedirectToToken(): void {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_USER_ID_KEY);
  } catch {
    // ignore storage errors
  }
  window.location.replace("/token");
}

function stripTokenFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("token")) return;
  url.searchParams.delete("token");
  const nextSearch = url.searchParams.toString();
  const cleanUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ""}${url.hash}`;
  window.history.replaceState(window.history.state, "", cleanUrl);
}

interface AuthGateProps {
  children: (data: PortalData, sessionToken: string) => ReactNode;
}

export function AuthGate({ children }: AuthGateProps) {
  const pathname = usePathname() || "/";
  const [state, setState] = useState<{
    status: "loading" | "ready";
    data?: PortalData;
    sessionToken?: string;
  }>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function establishSession() {
      const searchParams = new URLSearchParams(window.location.search);
      const incomingToken = searchParams.get("token");

      let sessionToken: string | null = null;

      if (incomingToken !== null) {
        try {
          const res = await fetch(withBasePath("/api/auth/handshake"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: incomingToken, page: pathname }),
            cache: "no-store",
          });

          if (!res.ok) {
            if (!cancelled) clearClientSessionAndRedirectToToken();
            return;
          }

          const payload = (await res.json()) as {
            user_id: string;
            session_token: string;
          };

          sessionStorage.setItem(SESSION_STORAGE_USER_ID_KEY, payload.user_id);
          sessionStorage.setItem(
            SESSION_STORAGE_TOKEN_KEY,
            payload.session_token
          );
          sessionToken = payload.session_token;
          stripTokenFromUrl();
        } catch {
          if (!cancelled) clearClientSessionAndRedirectToToken();
          return;
        }
      } else {
        try {
          sessionToken = sessionStorage.getItem(SESSION_STORAGE_TOKEN_KEY);
        } catch {
          sessionToken = null;
        }

        if (!sessionToken) {
          if (!cancelled) clearClientSessionAndRedirectToToken();
          return;
        }
      }

      try {
        const dataRes = await fetch(withBasePath("/api/portal-data"), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${sessionToken}`,
          },
          cache: "no-store",
        });

        if (!dataRes.ok) {
          if (!cancelled) clearClientSessionAndRedirectToToken();
          return;
        }

        const portalData = (await dataRes.json()) as PortalData;
        if (!cancelled) {
          setState({
            status: "ready",
            data: portalData,
            sessionToken,
          });
        }
      } catch {
        if (!cancelled) clearClientSessionAndRedirectToToken();
      }
    }

    establishSession();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (state.status !== "ready" || !state.data || !state.sessionToken) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f8fc] px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div
            aria-hidden="true"
            className="h-9 w-9 animate-spin rounded-full border-3 border-slate-200 border-t-[#1e2b7b]"
          />
          <p className="text-base font-medium text-slate-700">
            Loading your session…
          </p>
        </div>
      </div>
    );
  }

  return <>{children(state.data, state.sessionToken)}</>;
}
