import path from "path";

export interface ApiDocumentSpec {
  id: string;
  title: string;
  endpoint: string;
  method: "POST";
  authType: string;
  description: string;
  downloadFilename: string;
  storageFilename: string;
}

export const API_DOCUMENTS: readonly ApiDocumentSpec[] = [
  {
    id: "name-and-email",
    title: "Name and Email",
    endpoint: "/partner/set-user",
    method: "POST",
    authType: "Signed JWT (RSA 2048+)",
    description:
      "Provision and authenticate employees using their full name, email address, and invitation code via a signed JWT payload, returning a magic-link login URL.",
    downloadFilename: "MantraCare-API-Integration-Guide-Name-and-Email.pdf",
    storageFilename: "MantraCare-API-Integration-Guide-Name-and-Email.pdf",
  },
  {
    id: "name-and-number",
    title: "Name and Number",
    endpoint: "/partner/set-user",
    method: "POST",
    authType: "Signed JWT (RSA 2048+)",
    description:
      "Provision and authenticate employees using their full name, phone number with country code, and invitation code, including WebView and iframe header requirements.",
    downloadFilename: "MantraCare-API-Integration-Guide-Name-and-Number.pdf",
    storageFilename: "MantraCare-API-Integration-Guide-Name-and-Number.pdf",
  },
  {
    id: "dependent-name-and-email",
    title: "Dependent — Name and Email",
    endpoint: "/partner/set-dependent",
    method: "POST",
    authType: "Signed JWT (RSA 2048+)",
    description:
      "Onboard and authenticate an employee's dependent using the employee email, dependent name, dependent email, and invitation code to generate a magic-link login URL.",
    downloadFilename:
      "MantraCare-API-Integration-Guide-Dependent-Name-and-Email.pdf",
    storageFilename:
      "MantraCare-API-Integration-Guide-Dependent-Name-and-Email.pdf",
  },
  {
    id: "user-onboarding-jwt-jwe",
    title: "User Onboarding by ID — JWT/JWE",
    endpoint: "/partner/user",
    method: "POST",
    authType: "Signed JWT + Encrypted JWE",
    description:
      "Authenticate existing users or register new users using a unique user identifier and invite code inside a signed JWT/JWE token, returning login or registration redirect URLs.",
    downloadFilename:
      "MantraCare-API-User-Onboarding-Process-ID-JWT-JWE.pdf",
    storageFilename:
      "MantraCare-API-User-Onboarding-Process-ID-JWT-JWE.pdf",
  },
] as const;

export function getDocumentById(documentId: string): ApiDocumentSpec | undefined {
  return API_DOCUMENTS.find((doc) => doc.id === documentId);
}

export function getPrivatePdfPath(doc: ApiDocumentSpec): string {
  return path.join(process.cwd(), "private", "pdfs", doc.storageFilename);
}
