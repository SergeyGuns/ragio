// ragio/src/services/fileWatcher.ts

import chokidar from 'chokidar';
import path from 'path';
import { logger } from '../utils/logger';
import { envConfig } from '../config/environment';
import { fileHandler } from './fileHandler';

/**
 * FileWatcherService watches the repositories directory for changes
 * and triggers processing of modified files.
 */
export class FileWatcherService {
  private watcher: chokidar.FSWatcher | null = null;
  private repoRoot: string;

  constructor() {
    this.repoRoot = path.resolve(process.cwd(), 'data', 'repositories');
  }

  /**
   * Starts watching all repositories for file changes.
   */
  public start(): void {
    if (this.watcher) return; // already started

    logger.info(`Starting file watcher on ${this.repoRoot}`);

    this.watcher = chokidar.watch(this.repoRoot, {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true,
      depth: 5,
      awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 },
    });

    this.watcher
      .on('add', (filePath) => this.onFileChange(filePath))
      .on('change', (filePath) => this.onFileChange(filePath))
      .on('unlink', (filePath) => this.onFileDelete(filePath))
      .on('error', (error) => logger.error(`Watcher error: ${error}`));

    logger.info('File watcher started');
  }

  /**
   * Stops the watcher.
   */
  public stop(): void {
    if (!this.watcher) return;
    this.watcher.close();
    this.watcher = null;
    logger.info('File watcher stopped');
  }

  private async onFileChange(filePath: string): Promise<void> {
    try {
      const relative = path.relative(this.repoRoot, filePath);
      // Determine repository from first two segments (owner/repo)
      const parts = relative.split(path.sep);
      if (parts.length < 2) return; // not a repo root
      const repoName = `${parts[0]}/${parts[1]}`;
      logger.info(`File changed: ${relative} in ${repoName}`);
      await fileHandler.processFileChange(repoName, filePath);
    } catch (err) {
      logger.error(`Error processing change for ${filePath}: ${this.formatError(err)}`);
    }
  }

  private async onFileDelete(filePath: string): Promise<void> {
    try {
      const relative = path.relative(this.repoRoot, filePath);
      const parts = relative.split(path.sep);
      if (parts.length < 2) return;
      const repoName = `${parts[0]}/${parts[1]}`;
      logger.info(`File deleted: ${relative} in ${repoName}`);
      await fileHandler.processFileDelete(repoName, filePath);
    } catch (err) {
      logger.error(`Error processing delete for ${filePath}: ${this.formatError(err)}`);
    }
  }

  private formatError(error: unknown): string {
    if (error instanceof Error) return error.stack ?? error.message;
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }
}

export const fileWatcher = new FileWatcherService();
