// ragio/src/services/fileHandler.ts

import { parseFile, ParsedFile } from '../utils/fileParser';
import { chunkParsedFile, CodeChunk } from '../utils/chunker';
import { embeddingsService } from './embeddings';
import { vectorStore } from './vectorStore';
import { logger } from '../utils/logger';

/**
 * FileHandler processes file changes and deletions.
 *
 * The current implementation is a placeholder that:
 * 1. Parses the changed file.
 * 2. Splits it into chunks.
 * 3. Generates embeddings for each chunk.
 * 4. Upserts the chunks into Qdrant via VectorStore.
 *
 * Deletion handling simply logs the event; real removal logic
 * should be implemented when integration with the vector store is ready.
 */
export class FileHandler {
  /**
   * Process a file that was added or changed.
   * @param repository - Repository name in `owner/repo` format.
   * @param filePath - Absolute path to the file.
   */
  async processFileChange(repository: string, filePath: string): Promise<void> {
    try {
      const parsed = parseFile(filePath);
      const chunks: CodeChunk[] = chunkParsedFile(parsed);

      // Attach repository info and generate embeddings
      for (const chunk of chunks) {
        chunk.repository = repository;
        chunk.id = undefined; // will be set by VectorStore
        const embedding = await embeddingsService.embedText(chunk.content);
        chunk['embedding'] = embedding as any; // temporary property for vector store
      }

      await vectorStore.upsertCodeChunks(chunks as any);
      logger.info(`Processed ${chunks.length} chunks from ${filePath}`);
    } catch (err) {
      logger.error(`Error processing file change: ${this.formatError(err)}`);
    }
  }

  /**
   * Handle deletion of a file.
   * @param repository - Repository name in `owner/repo` format.
   * @param filePath - Absolute path to the deleted file.
   */
  async processFileDelete(repository: string, filePath: string): Promise<void> {
    try {
      // TODO: Remove corresponding chunks from vector store
      logger.info(`File deleted: ${filePath} in ${repository}`);
    } catch (err) {
      logger.error(`Error processing file deletion: ${this.formatError(err)}`);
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

export const fileHandler = new FileHandler();
