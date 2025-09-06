import { QdrantClient } from '@qdrant/js-client-rest';
import { logger } from '../utils/logger';
import { Environment } from '../config/environment';
import { CodeChunk, SearchResult, VectorPoint } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class VectorStore {
  private client: QdrantClient;
  private collectionName: string;
  private isInitialized: boolean = false;

  constructor() {
    this.collectionName = Environment.QDRANT_COLLECTION_NAME;
    this.client = new QdrantClient({
      url: Environment.QDRANT_URL,
      apiKey: Environment.QDRANT_API_KEY
    });
  }

  public async initialize(): Promise<void> {
    try {
      logger.info('Инициализация соединения с Qdrant...');
      
      // Проверка подключения к Qdrant
      await this.checkConnection();
      
      // Создание коллекции, если она не существует
      await this.ensureCollectionExists();
      
      this.isInitialized = true;
      logger.info('Qdrant успешно инициализирован');
    } catch (error) {
      logger.error('Ошибка инициализации Qdrant:', error);
      throw error;
    }
  }

  private async checkConnection(): Promise<void> {
    try {
      const health = await this.client.api('cluster').clusterStatus();
      logger.info('Подключение к Qdrant установлено:', health);
    } catch (error) {
      logger.error('Не удалось подключиться к Qdrant:', error);
      throw new Error('Не удалось подключиться к векторной базе данных');
    }
  }

  private async ensureCollectionExists(): Promise<void> {
    try {
      const collections = await this.client.getCollections();
      const collectionExists = collections.collections?.some(
        col => col.name === this.collectionName
      );

      if (!collectionExists) {
        logger.info(`Создание коллекции: ${this.collectionName}`);
        await this.client.createCollection(this.collectionName, {
          vectors: {
            size: Environment.EMBEDDING_DIMENSION,
            distance: 'Cosine'
          },
          optimizers_config: {
            default_segment_number: 2,
            max_segment_size: 20000,
            memmap_threshold: 20000,
            indexing_threshold: 20000,
            flush_interval_sec: 5,
            max_optimization_threads: 1
          }
        });
        logger.info(`Коллекция ${this.collectionName} успешно создана`);
      } else {
        logger.info(`Коллекция ${this.collectionName} уже существует`);
      }
    } catch (error) {
      logger.error('Ошибка создания коллекции:', error);
      throw error;
    }
  }

  public async upsertCodeChunks(chunks: CodeChunk[]): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('VectorStore не инициализирован');
    }

    try {
      const points: VectorPoint[] = chunks.map(chunk => ({
        id: chunk.id || uuidv4(),
        vector: chunk.embedding,
        payload: {
          repository: chunk.repository,
          filePath: chunk.filePath,
          content: chunk.content,
          startLine: chunk.startLine,
          endLine: chunk.endLine,
          chunkType: chunk.chunkType,
          language: chunk.language,
          lastModified: chunk.lastModified,
          commitHash: chunk.commitHash,
          metadata: chunk.metadata
        }
      }));

      await this.client.upsert(this.collectionName, {
        wait: true,
        points: points
      });

      logger.info(`Обновлено ${chunks.length} чанков кода в векторной базе`);
    } catch (error) {
      logger.error('Ошибка обновления векторной базы:', error);
      throw error;
    }
  }

  public async search(query: string, queryEmbedding: number[], limit: number = 10): Promise<SearchResult[]> {
    if (!this.isInitialized) {
      throw new Error('VectorStore не инициализирован');
    }

    try {
      const searchResult = await this.client.search(this.collectionName, {
        vector: queryEmbedding,
        limit: limit,
        with_payload: true,
        score_threshold: 0.7 // Минимальная схожесть
      });

      return searchResult.map((result): SearchResult => ({
        id: result.id as string,
        score: result.score,
        repository: result.payload?.repository as string,
        filePath: result.payload?.filePath as string,
        content: result.payload?.content as string,
        startLine: result.payload?.startLine as number,
        endLine: result.payload?.endLine as number,
        chunkType: result.payload?.chunkType as string,
        language: result.payload?.language as string,
        lastModified: result.payload?.lastModified as string,
        commitHash: result.payload?.commitHash as string,
        metadata: result.payload?.metadata as Record<string, any>
      }));
    } catch (error) {
      logger.error('Ошибка поиска в векторной базе:', error);
      throw error;
    }
  }

  public async deleteByRepository(repository: string): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('VectorStore не инициализирован');
    }

    try {
      await this.client.delete(this.collectionName, {
        filter: {
          must: [{
            key: 'repository',
            match: { value: repository }
          }]
        }
      });

      logger.info(`Удалены все записи для репозитория: ${repository}`);
    } catch (error) {
      logger.error(`Ошибка удаления записей репозитория ${repository}:`, error);
      throw error;
    }
  }

  public async deleteByFile(repository: string, filePath: string): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('VectorStore не инициализирован');
    }

    try {
      await this.client.delete(this.collectionName, {
        filter: {
          must: [
            {
              key: 'repository',
              match: { value: repository }
            },
            {
              key: 'filePath',
              match: { value: filePath }
            }
          ]
        }
      });

      logger.info(`Удалены записи для файла: ${repository}/${filePath}`);
    } catch (error) {
      logger.error(`Ошибка удаления записей файла ${filePath}:`, error);
      throw error;
    }
  }

  public async getStats(): Promise<any> {
    if (!this.isInitialized) {
      throw new Error('VectorStore не инициализирован');
    }

    try {
      const collectionInfo = await this.client.getCollection(this.collectionName);
      return {
        vectorsCount: collectionInfo.vectors_count,
        status: collectionInfo.status,
        optimizer: collectionInfo.optimizer_status,
        indexedVectorsCount: collectionInfo.indexed_vectors_count
      };
    } catch (error) {
      logger.error('Ошибка получения статистики:', error);
      throw error;
    }
  }

  public async isHealthy(): Promise<boolean> {
    try {
      await this.client.api('cluster').clusterStatus();
      return true;
    } catch (error) {
      logger.error('Проблема со здоровьем Qdrant:', error);
      return false;
    }
  }

  public async close(): Promise<void> {
    // Qdrant client не требует явного закрытия соединения
    this.isInitialized = false;
    logger.info('Соединение с Qdrant закрыто');
  }

  public async scrollPoints(repository?: string, limit: number = 100): Promise<any[]> {
    if (!this.isInitialized) {
      throw new Error('VectorStore не инициализирован');
    }

    try {
      const filter = repository ? {
        filter: {
          must: [{
            key: 'repository',
            match: { value: repository }
          }]
        }
      } : {};

      const result = await this.client.scroll(this.collectionName, {
        limit,
        with_payload: true,
        ...filter
      });

      return result.points;
    } catch (error) {
      logger.error('Ошибка получения точек:', error);
      throw error;
    }
  }
}