import { Router } from "express";
import { nanoid } from "nanoid";
import { z } from "zod";
import { agentRegistry } from "../agents/AgentRegistry";
import { routeRequest } from "../agents/roles/CeoAgent";
import { messagesStore } from "../db/repository";
import { MessageRecord } from "../types";
import { broadcast } from "../ws";

export const chatRouter = Router();

const chatSchema = z.object({
  message: z.string().min(1),
  conversationId: z.string().optional(),
});

chatRouter.post("/", async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const { message } = parsed.data;
  const conversationId = parsed.data.conversationId ?? "default";

  const userMessage: MessageRecord = {
    id: nanoid(12),
    conversationId,
    role: "user",
    content: message,
    createdAt: new Date().toISOString(),
  };
  messagesStore.upsert(userMessage);
  broadcast({ type: "message.created", message: userMessage });

  const decision = await routeRequest(message);
  const agent = agentRegistry.get(decision.agentId);
  if (!agent) {
    return res.status(500).json({ error: `Routed agent ${decision.agentId} not found` });
  }

  const task = await agent.createTask(decision.taskTitle, message);

  const ackMessage: MessageRecord = {
    id: nanoid(12),
    conversationId,
    role: "assistant",
    agentId: agent.record.id,
    content: task.requiresApproval
      ? `${agent.record.name} drafted a plan for "${decision.taskTitle}" but it needs your approval before proceeding (task ${task.id}).`
      : `${agent.record.name} is on it: "${decision.taskTitle}" (task ${task.id}). I'll report back shortly.`,
    createdAt: new Date().toISOString(),
  };
  messagesStore.upsert(ackMessage);
  broadcast({ type: "message.created", message: ackMessage });

  res.json({ message: ackMessage, task, routedTo: { agentId: agent.record.id, agentName: agent.record.name } });
});

chatRouter.get("/", (req, res) => {
  const conversationId = (req.query.conversationId as string) ?? "default";
  const messages = messagesStore
    .find((m) => m.conversationId === conversationId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  res.json({ messages });
});
