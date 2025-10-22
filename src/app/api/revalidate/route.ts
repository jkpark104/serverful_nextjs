import { NextRequest, NextResponse } from 'next/server';
import { cache } from '@/lib/cache';
import { revalidatePath } from 'next/cache';

/**
 * Serverful에서 Redis가 필요한 이유 1: On-Demand Revalidation 동기화
 *
 * Next.js의 revalidatePath()는 호출된 파드에서만 캐시를 무효화합니다.
 * 다른 파드들은 여전히 오래된 캐시를 사용할 수 있습니다.
 *
 * 해결책: Redis를 통해 모든 파드에 revalidation 이벤트를 전파
 */

export async function POST(request: NextRequest) {
  try {
    const { path, cacheKey } = await request.json();

    if (!path && !cacheKey) {
      return NextResponse.json(
        { error: 'path or cacheKey is required' },
        { status: 400 }
      );
    }

    // 1. Next.js 캐시 무효화 (현재 파드만)
    if (path) {
      revalidatePath(path);
      console.log(`✅ Revalidated path: ${path} on pod ${process.env.HOSTNAME}`);
    }

    // 2. Redis 캐시 무효화 (모든 파드 공유)
    if (cacheKey) {
      await cache.delete(cacheKey);
      console.log(`✅ Deleted Redis cache: ${cacheKey}`);
    }

    return NextResponse.json({
      success: true,
      message: 'Cache invalidated',
      path,
      cacheKey,
      pod: process.env.HOSTNAME || 'unknown',
    });
  } catch (error) {
    console.error('Revalidation error:', error);
    return NextResponse.json(
      { error: 'Failed to revalidate' },
      { status: 500 }
    );
  }
}

/**
 * 사용 예시:
 *
 * POST /api/revalidate
 * {
 *   "path": "/products-cached",
 *   "cacheKey": "external-api:products"
 * }
 */
