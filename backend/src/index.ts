import "dotenv/config";
import http from "node:http";
import cors from "cors";
import express from "express";
import { agentRegistry } from "./agents/AgentRegistry";
import { agentsRouter } from "./routes/agents";
import { chatRouter } from "./routes/chat";
import { reportsRouter } from "./routes/reports";
import { tasksRouter } from "./routes/tasks";
import { isMockMode } from "./services/llm";
import { attachWebSocketServer } from "./ws";

const app = express();
const corsOrigins = (process.env.CORS_ORIGINS ?? "*").split(",").map((o) => o.trim());

app.use(cors({ origin: corsOrigins.includes("*") ? true : corsOrigins }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    mockMode: isMockMode,
    agentCount: agentRegistry.list().length,
  });
});

app.use("/api/chat", chatRouter);
app.use("/api/agents", agentsRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/reports", reportsRouter);

const server = http.createServer(app);
attachWebSocketServer(server);

const port = Number(process.env.PORT) || 4000;
server.listen(port, () => {
  console.log(`Jarvis orchestrator listening on http://localhost:${port}`);
  console.log(`Mock mode: ${isMockMode ? "ON (set OPENAI_API_KEY to disable)" : "off"}`);
  console.log(`Built-in agents: ${agentRegistry.list().map((a) => a.record.name).join(", ")}`);
});
