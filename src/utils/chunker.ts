import { ParsedFile } from './fileParser';

/**
 * Simple chunking algorithm.
 *
 * Splits file content into chunks of up to `maxLines` lines.
 * Each chunk includes start/end line numbers and the extracted text.
 */
export interface CodeChunk {
  /** Unique identifier for the chunk (can be generated later) */
  id?: string;
  /** Repository name in format owner/repo */
  repository: string;
  /** Path of file relative to repo root */
  filePath: string;
  /** Chunk content as a single string */
  content: string;
  /** First line number of the chunk (1-indexed) */
  startLine: number;
  /** Last line number of the chunk (inclusive) */
  endLine: number;
  /** Language inferred from file extension */
  language: string;
  /** Type of chunk, e.g., 'function', 'class', or generic 'chunk' */
  chunkType?: string;
  /** Optional metadata for future use */
  metadata?: Record<string, any>;
}

/**
 * Splits a parsed file into semantic chunks.
 *
 * @param file ParsedFile object from `fileParser.ts`
 * @param maxLines Maximum number of lines per chunk (default 200)
 * @returns Array of CodeChunk objects
 */
export function chunkParsedFile(
  file: ParsedFile,
  maxLines = 200
): CodeChunk[] {
  const chunks: CodeChunk[] = [];
  const { content, lines, language } = file;

  // Simple split by fixed line count
  let start = 0;
  while (start < lines.length) {
    const end = Math.min(start + maxLines, lines.length);
    const chunkContent = lines.slice(start, end).join('\n');
    chunks.push({
      repository: '', // to be filled later
      filePath: file.filePath,
      content: chunkContent,
      startLine: start + 1,
      endLine: end,
      language,
      chunkType: 'generic',
    });
    start = end;
  }

  return chunks;
}

/**
 * Utility to convert an array of parsed files into code chunks.
 *
 * @param files Array of ParsedFile objects
 * @param maxLines Max lines per chunk
 */
export function chunkFiles(
  files: ParsedFile[],
  maxLines = 200
): CodeChunk[] {
  const allChunks: CodeChunk[] = [];
  for (const f of files) {
    allChunks.push(...chunkParsedFile(f, maxLines));
  }
  return allChunks;
}
