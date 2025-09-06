import { config as loadEnv } from 'dotenv';
import process from 'process';

loadEnv(); // Load .env into process.env

// Define required environment variables with defaults where appropriate
interface EnvConfig {
  GITHUB_TOKEN: string;
  WEBHOOK_SECRET: string;
  LM_STUDIO_URL: string;
  MONITORED_REPOSITORIES: string[];
  PORT?: number;          // Express server port (default 3001)
  QDRANT_HOST?: string;   // Host for Qdrant service
  QDRANT_PORT?: number;   // Port for Qdrant service
}

const required = ['GITHUB_TOKEN', 'WEBHOOK_SECRET', 'LM_STUDIO_URL'];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

// Parse monitored repositories into array
const repos = process.env.MONITORED_REPOSITORIES?.split(',').map(r => r.trim()) || [];

export const envConfig: EnvConfig = {
  GITHUB_TOKEN: process.env.GITHUB_TOKEN as string,
  WEBHOOK_SECRET: process.env.WEBHOOK_SECRET as string,
  LM_STUDIO_URL: process.env.LM_STUDIO_URL as string,
  MONITORED_REPOSITORIES: repos,
  PORT: Number(process.env.PORT) || 3001,
  QDRANT_HOST: process.env.QDRANT_HOST ?? 'localhost',
  QDRANT_PORT: Number(process.env.QDRANT_PORT) || 6333,
};
