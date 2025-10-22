import { cache } from './cache';

/**
 * 캐시를 활용한 함수 실행 헬퍼
 * 캐시에 데이터가 있으면 반환하고, 없으면 함수를 실행하여 결과를 캐시에 저장
 */
export async function withCache<T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttl: number = 3600
): Promise<T> {
  // 캐시에서 데이터 조회
  const cached = await cache.get<T>(key);
  if (cached !== null) {
    console.log(`Cache hit: ${key}`);
    return cached;
  }

  // 캐시 미스 - 함수 실행
  console.log(`Cache miss: ${key}`);
  const data = await fetchFn();

  // 결과를 캐시에 저장
  await cache.set(key, data, ttl);

  return data;
}

/**
 * 사용자별 캐시 키 생성
 */
export function getUserCacheKey(userId: string, suffix: string): string {
  return `user:${userId}:${suffix}`;
}

/**
 * 제품별 캐시 키 생성
 */
export function getProductCacheKey(productId: string): string {
  return `product:${productId}`;
}

/**
 * 리스트 캐시 키 생성
 */
export function getListCacheKey(listType: string, page: number = 1): string {
  return `list:${listType}:page:${page}`;
}

/**
 * 검색 결과 캐시 키 생성
 */
export function getSearchCacheKey(query: string, filters?: string): string {
  const filterKey = filters ? `:${filters}` : '';
  return `search:${query}${filterKey}`;
}

/**
 * Rate Limiting을 위한 헬퍼
 * @param identifier - IP 주소 또는 사용자 ID
 * @param limit - 제한 횟수
 * @param window - 시간 윈도우(초)
 * @returns 제한 여부
 */
export async function isRateLimited(
  identifier: string,
  limit: number = 100,
  window: number = 60
): Promise<boolean> {
  const key = `ratelimit:${identifier}`;

  const current = await cache.increment(key, 1);

  if (current === null) return false;

  // 첫 요청이면 TTL 설정
  if (current === 1) {
    await cache.set(key, current, window);
  }

  return current > limit;
}

/**
 * 분산 락(Distributed Lock) 구현
 * 여러 파드에서 동시에 같은 작업을 하지 않도록 방지
 */
export async function acquireLock(
  lockKey: string,
  ttl: number = 10
): Promise<boolean> {
  const key = `lock:${lockKey}`;
  const exists = await cache.exists(key);

  if (exists) {
    return false; // 이미 락이 걸려있음
  }

  await cache.set(key, Date.now(), ttl);
  return true;
}

/**
 * 분산 락 해제
 */
export async function releaseLock(lockKey: string): Promise<void> {
  const key = `lock:${lockKey}`;
  await cache.delete(key);
}

/**
 * 세션 데이터 저장
 */
export async function setSession(
  sessionId: string,
  data: Record<string, any>,
  ttl: number = 86400 // 24시간
): Promise<boolean> {
  const key = `session:${sessionId}`;
  return await cache.set(key, data, ttl);
}

/**
 * 세션 데이터 조회
 */
export async function getSession(
  sessionId: string
): Promise<Record<string, any> | null> {
  const key = `session:${sessionId}`;
  return await cache.get(key);
}

/**
 * 세션 삭제 (로그아웃)
 */
export async function deleteSession(sessionId: string): Promise<boolean> {
  const key = `session:${sessionId}`;
  return await cache.delete(key);
}
