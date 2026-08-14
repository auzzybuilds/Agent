import { AgentRecord, MessageRecord, ReportRecord, TaskRecord } from "./types";

async function request<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`${init?.method ?? "GET"} ${path} failed (${res.status}): ${body}`);
  }
  return res.json() as Promise<T>;
}

export function createApiClient(baseUrl: string) {
  return {
    health: () => request<{ status: string; mockMode: boolean; agentCount: number }>(baseUrl, "/api/health"),

    getMessages: (conversationId = "default") =>
      request<{ messages: MessageRecord[] }>(baseUrl, `/api/chat?conversationId=${conversationId}`),

    sendMessage: (message: string, conversationId = "default") =>
      request<{ message: MessageRecord; task: TaskRecord; routedTo: { agentId: string; agentName: string } }>(
        baseUrl,
        "/api/chat",
        { method: "POST", body: JSON.stringify({ message, conversationId }) }
      ),

    getAgents: () => request<{ agents: AgentRecord[] }>(baseUrl, "/api/agents"),

    getAgent: (id: string) => request<{ agent: AgentRecord; tasks: TaskRecord[] }>(baseUrl, `/api/agents/${id}`),

    createAgent: (input: {
      name: string;
      title: string;
      description: string;
      systemPrompt: string;
      keywords?: string[];
    }) =>
      request<{ agent: AgentRecord }>(baseUrl, "/api/agents", { method: "POST", body: JSON.stringify(input) }),

    approveTask: (agentId: string, taskId: string) =>
      request<{ task: TaskRecord }>(baseUrl, `/api/agents/${agentId}/tasks/${taskId}/approve`, { method: "POST" }),

    getTasks: (status?: string) =>
      request<{ tasks: TaskRecord[] }>(baseUrl, `/api/tasks${status ? `?status=${status}` : ""}`),

    getReports: () => request<{ reports: ReportRecord[] }>(baseUrl, "/api/reports"),

    generateReport: () =>
      request<{ report: ReportRecord }>(baseUrl, "/api/reports/generate", { method: "POST", body: JSON.stringify({}) }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
