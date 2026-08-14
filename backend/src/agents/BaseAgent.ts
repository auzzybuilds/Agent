import { nanoid } from "nanoid";
import { complete } from "../services/llm";
import { tasksStore } from "../db/repository";
import { AgentRecord, AgentRole, TaskRecord } from "../types";
import { broadcast } from "../ws";

export interface AgentDefinition {
  id?: string;
  name: string;
  role: AgentRole;
  title: string;
  description: string;
  systemPrompt: string;
  /** Tasks matching these keywords route to this agent when the CEO delegator uses heuristic routing. */
  keywords?: string[];
  builtIn?: boolean;
  /** Actions with real-world financial/legal/public consequences should require human approval. */
  requiresApprovalByDefault?: boolean;
}

/**
 * Base class for every role-based agent (CEO, COO, Marketing Manager, etc.).
 * Concrete agents can override `handleTask` for custom tool use; by default
 * a task is handled by asking the LLM (or mock) using the agent's system prompt.
 */
export class BaseAgent {
  readonly record: AgentRecord;
  readonly keywords: string[];
  readonly requiresApprovalByDefault: boolean;

  constructor(def: AgentDefinition) {
    this.record = {
      id: def.id ?? nanoid(10),
      name: def.name,
      role: def.role,
      title: def.title,
      description: def.description,
      systemPrompt: def.systemPrompt,
      status: "idle",
      createdAt: new Date().toISOString(),
      builtIn: def.builtIn ?? false,
    };
    this.keywords = def.keywords ?? [];
    this.requiresApprovalByDefault = def.requiresApprovalByDefault ?? false;
  }

  async createTask(title: string, input: string): Promise<TaskRecord> {
    const now = new Date().toISOString();
    const task: TaskRecord = {
      id: nanoid(12),
      agentId: this.record.id,
      title,
      input,
      status: "pending",
      requiresApproval: this.requiresApprovalByDefault,
      createdAt: now,
      updatedAt: now,
    };
    tasksStore.upsert(task);
    broadcast({ type: "task.created", task });

    // Fire and forget; results stream back over the WebSocket + are polled via REST.
    void this.runTask(task);

    return task;
  }

  private async runTask(task: TaskRecord): Promise<void> {
    this.setStatus("working");
    task.status = task.requiresApproval ? "needs_approval" : "in_progress";
    task.updatedAt = new Date().toISOString();
    tasksStore.upsert(task);
    broadcast({ type: "task.updated", task });

    if (task.status === "needs_approval") {
      this.setStatus("idle");
      return;
    }

    try {
      const output = await this.handleTask(task);
      task.output = output;
      task.status = "completed";
    } catch (err) {
      task.output = err instanceof Error ? err.message : String(err);
      task.status = "failed";
    }

    task.updatedAt = new Date().toISOString();
    tasksStore.upsert(task);
    broadcast({ type: "task.updated", task });
    this.setStatus("idle");
  }

  /** Approve a task that was held for human sign-off, then execute it. */
  async approveTask(task: TaskRecord): Promise<void> {
    task.status = "in_progress";
    task.updatedAt = new Date().toISOString();
    tasksStore.upsert(task);
    broadcast({ type: "task.updated", task });
    await this.runTask({ ...task, requiresApproval: false });
  }

  /** Default behavior: delegate reasoning to the LLM using this agent's persona. */
  protected async handleTask(task: TaskRecord): Promise<string> {
    return complete({
      systemPrompt: this.record.systemPrompt,
      userMessage: `${task.title}\n\n${task.input}`,
    });
  }

  private setStatus(status: AgentRecord["status"]): void {
    this.record.status = status;
    broadcast({ type: "agent.status", agentId: this.record.id, status });
  }
}
