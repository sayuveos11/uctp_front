import { fetchQuery } from "convex/nextjs";
import { anyApi as api } from "convex/server";

import { TerminalPortal } from "@/components/terminal-portal";
import { getSessionTokenHash } from "@/app/lib/session";

export default async function Home() {
  const sessionTokenHash = await getSessionTokenHash();
  const snapshot = sessionTokenHash
    ? await fetchQuery(api.portal.getDashboardSnapshot, { sessionTokenHash })
    : null;

  return <TerminalPortal snapshot={snapshot} />;
}
