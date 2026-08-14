import { Router } from "express";
import { z } from "zod";
import { agentRegistry } from "../agents/AgentRegistry";
import { tasksStore } from "../db/repository";

export const agentsRouter = Router();

agentsRouter.get("/", (_req, res) => {
  res.json({
    agents: agentRegistry.list().map((a) => a.record),
  });
});

agentsRouter.get("/:id", (req, res) => {
  const agent = agentRegistry.get(req.params.id);
  if (!agent) return res.status(404).json({ error: "Agent not found" });
  const tasks = tasksStore.find((t) => t.agentId === agent.record.id);
  res.json({ agent: agent.record, tasks });
});

const spawnSchema = z.object({
  name: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  systemPrompt: z.string().min(1),
  keywords: z.array(z.string()).optional(),
  requiresApprovalByDefault: z.boolean().optional(),
});

/** Create a brand new agent role on demand, e.g. "Head of Partnerships" or "PR Manager". */
agentsRouter.post("/", (req, res) => {
  const parsed = spawnSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const agent = agentRegistry.spawn({ ...parsed.data, role: "custom" });
  res.status(201).json({ agent: agent.record });
});

agentsRouter.post("/:id/tasks/:taskId/approve", async (req, res) => {
  const agent = agentRegistry.get(req.params.id);
  if (!agent) return res.status(404).json({ error: "Agent not found" });
  const task = tasksStore.get(req.params.taskId);
  if (!task) return res.status(404).json({ error: "Task not found" });
  await agent.approveTask(task);
  res.json({ task: tasksStore.get(task.id) });
});
