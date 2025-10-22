import { NextRequest, NextResponse } from 'next/server';
import { cache } from '@/lib/cache';

/**
 * Serverful에서 Redis가 필요한 이유 4: 세션/장바구니 데이터
 *
 * 사용자가 다음 요청에서 다른 파드로 연결될 수 있습니다.
 * Redis를 사용하면 어느 파드에 연결되든 동일한 장바구니를 유지할 수 있습니다.
 */

interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

interface Cart {
  userId: string;
  items: CartItem[];
  total: number;
  updatedAt: string;
}

// 장바구니 조회
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 401 }
      );
    }

    // Redis에서 장바구니 조회 (어느 파드든 동일한 데이터)
    const cart = await cache.get<Cart>(`cart:${userId}`);

    if (!cart) {
      return NextResponse.json({
        success: true,
        cart: {
          userId,
          items: [],
          total: 0,
          updatedAt: new Date().toISOString(),
        },
      });
    }

    return NextResponse.json({
      success: true,
      cart,
      pod: process.env.HOSTNAME || 'unknown',
    });
  } catch (error) {
    console.error('Cart fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch cart' },
      { status: 500 }
    );
  }
}

// 장바구니에 아이템 추가
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 401 }
      );
    }

    const newItem: CartItem = await request.json();

    // 기존 장바구니 조회
    let cart = await cache.get<Cart>(`cart:${userId}`);

    if (!cart) {
      cart = {
        userId,
        items: [],
        total: 0,
        updatedAt: new Date().toISOString(),
      };
    }

    // 같은 상품이 있으면 수량 증가, 없으면 추가
    const existingItemIndex = cart.items.findIndex(
      (item) => item.productId === newItem.productId
    );

    if (existingItemIndex >= 0) {
      cart.items[existingItemIndex].quantity += newItem.quantity;
    } else {
      cart.items.push(newItem);
    }

    // 총액 재계산
    cart.total = cart.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    cart.updatedAt = new Date().toISOString();

    // Redis에 저장 (24시간 TTL)
    await cache.set(`cart:${userId}`, cart, 86400);

    return NextResponse.json({
      success: true,
      cart,
      message: 'Item added to cart',
      pod: process.env.HOSTNAME || 'unknown',
    });
  } catch (error) {
    console.error('Cart update error:', error);
    return NextResponse.json(
      { error: 'Failed to update cart' },
      { status: 500 }
    );
  }
}

// 장바구니 비우기
export async function DELETE(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 401 }
      );
    }

    await cache.delete(`cart:${userId}`);

    return NextResponse.json({
      success: true,
      message: 'Cart cleared',
    });
  } catch (error) {
    console.error('Cart clear error:', error);
    return NextResponse.json(
      { error: 'Failed to clear cart' },
      { status: 500 }
    );
  }
}

/**
 * 사용 예시:
 *
 * // 장바구니 조회
 * GET /api/cart
 * Headers: x-user-id: user123
 *
 * // 아이템 추가
 * POST /api/cart
 * Headers: x-user-id: user123
 * Body: {
 *   "productId": "prod-1",
 *   "name": "상품명",
 *   "price": 29.99,
 *   "quantity": 1
 * }
 *
 * // 장바구니 비우기
 * DELETE /api/cart
 * Headers: x-user-id: user123
 */
