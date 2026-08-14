import { JsonStore } from "./jsonStore";
import { AgentRecord, MessageRecord, ReportRecord, TaskRecord } from "../types";

export const agentsStore = new JsonStore<AgentRecord>("agents.json");
export const tasksStore = new JsonStore<TaskRecord>("tasks.json");
export const messagesStore = new JsonStore<MessageRecord>("messages.json");
export const reportsStore = new JsonStore<ReportRecord>("reports.json");
