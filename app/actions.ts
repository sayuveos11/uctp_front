"use server";

import { fetchMutation } from "convex/nextjs";
import { anyApi as api } from "convex/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  clearSessionCookie,
  getSessionTokenHash,
  setSessionCookie,
} from "@/app/lib/session";
import type { ActionState } from "@/app/lib/types";

const idleState: ActionState = { status: "idle" };

const loginSchema = z.object({
  email: z.email("Use a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const registerSchema = z.object({
  fullName: z.string().min(2, "Enter the operator's full name."),
  email: z.email("Use a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Za-z]/, "Password must include a letter.")
    .regex(/[0-9]/, "Password must include a number."),
  requestedCompanyName: z.string().optional(),
});

const containerSchema = z.object({
  containerNumber: z
    .string()
    .min(4, "Container number is too short.")
    .max(32, "Container number is too long."),
  containerSize: z.string().min(2, "Select a size and type."),
  cargoDescription: z.string().min(3, "Describe the cargo."),
  transportMode: z.union([z.literal("truck"), z.literal("railway")]),
  eta: z.string().optional(),
  notes: z.string().optional(),
});

const approvalSchema = z.object({
  requestId: z.string().min(1),
  approvalNote: z.string().optional(),
});

const bulkSchema = z.object({
  companyId: z.string().optional(),
  reference: z.string().min(3, "Enter a bulk reference."),
  containerNumbers: z
    .string()
    .min(4, "Add at least one container number."),
  note: z.string().optional(),
});

const strippingSchema = z.object({
  companyId: z.string().optional(),
  containerNumber: z.string().min(4, "Container number is required."),
  cargoCondition: z.string().min(3, "Describe cargo condition."),
  railReference: z.string().optional(),
  notes: z.string().optional(),
});

const railwaySchema = z.object({
  companyId: z.string().optional(),
  containerNumber: z.string().min(4, "Container number is required."),
  wagonNumber: z.string().min(2, "Wagon number is required."),
  destination: z.string().min(2, "Destination is required."),
  departureWindow: z.string().min(2, "Departure window is required."),
  notes: z.string().optional(),
});

const approveUserSchema = z.object({
  userId: z.string().min(1),
  role: z.union([z.literal("client"), z.literal("clerk")]),
  companyId: z.string().min(1, "Select a company."),
});

const companySchema = z.object({
  name: z.string().min(2, "Company name is required."),
  code: z.string().optional(),
});

function messageFromError(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

function logActionError(actionName: string, error: unknown) {
  console.error(`[${actionName}]`, error);
}

function optionalString(value: FormDataEntryValue | null) {
  const stringValue = typeof value === "string" ? value.trim() : "";
  return stringValue.length > 0 ? stringValue : undefined;
}

async function requireSessionHash() {
  const sessionTokenHash = await getSessionTokenHash();
  if (!sessionTokenHash) {
    throw new Error("Your session has expired. Please log in again.");
  }
  return sessionTokenHash;
}

export async function loginAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Invalid login details.",
    };
  }

  try {
    const result = await fetchMutation(api.auth.loginUser, parsed.data);
    await setSessionCookie(result.sessionToken, result.expiresAt);
    revalidatePath("/");
  } catch (error) {
    logActionError("loginAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }

  redirect("/");
}

export async function registerAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    requestedCompanyName: optionalString(formData.get("requestedCompanyName")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ?? "Check the registration details.",
    };
  }

  try {
    const result = await fetchMutation(api.auth.registerUser, parsed.data);
    revalidatePath("/");
    return {
      status: "success",
      message: result.message,
    };
  } catch (error) {
    logActionError("registerAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }
}

export async function logoutAction() {
  const sessionTokenHash = await getSessionTokenHash();

  if (sessionTokenHash) {
    await fetchMutation(api.auth.invalidateSession, { sessionTokenHash });
  }

  await clearSessionCookie();
  revalidatePath("/");
  redirect("/");
}

export async function submitContainerRequestAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = containerSchema.safeParse({
    containerNumber: formData.get("containerNumber"),
    containerSize: formData.get("containerSize"),
    cargoDescription: formData.get("cargoDescription"),
    transportMode: formData.get("transportMode"),
    eta: optionalString(formData.get("eta")),
    notes: optionalString(formData.get("notes")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Check the container request details.",
    };
  }

  try {
    await fetchMutation(api.portal.submitContainerRequest, {
      sessionTokenHash: await requireSessionHash(),
      ...parsed.data,
    });
    revalidatePath("/");
    return {
      status: "success",
      message: "Container request sent for approval.",
    };
  } catch (error) {
    logActionError("submitContainerRequestAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }
}

export async function approveContainerAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = approvalSchema.safeParse({
    requestId: formData.get("requestId"),
    approvalNote: optionalString(formData.get("approvalNote")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "The approval payload is incomplete.",
    };
  }

  try {
    await fetchMutation(api.portal.approveContainerRequest, {
      sessionTokenHash: await requireSessionHash(),
      requestId: parsed.data.requestId as never,
      approvalNote: parsed.data.approvalNote,
    });
    revalidatePath("/");
    return {
      status: "success",
      message: "Container approved for terminal entry.",
    };
  } catch (error) {
    logActionError("approveContainerAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }
}

export async function recordBulkAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = bulkSchema.safeParse({
    companyId: optionalString(formData.get("companyId")),
    reference: formData.get("reference"),
    containerNumbers: formData.get("containerNumbers"),
    note: optionalString(formData.get("note")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Check the bulk operation.",
    };
  }

  const containerNumbers = parsed.data.containerNumbers
    .split(/[\n,]+/)
    .map((value) => value.trim())
    .filter(Boolean);

  if (containerNumbers.length === 0) {
    return {
      status: "error",
      message: "Add at least one container number.",
    };
  }

  try {
    await fetchMutation(api.portal.recordBulkOperation, {
      sessionTokenHash: await requireSessionHash(),
      companyId: parsed.data.companyId as never,
      reference: parsed.data.reference,
      containerNumbers,
      note: parsed.data.note,
    });
    revalidatePath("/");
    return {
      status: "success",
      message: "Bulk container batch logged.",
    };
  } catch (error) {
    logActionError("recordBulkAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }
}

export async function recordStrippingAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = strippingSchema.safeParse({
    companyId: optionalString(formData.get("companyId")),
    containerNumber: formData.get("containerNumber"),
    cargoCondition: formData.get("cargoCondition"),
    railReference: optionalString(formData.get("railReference")),
    notes: optionalString(formData.get("notes")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ?? "Check the stripping operation.",
    };
  }

  try {
    await fetchMutation(api.portal.recordStrippingOperation, {
      sessionTokenHash: await requireSessionHash(),
      companyId: parsed.data.companyId as never,
      containerNumber: parsed.data.containerNumber,
      cargoCondition: parsed.data.cargoCondition,
      railReference: parsed.data.railReference,
      notes: parsed.data.notes,
    });
    revalidatePath("/");
    return {
      status: "success",
      message: "Stripping operation recorded.",
    };
  } catch (error) {
    logActionError("recordStrippingAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }
}

export async function recordRailwayAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = railwaySchema.safeParse({
    companyId: optionalString(formData.get("companyId")),
    containerNumber: formData.get("containerNumber"),
    wagonNumber: formData.get("wagonNumber"),
    destination: formData.get("destination"),
    departureWindow: formData.get("departureWindow"),
    notes: optionalString(formData.get("notes")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ?? "Check the railway movement details.",
    };
  }

  try {
    await fetchMutation(api.portal.recordRailwayOperation, {
      sessionTokenHash: await requireSessionHash(),
      companyId: parsed.data.companyId as never,
      containerNumber: parsed.data.containerNumber,
      wagonNumber: parsed.data.wagonNumber,
      destination: parsed.data.destination,
      departureWindow: parsed.data.departureWindow,
      notes: parsed.data.notes,
    });
    revalidatePath("/");
    return {
      status: "success",
      message: "Railway movement logged.",
    };
  } catch (error) {
    logActionError("recordRailwayAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }
}

export async function approveUserAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = approveUserSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
    companyId: formData.get("companyId"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ?? "Choose a role and company first.",
    };
  }

  try {
    await fetchMutation(api.portal.approveUser, {
      sessionTokenHash: await requireSessionHash(),
      userId: parsed.data.userId as never,
      role: parsed.data.role,
      companyId: parsed.data.companyId as never,
    });
    revalidatePath("/");
    return {
      status: "success",
      message: "User approved and assigned.",
    };
  } catch (error) {
    logActionError("approveUserAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }
}

export async function createCompanyAction(
  _previousState: ActionState = idleState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = companySchema.safeParse({
    name: formData.get("name"),
    code: optionalString(formData.get("code")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Company details are required.",
    };
  }

  try {
    await fetchMutation(api.portal.createCompany, {
      sessionTokenHash: await requireSessionHash(),
      ...parsed.data,
    });
    revalidatePath("/");
    return {
      status: "success",
      message: "Company added to the terminal roster.",
    };
  } catch (error) {
    logActionError("createCompanyAction", error);
    return {
      status: "error",
      message: messageFromError(error),
    };
  }
}
