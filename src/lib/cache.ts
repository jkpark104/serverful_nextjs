import { createClient, RedisClientType } from 'redis';

/**
 * Redis 캐시 클라이언트 싱글톤
 * 파드 간 공유 캐시를 위한 Redis 연결을 관리합니다.
 */
class CacheManager {
  private static instance: CacheManager;
  private client: RedisClientType | null = null;
  private isConnected = false;

  private constructor() {}

  static getInstance(): CacheManager {
    if (!CacheManager.instance) {
      CacheManager.instance = new CacheManager();
    }
    return CacheManager.instance;
  }

  /**
   * Redis 클라이언트 초기화 및 연결
   */
  async connect(): Promise<void> {
    if (this.isConnected) return;

    try {
      this.client = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        socket: {
          reconnectStrategy: (retries) => {
            if (retries > 10) {
              console.error('Redis reconnection failed after 10 attempts');
              return new Error('Too many retry attempts');
            }
            return retries * 100;
          },
        },
      });

      this.client.on('error', (err) => {
        console.error('Redis Client Error:', err);
      });

      this.client.on('connect', () => {
        console.log('Redis connected');
      });

      await this.client.connect();
      this.isConnected = true;
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  /**
   * Redis 연결 종료
   */
  async disconnect(): Promise<void> {
    if (this.client && this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
    }
  }

  /**
   * 캐시에서 데이터 조회
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.client) await this.connect();

    try {
      const data = await this.client!.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * 캐시에 데이터 저장
   * @param key - 캐시 키
   * @param value - 저장할 값
   * @param ttl - Time To Live (초 단위, 기본값: 3600초 = 1시간)
   */
  async set<T>(key: string, value: T, ttl: number = 3600): Promise<boolean> {
    if (!this.client) await this.connect();

    try {
      await this.client!.setEx(key, ttl, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * 캐시에서 데이터 삭제
   */
  async delete(key: string): Promise<boolean> {
    if (!this.client) await this.connect();

    try {
      await this.client!.del(key);
      return true;
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * 패턴에 맞는 모든 키 삭제
   * @param pattern - 예: "user:*", "products:*"
   */
  async deletePattern(pattern: string): Promise<number> {
    if (!this.client) await this.connect();

    try {
      const keys = await this.client!.keys(pattern);
      if (keys.length === 0) return 0;

      await this.client!.del(keys);
      return keys.length;
    } catch (error) {
      console.error(`Cache deletePattern error for pattern ${pattern}:`, error);
      return 0;
    }
  }

  /**
   * 캐시 존재 여부 확인
   */
  async exists(key: string): Promise<boolean> {
    if (!this.client) await this.connect();

    try {
      const result = await this.client!.exists(key);
      return result === 1;
    } catch (error) {
      console.error(`Cache exists error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * TTL(Time To Live) 조회
   * @returns 남은 시간(초), -1: 만료 시간 없음, -2: 키가 존재하지 않음
   */
  async ttl(key: string): Promise<number> {
    if (!this.client) await this.connect();

    try {
      return await this.client!.ttl(key);
    } catch (error) {
      console.error(`Cache ttl error for key ${key}:`, error);
      return -2;
    }
  }

  /**
   * 증가 연산 (카운터용)
   */
  async increment(key: string, value: number = 1): Promise<number | null> {
    if (!this.client) await this.connect();

    try {
      return await this.client!.incrBy(key, value);
    } catch (error) {
      console.error(`Cache increment error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Hash 자료구조 저장
   */
  async hSet(key: string, field: string, value: string): Promise<boolean> {
    if (!this.client) await this.connect();

    try {
      await this.client!.hSet(key, field, value);
      return true;
    } catch (error) {
      console.error(`Cache hSet error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Hash 자료구조 조회
   */
  async hGet(key: string, field: string): Promise<string | null> {
    if (!this.client) await this.connect();

    try {
      return await this.client!.hGet(key, field);
    } catch (error) {
      console.error(`Cache hGet error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Hash 전체 조회
   */
  async hGetAll(key: string): Promise<Record<string, string> | null> {
    if (!this.client) await this.connect();

    try {
      return await this.client!.hGetAll(key);
    } catch (error) {
      console.error(`Cache hGetAll error for key ${key}:`, error);
      return null;
    }
  }
}

export const cache = CacheManager.getInstance();
