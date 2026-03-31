import "server-only";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "uctp_session";

export function hashSessionToken(sessionToken: string) {
  return createHash("sha256").update(sessionToken).digest("hex");
}

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

export async function getSessionTokenHash() {
  const sessionToken = await getSessionToken();
  return sessionToken ? hashSessionToken(sessionToken) : null;
}

export async function setSessionCookie(
  sessionToken: string,
  expiresAt: number,
) {
  (await cookies()).set(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}
