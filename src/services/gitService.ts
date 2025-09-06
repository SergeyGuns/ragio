// ragio/src/services/gitService.ts

import { execSync } from "child_process";
import path from "path";
import fs from "fs";
import { envConfig } from "../config/environment";
import { logger } from "../utils/logger";

/**
 * GitService handles cloning and updating of repositories specified in the
 * environment variable `MONITORED_REPOSITORIES`.
 *
 * The service stores repositories under `${process.cwd()}/data/repositories/<owner>/<repo>`.
 * Each repository is cloned as a shallow clone (depth 1) to save space.
 */
export class GitService {
  private readonly basePath: string;
  private readonly repos: Set<string>;

  constructor() {
    this.basePath = path.resolve(process.cwd(), "data", "repositories");
    this.repos = new Set(envConfig.MONITORED_REPOSITORIES);
  }

  /**
   * Initializes the service by ensuring all monitored repositories are cloned.
   */
  public async init(): Promise<void> {
    await this.ensureBaseDir();
    const clonePromises = Array.from(this.repos).map((repo) =>
      this.cloneOrUpdate(repo),
    );
    await Promise.all(clonePromises);
    logger.info(
      `GitService initialized. ${this.repos.size} repositories ready.`,
    );
  }

  /**
   * Returns a list of monitored repositories in `owner/repo` format.
   */
  public getMonitoredRepos(): string[] {
    return Array.from(this.repos);
  }

  /**
   * Clones the repository if it doesn't exist, otherwise pulls latest changes.
   *
   * @param repo Full name in the form `owner/repo`.
   */
  private async cloneOrUpdate(repo: string): Promise<void> {
    const target = this.repoPath(repo);
    if (!fs.existsSync(target)) {
      await this.cloneRepo(repo, target);
    } else {
      await this.pullRepo(repo, target);
    }
  }

  /**
   * Clones a repository to the specified path.
   */
  private async cloneRepo(repo: string, target: string): Promise<void> {
    const url = `https://github.com/${repo}.git`;
    logger.info(`Cloning ${url} -> ${target}`);
    this.execCommand(`git clone --depth 1 "${url}" "${target}"`);
  }

  /**
   * Pulls latest changes for an existing repository.
   */
  private async pullRepo(repo: string, target: string): Promise<void> {
    logger.info(`Pulling updates for ${repo} in ${target}`);
    this.execCommand("git fetch --quiet", { cwd: target });
    this.execCommand("git reset --hard origin/master", { cwd: target });
  }

  /**
   * Executes a shell command synchronously.
   */
  private execCommand(command: string, options: { cwd?: string } = {}): void {
    try {
      execSync(command, { stdio: "ignore", ...options });
    } catch (err) {
      logger.error(
        `Failed to execute "${command}" for ${options.cwd ?? ""}:`,
        err,
      );
      throw err;
    }
  }

  /**
   * Returns the filesystem path where a repository should reside.
   */
  private repoPath(repo: string): string {
    const [owner, name] = repo.split("/");
    return path.join(this.basePath, owner, name);
  }
}

export const gitService = new GitService();
