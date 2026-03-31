"use client";

import { useActionState, useMemo, useState } from "react";

import {
  approveContainerAction,
  recordBulkAction,
  recordRailwayAction,
  recordStrippingAction,
} from "@/app/actions";
import type { ActionState, ClerkSnapshot, RequestRecord } from "@/app/lib/types";
import {
  Field,
  Feedback,
  PendingButton,
  Select,
  Stat,
  Textarea,
  formatDate,
} from "@/components/portal-ui";

const emptyState: ActionState = { status: "idle" };

function ApprovalCard({ request }: { request: RequestRecord }) {
  const [state, action] = useActionState(approveContainerAction, emptyState);

  return (
    <article className="rounded-xl border border-[var(--color-line)] bg-[var(--color-card)] p-4 transition-colors hover:border-[rgba(255,255,255,0.1)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold tracking-wide uppercase">
            {request.containerNumber}
          </p>
          <p className="mt-0.5 text-sm text-[var(--color-muted)]">
            {request.companyName} &middot; {request.requestedByName}
          </p>
        </div>
        <span className="rounded bg-[rgba(212,145,74,0.1)] px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[var(--color-accent)] uppercase">
          {request.transportMode}
        </span>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--color-muted)]">
        <span>Size: {request.containerSize}</span>
        <span>ETA: {request.eta ?? "Not provided"}</span>
        <span>Received: {formatDate(request.createdAt)}</span>
      </div>
      <p className="mt-2.5 text-sm text-[var(--color-foreground)]">
        {request.cargoDescription}
      </p>
      {request.notes ? (
        <p className="mt-1 text-sm text-[var(--color-muted)]">{request.notes}</p>
      ) : null}
      <form action={action} className="mt-3 grid gap-3 border-t border-[var(--color-line)] pt-3">
        <input type="hidden" name="requestId" value={request.id} />
        <Field
          label="Approval note"
          name="approvalNote"
          placeholder="Gate release, truck slot, or rail note"
        />
        <Feedback state={state} />
        <PendingButton>Approve Container</PendingButton>
      </form>
    </article>
  );
}

export function ClerkWorkspace({ snapshot }: { snapshot: ClerkSnapshot }) {
  const [tab, setTab] = useState<"queue" | "bulk" | "strip" | "rail">("queue");
  const [bulkState, bulkActionState] = useActionState(recordBulkAction, emptyState);
  const [strippingState, strippingActionState] = useActionState(
    recordStrippingAction,
    emptyState,
  );
  const [railState, railActionState] = useActionState(
    recordRailwayAction,
    emptyState,
  );

  const companyOptions = useMemo(
    () =>
      snapshot.companies.length > 0
        ? snapshot.companies.map((company) => ({
            label: company.code
              ? `${company.name} (${company.code})`
              : company.name,
            value: company.id,
          }))
        : [{ label: "No company configured yet", value: "" }],
    [snapshot.companies],
  );

  return (
    <div className="grid gap-5 xl:grid-cols-[1.14fr_0.86fr]">
      <section className="grid gap-5">
        {/* ── Tabs ── */}
        <div className="flex border-b border-[var(--color-line)]">
          {[
            ["queue", "Approval queue"],
            ["bulk", "Bulk containers"],
            ["strip", "Stripping"],
            ["rail", "Railway"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value as "queue" | "bulk" | "strip" | "rail")}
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

        {tab === "queue" ? (
          <div className="grid gap-3">
            {snapshot.pendingRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-line)] px-6 py-10 text-center text-sm text-[var(--color-muted)]">
                No pending approvals right now.
              </div>
            ) : (
              snapshot.pendingRequests.map((request) => (
                <ApprovalCard key={request.id} request={request} />
              ))
            )}
          </div>
        ) : null}

        {tab === "bulk" ? (
          <form
            action={bulkActionState}
            className="grid gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-card)] p-5"
          >
            <div>
              <p className="font-display text-xl font-semibold tracking-wide uppercase">
                Log bulk container batch
              </p>
              <p className="mt-0.5 text-sm text-[var(--color-muted)]">
                Capture grouped container arrivals in one operation record.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Select
                label="Company"
                name="companyId"
                defaultValue={companyOptions[0]?.value}
                options={companyOptions}
              />
              <Field
                label="Reference"
                name="reference"
                placeholder="BULK-APR-042"
              />
            </div>
            <Textarea
              label="Container numbers"
              name="containerNumbers"
              rows={6}
              placeholder={"MSCU1234567\nTLLU9988776\nEnter one number per line"}
            />
            <Textarea
              label="Notes"
              name="note"
              placeholder="Yard block, seal check, or truck convoy details"
            />
            <Feedback state={bulkState} />
            <PendingButton>Record Bulk Operation</PendingButton>
          </form>
        ) : null}

        {tab === "strip" ? (
          <form
            action={strippingActionState}
            className="grid gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-card)] p-5"
          >
            <div>
              <p className="font-display text-xl font-semibold tracking-wide uppercase">
                Register stripping job
              </p>
              <p className="mt-0.5 text-sm text-[var(--color-muted)]">
                Track container stripping, condition, and rail tie-ins.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Select
                label="Company"
                name="companyId"
                defaultValue={companyOptions[0]?.value}
                options={companyOptions}
              />
              <Field
                label="Container number"
                name="containerNumber"
                placeholder="OOLU4455667"
              />
            </div>
            <Field
              label="Cargo condition"
              name="cargoCondition"
              placeholder="Dry cargo, no damage, seal intact"
            />
            <Field
              label="Rail reference"
              name="railReference"
              placeholder="RAIL-17"
            />
            <Textarea
              label="Notes"
              name="notes"
              placeholder="Shift, stripping bay, or cargo handling detail"
            />
            <Feedback state={strippingState} />
            <PendingButton>Save Stripping Log</PendingButton>
          </form>
        ) : null}

        {tab === "rail" ? (
          <form
            action={railActionState}
            className="grid gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-card)] p-5"
          >
            <div>
              <p className="font-display text-xl font-semibold tracking-wide uppercase">
                Plan railway dispatch
              </p>
              <p className="mt-0.5 text-sm text-[var(--color-muted)]">
                Record wagon assignment and inland destination for rail movement.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Select
                label="Company"
                name="companyId"
                defaultValue={companyOptions[0]?.value}
                options={companyOptions}
              />
              <Field
                label="Container number"
                name="containerNumber"
                placeholder="SEGU1122334"
              />
              <Field label="Wagon number" name="wagonNumber" placeholder="WG-4021" />
              <Field
                label="Destination"
                name="destination"
                placeholder="Kyiv inland depot"
              />
            </div>
            <Field
              label="Departure window"
              name="departureWindow"
              placeholder="01 Apr 21:00 - 02 Apr 03:00"
            />
            <Textarea
              label="Notes"
              name="notes"
              placeholder="Track slot, escort note, or customs instruction"
            />
            <Feedback state={railState} />
            <PendingButton>Save Railway Movement</PendingButton>
          </form>
        ) : null}
      </section>

      <aside className="grid gap-3 content-start">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          <Stat label="Pending approvals" value={snapshot.stats.pendingApprovals} accent="var(--color-accent)" />
          <Stat label="Bulk logs" value={snapshot.stats.bulkLogs} />
          <Stat label="Strip jobs" value={snapshot.stats.stripJobs} />
          <Stat label="Rail plans" value={snapshot.stats.railPlans} accent="var(--color-success)" />
        </div>
        <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-card)] p-4">
          <p className="text-xs font-medium text-[var(--color-muted)]">
            Latest bulk records
          </p>
          <div className="mt-3 grid gap-2">
            {snapshot.bulkOperations.length === 0 ? (
              <p className="text-sm text-[var(--color-muted)]">
                No bulk entries yet.
              </p>
            ) : (
              snapshot.bulkOperations.map((record) => (
                <div
                  key={record.id}
                  className="rounded-lg border border-[var(--color-line)] bg-[rgba(255,255,255,0.015)] p-3 text-sm transition-colors hover:border-[rgba(255,255,255,0.1)]"
                >
                  <p className="font-display font-semibold tracking-wide uppercase">
                    {record.reference}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                    {record.companyName} &middot; {record.containerCount} containers
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
