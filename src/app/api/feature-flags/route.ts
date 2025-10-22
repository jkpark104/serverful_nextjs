import { NextRequest, NextResponse } from 'next/server';
import { cache } from '@/lib/cache';

/**
 * Serverful에서 Redis가 필요한 이유 3: Feature Flags (기능 플래그)
 *
 * 배포 없이 실시간으로 기능을 켜고 끌 때,
 * 모든 파드가 동일한 설정을 즉시 적용받아야 합니다.
 */

interface FeatureFlag {
  name: string;
  enabled: boolean;
  description?: string;
  rolloutPercentage?: number; // 0-100
}

// 기본 feature flags
const DEFAULT_FLAGS: FeatureFlag[] = [
  {
    name: 'new-checkout-flow',
    enabled: false,
    description: '새로운 결제 플로우',
    rolloutPercentage: 0,
  },
  {
    name: 'dark-mode',
    enabled: true,
    description: '다크 모드',
    rolloutPercentage: 100,
  },
  {
    name: 'ai-recommendations',
    enabled: false,
    description: 'AI 상품 추천',
    rolloutPercentage: 10,
  },
];

// GET: Feature flags 조회
export async function GET(request: NextRequest) {
  try {
    const flagName = request.nextUrl.searchParams.get('name');

    if (flagName) {
      // 특정 플래그 조회
      const flag = await cache.get<FeatureFlag>(`feature-flag:${flagName}`);

      if (!flag) {
        // 캐시에 없으면 기본값 사용
        const defaultFlag = DEFAULT_FLAGS.find((f) => f.name === flagName);
        if (defaultFlag) {
          await cache.set(`feature-flag:${flagName}`, defaultFlag, 3600);
          return NextResponse.json({ success: true, flag: defaultFlag });
        }
        return NextResponse.json(
          { error: 'Feature flag not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, flag });
    }

    // 모든 플래그 조회
    const flags: FeatureFlag[] = [];
    for (const defaultFlag of DEFAULT_FLAGS) {
      const cached = await cache.get<FeatureFlag>(
        `feature-flag:${defaultFlag.name}`
      );
      flags.push(cached || defaultFlag);
    }

    return NextResponse.json({ success: true, flags });
  } catch (error) {
    console.error('Feature flags fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch feature flags' },
      { status: 500 }
    );
  }
}

// POST: Feature flag 업데이트 (모든 파드에 즉시 적용)
export async function POST(request: NextRequest) {
  try {
    const flag: FeatureFlag = await request.json();

    if (!flag.name) {
      return NextResponse.json(
        { error: 'Flag name is required' },
        { status: 400 }
      );
    }

    // Redis에 저장 - 모든 파드가 즉시 참조
    await cache.set(`feature-flag:${flag.name}`, flag, 3600);

    console.log(
      `✅ Feature flag updated: ${flag.name} = ${flag.enabled} on pod ${process.env.HOSTNAME}`
    );

    return NextResponse.json({
      success: true,
      message: 'Feature flag updated across all pods',
      flag,
    });
  } catch (error) {
    console.error('Feature flag update error:', error);
    return NextResponse.json(
      { error: 'Failed to update feature flag' },
      { status: 500 }
    );
  }
}

/**
 * 사용 예시:
 *
 * // 특정 플래그 조회
 * GET /api/feature-flags?name=dark-mode
 *
 * // 모든 플래그 조회
 * GET /api/feature-flags
 *
 * // 플래그 업데이트 (모든 파드에 즉시 적용)
 * POST /api/feature-flags
 * {
 *   "name": "new-checkout-flow",
 *   "enabled": true,
 *   "rolloutPercentage": 50
 * }
 */
