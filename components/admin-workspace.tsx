"use client";

import { useActionState, useState } from "react";

import { approveUserAction, createCompanyAction } from "@/app/actions";
import type {
  ActionState,
  AdministratorSnapshot,
  PendingUserRecord,
  PortalSnapshot,
} from "@/app/lib/types";
import {
  Feedback,
  Field,
  PendingButton,
  Select,
  Stat,
  formatDate,
} from "@/components/portal-ui";

const emptyState: ActionState = { status: "idle" };

function ApproveUserRow({
  user,
  companies,
}: {
  user: PendingUserRecord;
  companies: PortalSnapshot["companies"];
}) {
  const [state, action] = useActionState(approveUserAction, emptyState);

  return (
    <article className="rounded-xl border border-[var(--color-line)] bg-[var(--color-card)] p-4 transition-colors hover:border-[rgba(255,255,255,0.1)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold tracking-wide uppercase">
            {user.fullName}
          </p>
          <p className="text-sm text-[var(--color-muted)]">{user.email}</p>
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            Registered {formatDate(user.createdAt)}
          </p>
        </div>
        {user.requestedCompanyName ? (
          <span className="rounded bg-[rgba(212,145,74,0.1)] px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[var(--color-accent)] uppercase">
            Requested: {user.requestedCompanyName}
          </span>
        ) : null}
      </div>
      <form
        action={action}
        className="mt-3 grid gap-3 border-t border-[var(--color-line)] pt-3 md:grid-cols-[1fr_1fr_auto] md:items-end"
      >
        <input type="hidden" name="userId" value={user.id} />
        <Select
          label="Role"
          name="role"
          defaultValue="client"
          options={[
            { label: "Client", value: "client" },
            { label: "Clerk", value: "clerk" },
          ]}
        />
        <Select
          label="Company"
          name="companyId"
          defaultValue={companies[0]?.id}
          options={
            companies.length > 0
              ? companies.map((company) => ({
                  label: company.code
                    ? `${company.name} (${company.code})`
                    : company.name,
                  value: company.id,
                }))
              : [{ label: "Create a company first", value: "" }]
          }
        />
        <div className="md:pb-[1px]">
          <PendingButton>Approve User</PendingButton>
        </div>
      </form>
      <Feedback state={state} />
    </article>
  );
}

export function AdminWorkspace({ snapshot }: { snapshot: AdministratorSnapshot }) {
  const [tab, setTab] = useState<"users" | "companies" | "directory">("users");
  const [state, action] = useActionState(createCompanyAction, emptyState);

  return (
    <div className="grid gap-5 xl:grid-cols-[1.16fr_0.84fr]">
      <section className="grid gap-5">
        {/* ── Tabs ── */}
        <div className="flex border-b border-[var(--color-line)]">
          {[
            ["users", "Pending users"],
            ["companies", "Companies"],
            ["directory", "Directory"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() =>
                setTab(value as "users" | "companies" | "directory")
              }
              className={`relative px-4 pb-2.5 text-sm font-semibold tracking-wide uppercase transition-colors ${
                tab === value
                  ? "text-[var(--color-accent)]"
                  : "text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
              }`}
            >
              {label}
              {tab === value && (
                <span className="absolute bottom-0 left-0 h-[2px] w-full bg-[var(--color-accent)]" />
              )}
            </button>
          ))}
        </div>

        {tab === "users" ? (
          <div className="grid gap-3">
            {snapshot.pendingUsers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-line)] px-6 py-10 text-center text-sm text-[var(--color-muted)]">
                No user registrations are waiting for approval.
              </div>
            ) : (
              snapshot.pendingUsers.map((user) => (
                <ApproveUserRow
                  key={user.id}
                  user={user}
                  companies={snapshot.companies}
                />
              ))
            )}
          </div>
        ) : null}

        {tab === "companies" ? (
          <div className="grid gap-5">
            <form
              action={action}
              className="grid gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-card)] p-5"
            >
              <div>
                <p className="font-display text-xl font-semibold tracking-wide uppercase">
                  Add company lane
                </p>
                <p className="mt-0.5 text-sm text-[var(--color-muted)]">
                  Create companies first so new users can be assigned cleanly.
                </p>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Company name" name="name" placeholder="North Sea Logistics" />
                <Field label="Short code" name="code" placeholder="NSL" />
              </div>
              <Feedback state={state} />
              <PendingButton>Add Company</PendingButton>
            </form>

            <div className="grid gap-2">
              {snapshot.companies.map((company) => (
                <div
                  key={company.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-card)] px-4 py-3 transition-colors hover:border-[rgba(255,255,255,0.1)]"
                >
                  <div>
                    <p className="font-display text-base font-semibold tracking-wide uppercase">
                      {company.name}
                    </p>
                    <p className="text-xs text-[var(--color-muted)]">
                      {company.code ?? "No short code"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "directory" ? (
          <div className="grid gap-2">
            {snapshot.teamMembers.map((member) => (
              <article
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-line)] bg-[var(--color-card)] px-4 py-3 transition-colors hover:border-[rgba(255,255,255,0.1)]"
              >
                <div>
                  <p className="font-display text-base font-semibold tracking-wide uppercase">
                    {member.fullName}
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">
                    {member.email}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <span className="rounded bg-[rgba(212,145,74,0.1)] px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[var(--color-accent)] uppercase">{member.role}</span>
                  <p className="mt-1 text-xs text-[var(--color-muted)]">{member.companyName ?? "No company assigned"}</p>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      <aside className="grid gap-3 content-start">
        <Stat label="Pending users" value={snapshot.stats.pendingUsers} accent="var(--color-accent)" />
        <Stat label="Companies" value={snapshot.stats.activeCompanies} />
        <Stat label="Active operators" value={snapshot.stats.activeUsers} accent="var(--color-success)" />
        <Stat label="Open requests" value={snapshot.stats.openRequests} />
      </aside>
    </div>
  );
}
