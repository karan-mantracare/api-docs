"use client";

import { Download, FileText, Play, X } from "lucide-react";
import { FormEvent, useState } from "react";
import { withBasePath } from "@/lib/base-path";
import type { ApiDocumentSpec } from "@/lib/documents";

interface ApiGuidesGridProps {
  documents: readonly ApiDocumentSpec[];
}

interface TestApiResult {
  live?: boolean;
  endpoint?: string;
  method?: string;
  status?: number;
  location?: string | null;
  jwtPayload?: Record<string, unknown>;
  requestBody?: Record<string, unknown>;
  response?: unknown;
  message?: string;
  error?: string;
}

export function ApiGuidesGrid({ documents }: ApiGuidesGridProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [inviteCode, setInviteCode] = useState("demoAPIplan");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TestApiResult | null>(null);

  function openModal() {
    setError(null);
    setResult(null);
    setInviteCode((prev) => prev || "demoAPIplan");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setSubmitting(true);

    try {
      const res = await fetch(withBasePath("/api/test-api"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, inviteCode }),
      });

      const data = (await res.json().catch(() => ({}))) as TestApiResult;
      if (!res.ok) {
        setError(data.error || "API test failed.");
        setSubmitting(false);
        return;
      }

      setResult(data);
    } catch {
      setError("Unable to run API test right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {documents.map((doc) => (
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

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              <a
                href={withBasePath(`/api/documents/${doc.id}`)}
                download={doc.downloadFilename}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1e2b7b] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#162163] focus:outline-none focus:ring-2 focus:ring-[#29a8f2] focus:ring-offset-2"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </a>

              {doc.id === "name-and-email" && (
                <button
                  type="button"
                  onClick={openModal}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#1e2b7b] bg-white px-4 py-2.5 text-sm font-semibold text-[#1e2b7b] shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#29a8f2] focus:ring-offset-2"
                >
                  <Play className="h-4 w-4" />
                  Test API
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="test-api-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3
                  id="test-api-modal-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Test API — Name and Email
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  POST /partner/set-user
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="test-api-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Name
                </label>
                <input
                  id="test-api-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1e2b7b] focus:outline-none focus:ring-2 focus:ring-[#29a8f2]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="test-api-email"
                  className="block text-sm font-medium text-slate-700"
                >
                  Email
                </label>
                <input
                  id="test-api-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1e2b7b] focus:outline-none focus:ring-2 focus:ring-[#29a8f2]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="test-api-invite-code"
                  className="block text-sm font-medium text-slate-700"
                >
                  Invite Code
                </label>
                <input
                  id="test-api-invite-code"
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1e2b7b] focus:outline-none focus:ring-2 focus:ring-[#29a8f2]/30"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1e2b7b] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#162163] disabled:opacity-60"
                >
                  <Play className="h-4 w-4" />
                  {submitting ? "Testing..." : "Run Test"}
                </button>
              </div>
            </form>

            {result && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {result.live ? `Response (HTTP ${result.status})` : "Test Output"}
                </p>
                {result.message && (
                  <p className="mt-1.5 text-xs text-slate-600">{result.message}</p>
                )}
                <pre className="mt-2 max-h-52 overflow-auto rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
