export type Attention = "any" | "unfinished" | "pending" | "missing" | "multiple" | "recent";
export type AttemptView = "attempt" | "participant" | "package";
export type AttemptScope = "full" | "listening" | "structure" | "reading";
export type AttemptQuery = {
  view: AttemptView;
  page: number;
  q?: string;
  status?: "" | "in_progress" | "completed" | "archived";
  scope?: AttemptScope | "";
  from?: string;
  to?: string;
  attention?: Attention | "";
  actorId?: string;
  resourceId?: string;
  csv?: boolean;
};
export type AttemptRow = {
  id: string; actorId: string; name: string; email: string;
  resourceId: string; resourceTitle: string; packageCode: string; packageVersion: number;
  assignmentId: string; assignmentTitle: string; number: number;
  scope: AttemptScope; status: "in_progress" | "completed" | "archived";
  currentSection: string; createdAt: string; completedAt: string | null;
  archivedAt: string | null; activityAt: string; activitySource: string;
  flags: Exclude<Attention,"any">[]; hasConversation: boolean;
  attemptCount: number; participantCount: number; packageCount: number;
  inProgressCount: number; assignmentCount: number;
  retakeCount: number; pendingSections: string[];
  assignedResourceId: string; scoreLabel: string | null;
  retries: Array<{ id:string; section:string; number:number; teacherIssuedRestart:boolean; status:string; createdAt:string; completedAt:string|null; archivedAt:string|null }>;
};
export type AttemptPage = {
  contractVersion: "attempt-history.v1";
  rows: AttemptRow[]; page: number; total: number; pageSize: number;
  packages: {id:string;title:string}[]; counts: Record<Attention,number>;
};
