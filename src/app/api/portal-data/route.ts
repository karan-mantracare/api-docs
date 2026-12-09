import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerRequest } from "@/lib/auth";
import { API_DOCUMENTS } from "@/lib/documents";

const SSO_PROVIDERS = [
  {
    name: "Microsoft Entra ID (Azure AD)",
    description:
      "Enterprise identity provider from Microsoft for managing employee authentication and directory access using their existing Microsoft work accounts.",
  },
  {
    name: "PingFederate",
    description:
      "Enterprise federation server from Ping Identity for enabling single sign-on across corporate identity directories and external applications.",
  },
];

export async function GET(request: NextRequest) {
  const session = await authenticateBearerRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      user_id: session.userId,
      name: session.name,
      email: session.email,
    },
    ssoProviders: SSO_PROVIDERS,
    apiDocuments: API_DOCUMENTS.map((doc) => ({
      id: doc.id,
      title: doc.title,
      endpoint: doc.endpoint,
      method: doc.method,
      authType: doc.authType,
      description: doc.description,
      downloadFilename: doc.downloadFilename,
    })),
  });
}
