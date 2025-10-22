import { NextRequest, NextResponse } from 'next/server';
import { cache } from '@/lib/cache';

/**
 * Serverful에서 Redis가 필요한 이유 2: 실시간 집계 데이터
 *
 * 페이지뷰, 좋아요 수, 동시 접속자 등의 실시간 집계는
 * 파드별로 계산하면 정확하지 않습니다.
 *
 * Redis를 사용하면 모든 파드의 데이터를 하나로 집계할 수 있습니다.
 */

export async function POST(request: NextRequest) {
  try {
    const { event, pageId } = await request.json();

    if (event === 'pageview' && pageId) {
      // 페이지뷰 카운트 증가 (모든 파드 공유)
      const key = `analytics:pageview:${pageId}`;
      const newCount = await cache.increment(key, 1);

      // 첫 카운트면 24시간 TTL 설정
      if (newCount === 1) {
        await cache.set(key, 1, 86400);
      }

      return NextResponse.json({
        success: true,
        pageId,
        totalViews: newCount,
        pod: process.env.HOSTNAME || 'unknown',
      });
    }

    if (event === 'like' && pageId) {
      // 좋아요 카운트 증가
      const key = `analytics:likes:${pageId}`;
      const newCount = await cache.increment(key, 1);

      if (newCount === 1) {
        await cache.set(key, 1, 2592000); // 30일
      }

      return NextResponse.json({
        success: true,
        pageId,
        totalLikes: newCount,
      });
    }

    return NextResponse.json(
      { error: 'Invalid event type' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json(
      { error: 'Failed to track analytics' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const pageId = request.nextUrl.searchParams.get('pageId');

    if (!pageId) {
      return NextResponse.json(
        { error: 'pageId is required' },
        { status: 400 }
      );
    }

    // 집계된 데이터 조회
    const views = await cache.get<number>(`analytics:pageview:${pageId}`);
    const likes = await cache.get<number>(`analytics:likes:${pageId}`);

    return NextResponse.json({
      success: true,
      pageId,
      views: views || 0,
      likes: likes || 0,
    });
  } catch (error) {
    console.error('Analytics fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}

/**
 * 사용 예시:
 *
 * // 페이지뷰 기록
 * POST /api/analytics
 * { "event": "pageview", "pageId": "product-123" }
 *
 * // 좋아요 기록
 * POST /api/analytics
 * { "event": "like", "pageId": "product-123" }
 *
 * // 통계 조회
 * GET /api/analytics?pageId=product-123
 */
