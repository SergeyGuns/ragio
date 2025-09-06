// ragio/src/utils/fileParser.ts

/**
 * A minimal file parser that extracts basic information from source files.
 *
 * Currently supports:
 * - JavaScript / TypeScript (.js, .jsx, .ts, .tsx)
 * - Python (.py)
 * - Go (.go)
 * - C/C++ (.c, .cpp, .h, .hpp)
 *
 * The parser returns an object with the file's language and its content split into lines.
 * It can be extended to perform more sophisticated parsing (e.g., AST extraction).
 */

import path from 'path';
import fs from 'fs';

export interface ParsedFile {
  /** Full absolute path of the file */
  filePath: string;
  /** Language inferred from extension */
  language: string;
  /** Raw content of the file as a single string */
  content: string;
  /** Array of lines for easier processing later */
  lines: string[];
}

/**
 * Detects programming language based on file extension.
 *
 * @param ext File extension (including dot, e.g., '.js')
 * @returns Language name or 'unknown'
 */
function detectLanguage(ext: string): string {
  const mapping: Record<string, string> = {
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.py': 'python',
    '.go': 'go',
    '.c': 'c',
    '.cpp': 'cpp',
    '.h': 'c',
    '.hpp': 'cpp',
  };
  return mapping[ext.toLowerCase()] || 'unknown';
}

/**
 * Reads a file from disk and returns a ParsedFile object.
 *
 * @param filePath Absolute or relative path to the source file
 * @returns ParsedFile containing language, content, lines
 */
export function parseFile(filePath: string): ParsedFile {
  const absolute = path.resolve(process.cwd(), filePath);
  const ext = path.extname(absolute);

  if (!fs.existsSync(absolute)) {
    throw new Error(`File not found: ${absolute}`);
  }

  const content = fs.readFileSync(absolute, 'utf8');
  return {
    filePath: absolute,
    language: detectLanguage(ext),
    content,
    lines: content.split(/\r?\n/),
  };
}

/**
 * Parses multiple files and returns an array of ParsedFile objects.
 *
 * @param paths Array of file paths (relative or absolute)
 */
export function parseFiles(paths: string[]): ParsedFile[] {
  return paths.map(parseFile);
}
