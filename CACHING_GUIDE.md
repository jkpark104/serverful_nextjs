# Next.js Serverful 환경에서의 캐싱 전략

## 목차
1. [개요](#개요)
2. [Next.js 기본 캐싱 vs Redis 캐싱](#nextjs-기본-캐싱-vs-redis-캐싱)
3. [Redis 설정](#redis-설정)
4. [사용 사례별 가이드](#사용-사례별-가이드)
5. [실전 예제](#실전-예제)

---

## 개요

Next.js를 serverful 방식(여러 파드/컨테이너)으로 운영할 때, **캐싱 전략을 잘못 선택하면** 다음과 같은 문제가 발생합니다:

```
사용자 A → 파드 1 (캐시 있음) → 빠른 응답 ✅
사용자 B → 파드 2 (캐시 없음) → 느린 응답 ❌
```

이 가이드는 **Next.js의 내장 캐싱과 Redis를 언제, 어떻게 사용해야 하는지** 명확히 설명합니다.

---

## Next.js 기본 캐싱 vs Redis 캐싱

### 1️⃣ Next.js 기본 캐싱 (파드별 독립)

**특징:**
- 각 파드가 자신의 메모리/디스크에 캐시 저장
- 파드 간 캐시 공유 불가
- 추가 인프라 불필요

**언제 사용?**
- ✅ 정적 페이지 (SSG)
- ✅ 드물게 변경되는 컨텐츠
- ✅ 파드별 독립적인 캐시가 문제 없는 경우

**예제:**
```tsx
// src/app/products/page.tsx
async function getProducts() {
  const res = await fetch('https://api.example.com/products', {
    next: { revalidate: 60 }, // 60초마다 재검증
  });
  return res.json();
}

export default async function ProductsPage() {
  const products = await getProducts();
  return <div>{/* 렌더링 */}</div>;
}
```

**문제점:**
- 파드 A는 캐시가 있지만, 파드 B는 캐시가 없을 수 있음
- 사용자 경험이 일관되지 않음
- Cold start 시 모든 파드가 캐시를 다시 생성

---

### 2️⃣ Redis 캐싱 (파드 간 공유)

**특징:**
- 모든 파드가 동일한 Redis 서버 사용
- 한 번 캐싱하면 모든 파드가 즉시 사용
- 일관된 사용자 경험

**언제 사용?**
- ✅ 외부 API 호출 결과 (비용/속도 최적화)
- ✅ 실시간 집계 데이터 (조회수, 좋아요)
- ✅ 세션/장바구니 데이터
- ✅ Feature Flags (실시간 기능 토글)
- ✅ On-Demand Revalidation 동기화

**예제:**
```tsx
// src/app/products-cached/page.tsx
import { withCache } from '@/lib/cache-helpers';

async function fetchProductsFromExternalAPI() {
  const res = await fetch('https://api.example.com/products', {
    cache: 'no-store', // Next.js 캐시 비활성화
  });
  return res.json();
}

async function getProductsWithRedisCache() {
  return withCache(
    'external-api:products',
    fetchProductsFromExternalAPI,
    300 // 5분 TTL
  );
}

export default async function ProductsCachedPage() {
  const products = await getProductsWithRedisCache();
  return <div>{/* 렌더링 */}</div>;
}
```

**장점:**
- 모든 파드가 동일한 캐시 사용
- 외부 API 호출 최소화 (비용 절감)
- 파드 재시작 시에도 캐시 유지

---

## Redis 설정

### 1. 패키지 설치

```bash
npm install redis
npm install --save-dev @types/node
```

### 2. 환경 변수 설정

```bash
# .env.local
REDIS_URL=redis://localhost:6379

# 프로덕션 (AWS ElastiCache, Azure Redis 등)
REDIS_URL=redis://your-redis-host:6379
```

### 3. Redis 캐시 유틸리티 사용

이미 작성된 `src/lib/cache.ts`와 `src/lib/cache-helpers.ts`를 활용하세요.

```typescript
import { cache } from '@/lib/cache';
import { withCache } from '@/lib/cache-helpers';

// 기본 사용법
await cache.set('my-key', { data: 'value' }, 300); // 5분 TTL
const data = await cache.get('my-key');

// 헬퍼 함수 사용 (권장)
const result = await withCache('cache-key', async () => {
  // 무거운 작업
  return await fetchFromDatabase();
}, 600);
```

---

## 사용 사례별 가이드

### 🎯 사례 1: 외부 API 호출 결과 캐싱

**문제:** 외부 API 호출이 느리고 비용이 발생

**해결:** Redis로 API 응답 캐싱

**파일:** `src/app/products-cached/page.tsx`

**핵심 코드:**
```typescript
const products = await withCache(
  'external-api:products',
  () => fetch('https://api.example.com/products').then(r => r.json()),
  300 // 5분
);
```

**결과:**
- ✅ 첫 요청만 외부 API 호출
- ✅ 5분간 모든 파드가 캐시 사용
- ✅ API 비용 절감

---

### 🎯 사례 2: On-Demand Revalidation 동기화

**문제:** `revalidatePath()`가 호출된 파드만 캐시 무효화

**해결:** Redis와 함께 캐시 무효화

**파일:** `src/app/api/revalidate/route.ts`

**핵심 코드:**
```typescript
export async function POST(request: NextRequest) {
  const { path, cacheKey } = await request.json();

  // 1. Next.js 캐시 무효화 (현재 파드)
  revalidatePath(path);

  // 2. Redis 캐시 무효화 (모든 파드)
  await cache.delete(cacheKey);

  return NextResponse.json({ success: true });
}
```

**사용법:**
```bash
curl -X POST http://localhost:3000/api/revalidate \
  -H "Content-Type: application/json" \
  -d '{"path":"/products-cached","cacheKey":"external-api:products"}'
```

---

### 🎯 사례 3: 실시간 집계 (페이지뷰, 좋아요)

**문제:** 파드별로 카운트하면 정확한 집계 불가

**해결:** Redis의 `INCR` 연산 활용

**파일:** `src/app/api/analytics/route.ts`

**핵심 코드:**
```typescript
// 페이지뷰 증가
const views = await cache.increment(`analytics:pageview:${pageId}`, 1);

// 조회
const totalViews = await cache.get(`analytics:pageview:${pageId}`);
```

**결과:**
- ✅ 모든 파드의 카운트가 합산됨
- ✅ 정확한 실시간 통계

---

### 🎯 사례 4: Feature Flags (기능 플래그)

**문제:** 배포 없이 기능을 켜고 끌 수 없음

**해결:** Redis에 feature flag 저장

**파일:** `src/app/api/feature-flags/route.ts`

**핵심 코드:**
```typescript
// 플래그 업데이트 (모든 파드에 즉시 반영)
await cache.set(`feature-flag:${name}`, { enabled: true }, 3600);

// 플래그 조회
const flag = await cache.get(`feature-flag:${name}`);
```

**사용법:**
```bash
# 기능 활성화
curl -X POST http://localhost:3000/api/feature-flags \
  -H "Content-Type: application/json" \
  -d '{"name":"dark-mode","enabled":true}'

# 조회
curl http://localhost:3000/api/feature-flags?name=dark-mode
```

---

### 🎯 사례 5: 세션/장바구니 데이터

**문제:** 사용자가 다른 파드로 연결되면 장바구니가 사라짐

**해결:** Redis에 세션 저장

**파일:** `src/app/api/cart/route.ts`

**핵심 코드:**
```typescript
// 장바구니 저장 (24시간 TTL)
await cache.set(`cart:${userId}`, cart, 86400);

// 조회
const cart = await cache.get(`cart:${userId}`);
```

**결과:**
- ✅ 어느 파드에 연결되든 동일한 장바구니 유지
- ✅ 파드 재시작 시에도 데이터 유지

---

## 실전 예제

### 예제 1: 외부 API 캐싱 페이지

**파일 구조:**
```
src/
├── lib/
│   ├── cache.ts              # Redis 클라이언트
│   └── cache-helpers.ts      # 캐싱 헬퍼 함수
├── app/
│   ├── products/page.tsx     # ❌ Next.js 기본 캐싱 (파드별)
│   └── products-cached/page.tsx # ✅ Redis 캐싱 (공유)
```

**비교 테스트:**

1. `/products` 접속 → 파드별 독립 캐시
2. `/products-cached` 접속 → 모든 파드 공유 캐시
3. 로그에서 `Cache hit` 또는 `Cache miss` 확인

---

### 예제 2: 장바구니 구현

**API 엔드포인트:**
```typescript
// src/app/api/cart/route.ts
GET    /api/cart          # 장바구니 조회
POST   /api/cart          # 아이템 추가
DELETE /api/cart          # 장바구니 비우기
```

**클라이언트 사용:**
```typescript
// 장바구니 조회
const response = await fetch('/api/cart', {
  headers: { 'x-user-id': 'user123' }
});
const { cart } = await response.json();

// 아이템 추가
await fetch('/api/cart', {
  method: 'POST',
  headers: {
    'x-user-id': 'user123',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    productId: 'prod-1',
    name: '상품명',
    price: 29.99,
    quantity: 1
  })
});
```

---

## 캐싱 전략 결정 플로우차트

```
데이터를 캐싱해야 하나?
│
├─ 정적 데이터 (거의 변경 없음)
│  └─ ✅ Next.js 기본 캐싱 (SSG/ISR)
│
├─ 외부 API 호출 결과
│  └─ ✅ Redis 캐싱 (비용/속도 최적화)
│
├─ 사용자별 데이터 (장바구니, 세션)
│  └─ ✅ Redis 캐싱 (파드 간 일관성)
│
├─ 실시간 집계 (조회수, 좋아요)
│  └─ ✅ Redis 캐싱 (정확한 집계)
│
└─ 설정/Feature Flags
   └─ ✅ Redis 캐싱 (즉시 반영)
```

---

## 로컬 개발 환경 설정

### 1. Redis 설치 (Docker 사용)

```bash
# Redis 실행
docker run --name redis -p 6379:6379 -d redis:7-alpine

# Redis 중지
docker stop redis

# Redis 재시작
docker start redis
```

### 2. 개발 서버 실행

```bash
npm run dev
```

### 3. 예제 페이지 접속

- Next.js 기본 캐싱: http://localhost:3000/products
- Redis 캐싱: http://localhost:3000/products-cached

---

## Kubernetes 배포 시 고려사항

### 1. Redis 배포

```yaml
# redis-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
spec:
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        ports:
        - containerPort: 6379
---
apiVersion: v1
kind: Service
metadata:
  name: redis
spec:
  selector:
    app: redis
  ports:
  - port: 6379
    targetPort: 6379
```

### 2. Next.js 환경 변수 설정

```yaml
# nextjs-deployment.yaml
env:
- name: REDIS_URL
  value: "redis://redis:6379"
```

### 3. Redis 고가용성 (프로덕션)

AWS ElastiCache, Azure Cache for Redis, Google Cloud Memorystore 등의 관리형 서비스 사용 권장:

```bash
# AWS ElastiCache 예시
REDIS_URL=redis://your-elasticache-endpoint:6379
```

---

## 성능 모니터링

### Redis 연결 상태 확인

```typescript
// 로그에서 확인
// ✅ Redis connected
// ✅ Cache hit: external-api:products
// ❌ Cache miss: external-api:products
```

### 캐시 히트율 측정

```typescript
// src/lib/cache-helpers.ts
let hits = 0;
let misses = 0;

export async function withCache<T>(/* ... */) {
  const cached = await cache.get<T>(key);
  if (cached !== null) {
    hits++;
    console.log(`Cache hit rate: ${(hits/(hits+misses)*100).toFixed(2)}%`);
    return cached;
  }
  misses++;
  // ...
}
```

---

## 문제 해결

### Q1. Redis 연결 실패

**증상:** `Failed to connect to Redis`

**해결:**
```bash
# 1. Redis가 실행 중인지 확인
docker ps | grep redis

# 2. 환경 변수 확인
echo $REDIS_URL

# 3. Redis 재시작
docker restart redis
```

### Q2. 캐시가 적용되지 않음

**확인사항:**
1. `cache: 'no-store'` 사용 여부 (Next.js 캐시 비활성화)
2. 로그에서 "Cache hit" / "Cache miss" 메시지 확인
3. Redis 연결 상태 확인

### Q3. 파드 간 캐시 불일치

**원인:** Next.js 기본 캐싱 사용

**해결:** Redis 캐싱으로 변경

---

## 결론

| 상황 | 사용할 캐싱 | 이유 |
|------|------------|------|
| 정적 페이지 | Next.js 기본 | 추가 인프라 불필요 |
| 외부 API 호출 | Redis | 비용/속도 최적화 |
| 사용자 세션/장바구니 | Redis | 파드 간 일관성 |
| 실시간 집계 | Redis | 정확한 집계 |
| Feature Flags | Redis | 즉시 반영 |

**핵심 원칙:**
- **파드별 독립적인 캐시가 문제 없다면** → Next.js 기본 캐싱
- **모든 파드가 동일한 데이터를 봐야 한다면** → Redis 캐싱

---

## 추가 리소스

- [Next.js Caching 공식 문서](https://nextjs.org/docs/app/building-your-application/caching)
- [Redis 공식 문서](https://redis.io/docs/)
- [node-redis 라이브러리](https://github.com/redis/node-redis)
