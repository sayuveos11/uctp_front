"use client";

import { logoutAction } from "@/app/actions";
import type { PortalSnapshot } from "@/app/lib/types";
import { AdminWorkspace } from "@/components/admin-workspace";
import { ClerkWorkspace } from "@/components/clerk-workspace";
import { ClientWorkspace } from "@/components/client-workspace";
import { PendingButton } from "@/components/portal-ui";
import { PublicScreen } from "@/components/public-screen";

function Workspace({ snapshot }: { snapshot: PortalSnapshot }) {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8">
        {/* ── Top bar ── */}
        <header className="anim-in mb-6 rounded-xl border border-[var(--color-line)] bg-[var(--color-card)]">
          {/* accent stripe */}
          <div className="h-[2px] rounded-t-xl bg-gradient-to-r from-transparent via-[var(--color-accent)] to-transparent opacity-50" />

          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div className="flex items-center gap-4">
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--color-accent)] uppercase">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" />
                  Operations workspace
                </p>
                <h1 className="mt-0.5 font-display text-2xl font-bold tracking-[0.04em] uppercase sm:text-3xl">
                  {snapshot.role === "client"
                    ? "Client submission lane"
                    : snapshot.role === "clerk"
                      ? "Gate clerk command deck"
                      : "Administrator control room"}
                </h1>
              </div>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-[var(--color-line)] bg-transparent px-4 py-2 text-xs font-semibold tracking-wide text-[var(--color-muted)] uppercase transition-colors hover:border-[rgba(255,255,255,0.12)] hover:text-[var(--color-foreground)]"
              >
                Log Out
              </button>
            </form>
          </div>

          {/* user info row */}
          <div className="flex flex-wrap gap-6 border-t border-[var(--color-line)] px-5 py-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-[var(--color-muted)]">Signed in as</span>
              <span className="font-medium text-[var(--color-foreground)]">{snapshot.user.fullName}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[var(--color-muted)]">Role</span>
              <span className="rounded bg-[rgba(212,145,74,0.1)] px-2 py-0.5 text-xs font-semibold tracking-wide text-[var(--color-accent)] uppercase">{snapshot.user.role}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[var(--color-muted)]">Company</span>
              <span className="font-medium text-[var(--color-foreground)]">{snapshot.user.companyName ?? "Pending assignment"}</span>
            </div>
          </div>
        </header>

        {/* ── Workspace content ── */}
        <div className="anim-in-d1">
          {snapshot.role === "client" ? <ClientWorkspace snapshot={snapshot} /> : null}
          {snapshot.role === "clerk" ? <ClerkWorkspace snapshot={snapshot} /> : null}
          {snapshot.role === "administrator" ? (
            <AdminWorkspace snapshot={snapshot} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function TerminalPortal({ snapshot }: { snapshot: PortalSnapshot | null }) {
  if (!snapshot) {
    return <PublicScreen />;
  }

  return <Workspace snapshot={snapshot} />;
}
