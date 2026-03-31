export type UserRole = "administrator" | "client" | "clerk";

export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
};

export type CompanyOption = {
  id: string;
  name: string;
  code: string | null;
};

export type RequestRecord = {
  id: string;
  containerNumber: string;
  containerSize: string;
  cargoDescription: string;
  transportMode: "truck" | "railway";
  eta: string | null;
  notes: string | null;
  status: "pending" | "approved";
  approvalNote: string | null;
  createdAt: number;
  approvedAt: number | null;
  companyName: string;
  requestedByName: string;
};

export type BulkRecord = {
  id: string;
  reference: string;
  companyName: string;
  createdAt: number;
  containerCount: number;
  note: string | null;
};

export type StrippingRecord = {
  id: string;
  containerNumber: string;
  cargoCondition: string;
  railReference: string | null;
  companyName: string;
  createdAt: number;
};

export type RailwayRecord = {
  id: string;
  containerNumber: string;
  wagonNumber: string;
  destination: string;
  departureWindow: string;
  companyName: string;
  createdAt: number;
};

export type PendingUserRecord = {
  id: string;
  fullName: string;
  email: string;
  requestedCompanyName: string | null;
  createdAt: number;
};

export type TeamMemberRecord = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  companyName: string | null;
  createdAt: number;
};

type BaseSnapshot = {
  user: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    companyName: string | null;
  };
  companies: CompanyOption[];
};

export type ClientSnapshot = BaseSnapshot & {
  role: "client";
  stats: {
    awaiting: number;
    approved: number;
    company: string;
    lastUpdate: number | null;
  };
  requests: RequestRecord[];
};

export type ClerkSnapshot = BaseSnapshot & {
  role: "clerk";
  stats: {
    pendingApprovals: number;
    bulkLogs: number;
    stripJobs: number;
    railPlans: number;
  };
  pendingRequests: RequestRecord[];
  bulkOperations: BulkRecord[];
  strippingOperations: StrippingRecord[];
  railwayOperations: RailwayRecord[];
};

export type AdministratorSnapshot = BaseSnapshot & {
  role: "administrator";
  stats: {
    pendingUsers: number;
    activeCompanies: number;
    activeUsers: number;
    openRequests: number;
  };
  pendingUsers: PendingUserRecord[];
  teamMembers: TeamMemberRecord[];
};

export type PortalSnapshot =
  | ClientSnapshot
  | ClerkSnapshot
  | AdministratorSnapshot;
