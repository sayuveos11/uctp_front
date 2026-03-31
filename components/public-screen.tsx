"use client";

import { useActionState, useState } from "react";

import { loginAction, registerAction } from "@/app/actions";
import { Field, Feedback, PendingButton, Stat } from "@/components/portal-ui";
import type { ActionState } from "@/app/lib/types";

const emptyState: ActionState = { status: "idle" };

export function PublicScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loginState, loginActionState] = useActionState(loginAction, emptyState);
  const [registerState, registerActionState] = useActionState(
    registerAction,
    emptyState,
  );

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.15fr_0.85fr]">
      {/* ── Hero panel ── */}
      <section className="relative overflow-hidden border-b border-[var(--color-line)] px-6 py-10 sm:px-10 lg:border-r lg:border-b-0 lg:px-14 lg:py-14">
        {/* dot grid */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.035]" style={{ backgroundImage: "radial-gradient(circle, currentColor 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        {/* warm glow */}
        <div className="pointer-events-none absolute -top-32 -left-32 h-[500px] w-[500px] rounded-full bg-[radial-gradient(circle,rgba(212,145,74,0.08),transparent_65%)]" />

        <div className="relative flex h-full flex-col justify-between gap-14">
          <div className="grid gap-5 anim-in">
            <div className="flex items-center gap-2.5">
              <div className="h-2 w-2 rounded-full bg-[var(--color-accent)]" />
              <span className="text-xs font-semibold tracking-wide text-[var(--color-accent)] uppercase">
                Unified Container Terminal Portal
              </span>
            </div>
            <h1 className="max-w-3xl font-display text-5xl leading-[0.92] font-bold tracking-[0.04em] uppercase sm:text-6xl lg:text-7xl anim-in-d1">
              Gate control for container flow, approvals, and rail handoff.
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-[var(--color-muted)] sm:text-base anim-in-d2">
              One shared operations surface for clients requesting entry,
              clerks clearing terminal activity, and administrators assigning
              each operator to the right company lane.
            </p>
          </div>

          <div className="grid gap-3 anim-in-d3 sm:grid-cols-3">
            <Stat label="Client" value="Submit for approval" accent="var(--color-accent)" />
            <Stat label="Clerk" value="Approve + record ops" />
            <Stat label="Admin" value="Approve users" accent="var(--color-success)" />
          </div>
        </div>
      </section>

      {/* ── Auth panel ── */}
      <section className="flex items-center px-6 py-10 sm:px-10 lg:px-12">
        <div className="mx-auto w-full max-w-md anim-in-d2">
          {/* tab toggle */}
          <div className="mb-6 flex border-b border-[var(--color-line)]">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`relative px-4 pb-3 text-sm font-semibold tracking-wide uppercase transition-colors ${
                mode === "login"
                  ? "text-[var(--color-accent)]"
                  : "text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
              }`}
            >
              Login
              {mode === "login" && (
                <span className="absolute bottom-0 left-0 h-[2px] w-full bg-[var(--color-accent)]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`relative px-4 pb-3 text-sm font-semibold tracking-wide uppercase transition-colors ${
                mode === "register"
                  ? "text-[var(--color-accent)]"
                  : "text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
              }`}
            >
              Register
              {mode === "register" && (
                <span className="absolute bottom-0 left-0 h-[2px] w-full bg-[var(--color-accent)]" />
              )}
            </button>
          </div>

          {mode === "login" ? (
            <form action={loginActionState} className="grid gap-4">
              <div className="mb-1">
                <p className="font-display text-2xl font-semibold tracking-wide uppercase">
                  Sign in to the control deck
                </p>
                <p className="mt-1 text-sm text-[var(--color-muted)]">
                  Use your approved operator account to open the correct
                  terminal workspace.
                </p>
              </div>
              <Field label="Email" name="email" type="email" placeholder="agent@company.com" />
              <Field label="Password" name="password" type="password" placeholder="Minimum 8 characters" />
              <Feedback state={loginState} />
              <PendingButton className="mt-1 w-full">Open Workspace</PendingButton>
            </form>
          ) : (
            <form action={registerActionState} className="grid gap-4">
              <div className="mb-1">
                <p className="font-display text-2xl font-semibold tracking-wide uppercase">
                  Request access
                </p>
                <p className="mt-1 text-sm text-[var(--color-muted)]">
                  Register once, then wait for an administrator to assign your
                  company and role.
                </p>
              </div>
              <Field label="Full name" name="fullName" placeholder="Olena Marchenko" />
              <Field label="Email" name="email" type="email" placeholder="operator@company.com" />
              <Field label="Password" name="password" type="password" placeholder="Create a strong password" />
              <Field label="Requested company" name="requestedCompanyName" placeholder="Baltic Container Lines" />
              <Feedback state={registerState} />
              <PendingButton className="mt-1 w-full">Submit Registration</PendingButton>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
