/**
 * 파드 간 공유 캐싱 예제: Redis를 활용한 외부 API 호출 결과 캐싱
 *
 * ✅ 이 방식은 모든 파드가 동일한 Redis를 바라보므로
 * 한 번 캐싱된 데이터는 모든 파드에서 즉시 사용할 수 있습니다.
 */

import { withCache } from '@/lib/cache-helpers';

interface Product {
  id: number;
  title: string;
  price: number;
}

async function fetchProductsFromExternalAPI(): Promise<Product[]> {
  console.log('🔄 Fetching from external API...');
  const res = await fetch('https://fakestoreapi.com/products', {
    cache: 'no-store', // Next.js 캐시 비활성화
  });

  if (!res.ok) {
    throw new Error('Failed to fetch products');
  }

  return res.json();
}

async function getProductsWithRedisCache() {
  // Redis를 통한 파드 간 공유 캐싱
  return withCache(
    'external-api:products',
    fetchProductsFromExternalAPI,
    300 // 5분
  );
}

export default async function ProductsCachedPage() {
  const products: Product[] = await getProductsWithRedisCache();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">
        제품 목록 (Redis 공유 캐싱)
      </h1>
      <p className="text-sm text-green-600 mb-4">
        ✅ 이 캐시는 Redis에 저장되어 모든 파드가 공유합니다.
        <br />
        어느 파드에서 접속해도 동일한 캐시를 사용합니다.
        <br />
        외부 API 호출을 최소화하고 응답 속도를 개선합니다.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.slice(0, 6).map((product) => (
          <div key={product.id} className="border p-4 rounded bg-green-50">
            <h2 className="font-semibold">{product.title}</h2>
            <p className="text-lg text-blue-600">${product.price}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-gray-500">
        서버 로그에서 "Cache hit" 또는 "Cache miss"를 확인하세요.
      </p>
    </div>
  );
}
