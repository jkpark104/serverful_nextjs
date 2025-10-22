/**
 * FE 캐싱 예제 1: Next.js fetch with cache
 *
 * Next.js의 기본 fetch는 자동으로 캐싱됩니다.
 * serverful 환경에서는 각 파드마다 독립적으로 캐시가 유지됩니다.
 * → 이것만으로는 파드 간 캐시 공유가 되지 않습니다!
 */

interface Product {
  id: number;
  title: string;
  price: number;
}

async function getProducts() {
  // Next.js 기본 fetch - 파드별로 독립적인 캐시
  const res = await fetch('https://fakestoreapi.com/products', {
    // 60초마다 재검증
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch products');
  }

  return res.json();
}

export default async function ProductsPage() {
  const products: Product[] = await getProducts();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">
        제품 목록 (Next.js 기본 캐싱)
      </h1>
      <p className="text-sm text-gray-600 mb-4">
        ⚠️ 이 캐시는 각 파드마다 독립적으로 유지됩니다.
        <br />
        파드 A에서 캐시된 데이터가 파드 B에는 없을 수 있습니다.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.slice(0, 6).map((product) => (
          <div key={product.id} className="border p-4 rounded">
            <h2 className="font-semibold">{product.title}</h2>
            <p className="text-lg text-blue-600">${product.price}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
