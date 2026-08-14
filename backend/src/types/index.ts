export type AgentRole =
  | "ceo"
  | "coo"
  | "cfo"
  | "marketing_manager"
  | "social_media_manager"
  | "financial_manager"
  | "custom";

export type AgentStatus = "idle" | "working" | "offline";

export interface AgentRecord {
  id: string;
  name: string;
  role: AgentRole;
  title: string;
  description: string;
  systemPrompt: string;
  status: AgentStatus;
  createdAt: string;
  builtIn: boolean;
}

export type TaskStatus = "pending" | "in_progress" | "completed" | "failed" | "needs_approval";

export interface TaskRecord {
  id: string;
  agentId: string;
  title: string;
  input: string;
  output?: string;
  status: TaskStatus;
  requiresApproval: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MessageRole = "user" | "assistant" | "system";

export interface MessageRecord {
  id: string;
  conversationId: string;
  role: MessageRole;
  agentId?: string;
  content: string;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  periodStart: string;
  periodEnd: string;
  summary: string;
  agentBreakdown: Array<{
    agentId: string;
    agentName: string;
    tasksCompleted: number;
    tasksPending: number;
    tasksFailed: number;
  }>;
  createdAt: string;
}
