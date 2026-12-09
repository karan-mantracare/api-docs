import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { withBasePath } from "@/lib/base-path";
import { LoginForm } from "@/components/LoginForm";

function sanitizeNextPath(raw: string | string[] | undefined): string {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val || !val.startsWith("/") || val.startsWith("//")) {
    return "/";
  }
  return val;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);

  const user = await getCurrentUser();
  if (user) {
    redirect(nextPath);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath("/images/mantracare-logo.png")}
            alt="MantraCare"
            width={200}
            height={48}
            className="h-11 w-auto object-contain"
          />
          <h1 className="mt-5 text-xl font-semibold text-slate-900">
            Integration Portal
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in with your authorized account to access SSO and API
            documentation.
          </p>
        </div>

        <LoginForm nextPath={nextPath} />
      </div>
    </main>
  );
}
