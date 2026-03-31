"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

import type { ActionState } from "@/app/lib/types";

export function formatDate(value: number | null) {
  if (!value) {
    return "No recent activity";
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function PendingButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--color-accent)] px-5 py-2.5 text-[13px] font-semibold tracking-wide text-[#0d1117] uppercase transition-all duration-150 hover:bg-[var(--color-accent-hover)] hover:shadow-[0_4px_16px_rgba(212,145,74,0.25)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${className ?? ""}`}
      disabled={pending}
    >
      {pending ? (
        <>
          <span className="inline-block h-3.5 w-3.5 rounded-full border-2 border-[#0d1117] border-t-transparent animate-spin" />
          Processing
        </>
      ) : children}
    </button>
  );
}

export function Feedback({ state }: { state: ActionState }) {
  if (state.status === "idle" || !state.message) {
    return null;
  }

  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg border-l-[3px] px-4 py-3 text-sm ${
        state.status === "success"
          ? "border-l-[var(--color-success)] bg-[rgba(61,186,120,0.06)] text-[var(--color-success)]"
          : "border-l-[var(--color-danger)] bg-[rgba(224,85,85,0.06)] text-[var(--color-danger)]"
      }`}
    >
      {state.message}
    </div>
  );
}

export function Field({
  label,
  name,
  type = "text",
  placeholder,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  defaultValue?: string;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-xs font-medium text-[var(--color-muted)]">{label}</span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="h-10 rounded-lg border border-[var(--color-line)] bg-[rgba(255,255,255,0.02)] px-3 text-sm text-[var(--color-foreground)] outline-none transition-all duration-150 placeholder:text-[rgba(107,123,143,0.5)] focus:border-[rgba(212,145,74,0.4)] focus:bg-[rgba(255,255,255,0.03)]"
      />
    </label>
  );
}

export function Textarea({
  label,
  name,
  placeholder,
  rows = 4,
}: {
  label: string;
  name: string;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-xs font-medium text-[var(--color-muted)]">{label}</span>
      <textarea
        name={name}
        placeholder={placeholder}
        rows={rows}
        className="rounded-lg border border-[var(--color-line)] bg-[rgba(255,255,255,0.02)] px-3 py-2.5 text-sm text-[var(--color-foreground)] outline-none transition-all duration-150 placeholder:text-[rgba(107,123,143,0.5)] focus:border-[rgba(212,145,74,0.4)] focus:bg-[rgba(255,255,255,0.03)]"
      />
    </label>
  );
}

export function Select({
  label,
  name,
  options,
  defaultValue,
}: {
  label: string;
  name: string;
  options: Array<{ label: string; value: string }>;
  defaultValue?: string;
}) {
  const fallbackValue = defaultValue ?? options[0]?.value ?? "";
  const [selectedValue, setSelectedValue] = useState(fallbackValue);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedValue(fallbackValue);
  }, [fallbackValue]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const selectedOption =
    options.find((option) => option.value === selectedValue) ?? options[0] ?? null;

  return (
    <label className="grid gap-1.5">
      <span className="text-xs font-medium text-[var(--color-muted)]">{label}</span>
      <div className="relative" ref={containerRef}>
        <input type="hidden" name={name} value={selectedValue} />
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="flex h-10 w-full items-center justify-between rounded-lg border border-[var(--color-line)] bg-[rgba(255,255,255,0.02)] px-3 text-left text-sm text-[var(--color-foreground)] outline-none transition-all duration-150 hover:border-[rgba(255,255,255,0.12)] focus:border-[rgba(212,145,74,0.4)]"
        >
          <span>{selectedOption?.label ?? "Select option"}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={`h-3.5 w-3.5 text-[var(--color-muted)] transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 7.5 10 12.5 15 7.5" />
          </svg>
        </button>

        {open ? (
          <div
            role="listbox"
            className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-[var(--color-line)] bg-[var(--color-card-elevated)] shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
          >
            {options.map((option) => {
              const isSelected = option.value === selectedValue;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedValue(option.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-[rgba(212,145,74,0.1)] text-[var(--color-accent)]"
                      : "text-[var(--color-foreground)] hover:bg-[rgba(255,255,255,0.04)]"
                  }`}
                >
                  <span>{option.label}</span>
                  {isSelected ? (
                    <svg className="h-3.5 w-3.5 text-[var(--color-accent)]" viewBox="0 0 16 16" fill="currentColor">
                      <path d="M13.78 4.22a.75.75 0 010 1.06l-7.25 7.25a.75.75 0 01-1.06 0L2.22 9.28a.75.75 0 011.06-1.06L6 10.94l6.72-6.72a.75.75 0 011.06 0z" />
                    </svg>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </label>
  );
}

export function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: string;
}) {
  const hasAccent = !!accent;
  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-[var(--color-line)] bg-[var(--color-card)] p-4 ${hasAccent ? "border-l-[3px]" : ""}`}
      style={hasAccent ? { borderLeftColor: accent } : undefined}
    >
      <p className="text-xs font-medium text-[var(--color-muted)]">{label}</p>
      <p
        className="mt-1 font-display text-2xl font-semibold uppercase"
        style={{ color: accent ?? "var(--color-foreground)" }}
      >
        {value}
      </p>
    </div>
  );
}
