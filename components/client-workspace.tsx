"use client";

import { useActionState, useState } from "react";

import { submitContainerRequestAction } from "@/app/actions";
import type { ActionState, ClientSnapshot } from "@/app/lib/types";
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

export function ClientWorkspace({ snapshot }: { snapshot: ClientSnapshot }) {
  const [tab, setTab] = useState<"submit" | "history">("submit");
  const [state, action] = useActionState(
    submitContainerRequestAction,
    emptyState,
  );

  return (
    <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
      <section className="grid gap-5">
        {/* ── Tabs ── */}
        <div className="flex border-b border-[var(--color-line)]">
          {[
            ["submit", "Submit container"],
            ["history", "Approval history"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value as "submit" | "history")}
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

        {tab === "submit" ? (
          <form
            action={action}
            className="grid gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-card)] p-5"
          >
            <div>
              <p className="font-display text-xl font-semibold tracking-wide uppercase">
                Add container for approval
              </p>
              <p className="mt-0.5 text-sm text-[var(--color-muted)]">
                Route a new container through the gate approval queue.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Field
                label="Container number"
                name="containerNumber"
                placeholder="MSCU1234567"
              />
              <Select
                label="Size / type"
                name="containerSize"
                defaultValue="40HC"
                options={[
                  { label: "20DC", value: "20DC" },
                  { label: "40HC", value: "40HC" },
                  { label: "45HC", value: "45HC" },
                ]}
              />
              <Select
                label="Transport mode"
                name="transportMode"
                defaultValue="truck"
                options={[
                  { label: "Truck gate", value: "truck" },
                  { label: "Railway handoff", value: "railway" },
                ]}
              />
              <Field label="ETA" name="eta" type="datetime-local" />
            </div>
            <Textarea
              label="Cargo description"
              name="cargoDescription"
              placeholder="Steel coils for inland distribution"
            />
            <Textarea
              label="Notes"
              name="notes"
              placeholder="Seal number, truck plate, or rail prep details"
            />
            <Feedback state={state} />
            <PendingButton>Send To Gate Queue</PendingButton>
          </form>
        ) : (
          <div className="grid gap-3">
            {snapshot.requests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-line)] px-6 py-10 text-center text-sm text-[var(--color-muted)]">
                No container submissions yet.
              </div>
            ) : (
              snapshot.requests.map((request) => (
                <article
                  key={request.id}
                  className="rounded-xl border border-[var(--color-line)] bg-[var(--color-card)] p-4 transition-colors hover:border-[rgba(255,255,255,0.1)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg font-semibold tracking-wide uppercase">
                        {request.containerNumber}
                      </p>
                      <p className="mt-0.5 text-sm text-[var(--color-muted)]">
                        {request.containerSize} &middot; {request.cargoDescription}
                      </p>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${
                        request.status === "approved"
                          ? "bg-[rgba(61,186,120,0.1)] text-[var(--color-success)]"
                          : "bg-[rgba(212,145,74,0.1)] text-[var(--color-accent)]"
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--color-muted)]">
                    <span>Mode: {request.transportMode}</span>
                    <span>Submitted: {formatDate(request.createdAt)}</span>
                    <span>Approved: {formatDate(request.approvedAt)}</span>
                  </div>
                  {request.approvalNote ? (
                    <p className="mt-2 text-sm text-[var(--color-foreground)]">
                      Approval note: {request.approvalNote}
                    </p>
                  ) : null}
                </article>
              ))
            )}
          </div>
        )}
      </section>

      <aside className="grid gap-3 content-start">
        <Stat label="Awaiting" value={snapshot.stats.awaiting} accent="var(--color-accent)" />
        <Stat label="Approved" value={snapshot.stats.approved} accent="var(--color-success)" />
        <Stat label="Company lane" value={snapshot.stats.company} />
        <div className="rounded-lg border border-[var(--color-line)] bg-[var(--color-card)] p-4">
          <p className="text-xs font-medium text-[var(--color-muted)]">
            Last request update
          </p>
          <p className="mt-1.5 font-display text-lg font-semibold text-[var(--color-foreground)]">
            {formatDate(snapshot.stats.lastUpdate)}
          </p>
        </div>
      </aside>
    </div>
  );
}
