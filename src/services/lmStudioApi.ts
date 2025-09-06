import { envConfig } from "../config/environment";
import fetch from "node-fetch";
import { logger } from "../utils/logger";

export interface ModelInfo {
  name: string;
  version?: string;
  description?: string;
}

export class LMStudioClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = envConfig.LM_STUDIO_URL.replace(/\/+$/, "");
  }

  /** Retrieve the list of available models from the LM Studio server. */
  async getModels(): Promise<ModelInfo[]> {
    const url = `${this.baseUrl}/v1/models`;
    try {
      const res = await fetch(url, { method: "GET" });
      if (!res.ok) {
        throw new Error(
          `Failed to fetch models: ${res.status} ${res.statusText}`,
        );
      }
      const data = await res.json();
      return Array.isArray(data?.data) ? (data.data as ModelInfo[]) : [];
    } catch (err) {
      logger.error("Failed to fetch models from LM Studio", err);
      throw err;
    }
  }

  /** Send a prompt to the LM Studio server and receive the response. */
  async sendPrompt(model: string, prompt: string): Promise<any> {
    const url = `${this.baseUrl}/v1/chat/completions`;
    const payload = {
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 512,
      temperature: 0.7,
    };
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(`Prompt failed: ${res.status} ${res.statusText}`);
      }
      return res.json();
    } catch (err) {
      logger.error("Failed to send prompt to LM Studio", err);
      throw err;
    }
  }
}

export const lmStudioApi = new LMStudioClient();
