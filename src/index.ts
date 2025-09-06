import express from "express";
import bodyParser from "body-parser";
import { envConfig } from "./config/environment";
import { gitService } from "./services/gitService";
import { fileWatcher } from "./services/fileWatcher";
import { logger } from "./utils/logger";

const app = express();
app.use(bodyParser.json());

// Health endpoints
app.get("/health", (_req, res) => res.sendStatus(200));

app.get("/ready", async (_req, res) => {
  try {
    await gitService.init(); // ensure repos ready
    fileWatcher.start();
    res.json({ status: "ok" });
  } catch (e) {
    logger.error("Ready check failed:", e);
    res.status(500).json({ error: "Not ready" });
  }
});

app.get("/api/status", (_req, res) => {
  res.json({ repos: gitService.getMonitoredRepos() });
});

// Placeholder for webhook endpoint – to be implemented later
app.post("/webhook/github", (req, res) => {
  // TODO: verify signature and process payload
  res.sendStatus(200);
});

const PORT = envConfig.PORT ?? 3001;
app.listen(PORT, () => {
  logger.info(`Server listening on port ${PORT}`);
});
