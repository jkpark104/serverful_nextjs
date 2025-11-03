# Copilot 코드 검토 지침

## 언어 설정

**모든 코드 검토 코멘트는 반드시 한글로 작성해주세요.**

---

## 코드 검토 원칙

이 프로젝트는 Toss Frontend Design Guidelines를 따릅니다. 코드 검토 시 아래 원칙들을 기준으로 검토해주세요.

---

## 1. 가독성 (Readability)

코드의 명확성과 이해 용이성을 개선합니다.

### 1.1 매직 넘버 명명

- ❌ 설명 없는 숫자 상수 사용
- ✅ 명명된 상수로 대체하여 의미 부여

```typescript
// Bad
await delay(300);

// Good
const ANIMATION_DELAY_MS = 300;
await delay(ANIMATION_DELAY_MS);
```

**검토 포인트:**

- 숫자 리터럴이 반복 사용되거나 의미가 불명확한 경우 지적

### 1.2 구현 세부사항 추상화

- ❌ 복잡한 로직이 컴포넌트 내부에 혼재
- ✅ 전용 컴포넌트나 HOC로 분리

**검토 포인트:**

- 인증 체크, 다이얼로그 로직 등이 컴포넌트에 직접 작성된 경우
- 관심사 분리가 필요한 복잡한 상호작용 로직

### 1.3 조건부 렌더링 코드 경로 분리

- ❌ 하나의 컴포넌트에 복잡한 조건문
- ✅ 각 조건에 대한 전용 컴포넌트 생성

```typescript
// Bad
function Button() {
  const role = useRole();
  return role === "admin" ? <AdminButton /> : <ViewerButton disabled />;
}

// Good
function Button() {
  const role = useRole();
  return role === "admin" ? <AdminButton /> : <ViewerButton />;
}

function ViewerButton() {
  return <TextButton disabled>Submit</TextButton>;
}

function AdminButton() {
  useEffect(() => showAnimation(), []);
  return <Button type="submit">Submit</Button>;
}
```

**검토 포인트:**

- 역할별, 상태별로 크게 다른 UI/로직이 하나의 컴포넌트에 있는 경우

### 1.4 복잡한 삼항 연산자 단순화

- ❌ 중첩된 삼항 연산자
- ✅ `if`/`else` 또는 IIFE 사용

```typescript
// Bad
const status = ACondition
  ? BCondition
    ? "BOTH"
    : "A"
  : BCondition
  ? "B"
  : "NONE";

// Good
const status = (() => {
  if (ACondition && BCondition) return "BOTH";
  if (ACondition) return "A";
  if (BCondition) return "B";
  return "NONE";
})();
```

**검토 포인트:**

- 삼항 연산자가 2단계 이상 중첩된 경우 반드시 지적

### 1.5 시선 이동 줄이기 (로직 근접 배치)

- ❌ 간단한 로직을 별도 파일/함수로 분리
- ✅ 로컬 컨텍스트 내에서 인라인 정의

**검토 포인트:**

- 간단한 정책 객체나 switch 문이 불필요하게 외부로 분리된 경우

### 1.6 복잡한 조건 명명

- ❌ 복잡한 boolean 표현식을 직접 사용
- ✅ 의미 있는 변수명으로 할당

```typescript
// Bad
const matched = products.filter(
  (p) =>
    p.categories.some((c) => c.id === targetCategory.id) &&
    p.prices.some((price) => price >= minPrice && price <= maxPrice)
);

// Good
const matched = products.filter((product) => {
  const isSameCategory = product.categories.some(
    (c) => c.id === targetCategory.id
  );
  const isPriceInRange = product.prices.some(
    (price) => price >= minPrice && price <= maxPrice
  );
  return isSameCategory && isPriceInRange;
});
```

**검토 포인트:**

- 조건문이 3개 이상의 논리 연산자를 포함하는 경우

---

## 2. 예측 가능성 (Predictability)

함수명, 파라미터, 컨텍스트에 기반하여 예상 가능한 동작을 보장합니다.

### 2.1 반환 타입 표준화

- ❌ 유사한 함수들이 서로 다른 반환 타입
- ✅ 일관된 반환 타입 사용

```typescript
// Bad
function useUser() {
  const query = useQuery(...);
  return query.data; // 데이터만 반환
}

function useProducts() {
  return useQuery(...); // Query 객체 반환
}

// Good - 모두 Query 객체 반환
function useUser(): UseQueryResult<UserType, Error> {
  return useQuery({ queryKey: ['user'], queryFn: fetchUser });
}

function useProducts(): UseQueryResult<ProductType[], Error> {
  return useQuery({ queryKey: ['products'], queryFn: fetchProducts });
}
```

**검토 포인트:**

- 같은 카테고리의 hooks/함수가 다른 반환 타입을 사용하는 경우
- Validation 함수들이 일관되지 않은 에러 처리 방식을 사용하는 경우

### 2.2 숨겨진 로직 드러내기 (단일 책임)

- ❌ 함수가 시그니처에 드러나지 않은 부수 효과를 가짐
- ✅ 함수는 이름에서 암시된 동작만 수행

```typescript
// Bad
async function fetchBalance() {
  const balance = await http.get("...");
  logging.log("balance_fetched"); // 숨겨진 부수 효과
  return balance;
}

// Good
async function fetchBalance() {
  return await http.get("...");
}

async function handleUpdateClick() {
  const balance = await fetchBalance();
  logging.log("balance_fetched"); // 명시적
  await syncBalance(balance);
}
```

**검토 포인트:**

- fetch 함수가 로깅, 캐싱 등의 부수 효과를 포함하는 경우
- getter가 데이터를 변경하는 경우

### 2.3 고유하고 설명적인 이름 사용

- ❌ 기존 라이브러리와 동일한 이름의 래퍼
- ✅ 추가 기능을 나타내는 고유한 이름

```typescript
// Bad
export const http = {
  async get(url: string) {
    const token = await fetchToken();
    return originalHttp.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};

// Good
export const httpService = {
  async getWithAuth(url: string) {
    const token = await fetchToken();
    return http.get(url, { headers: { Authorization: `Bearer ${token}` } });
  },
};
```

**검토 포인트:**

- 래퍼 함수/객체가 원본과 동일한 이름을 사용하는 경우

---

## 3. 응집도 (Cohesion)

관련된 코드를 함께 유지하고 모듈이 명확한 단일 목적을 갖도록 합니다.

### 3.1 폼 응집도 고려

- Field-level: 독립적인 필드, 비동기 검증, 재사용 가능한 필드
- Form-level: 상호 의존적인 필드, 위저드 폼, 전체 폼 검증

**검토 포인트:**

- 서로 독립적인 필드들이 form-level로 강하게 결합된 경우
- 상호 의존적인 필드들이 field-level로 분리된 경우

### 3.2 기능/도메인별 코드 구조화

- ❌ 타입별 디렉토리 구조 (components/, hooks/, utils/)
- ✅ 기능/도메인별 구조

```
// Bad
src/
├── components/
│   ├── UserProfile.tsx
│   ├── ProductList.tsx
│   └── OrderSummary.tsx
├── hooks/
│   ├── useUser.ts
│   ├── useProducts.ts
│   └── useOrder.ts

// Good
src/
├── components/ # 공통 컴포넌트만
├── domains/
│   ├── user/
│   │   ├── components/
│   │   │   └── UserProfile.tsx
│   │   └── hooks/
│   │       └── useUser.ts
│   ├── product/
│   │   ├── components/
│   │   │   └── ProductList.tsx
│   │   └── hooks/
│   │       └── useProducts.ts
```

**검토 포인트:**

- 도메인별로 응집도가 높은 코드가 타입별로 분산된 경우

### 3.3 매직 넘버와 로직 연관성

- ❌ 상수가 관련 로직과 분리되어 정의
- ✅ 관련 로직 근처에 정의하거나 명확한 이름으로 연결

**검토 포인트:**

- 상수가 사용처와 멀리 떨어져 있어 관계가 불명확한 경우

---

## 4. 결합도 (Coupling)

코드베이스의 다른 부분 간 의존성을 최소화합니다.

### 4.1 추상화와 결합도 균형

- ❌ 미래에 달라질 수 있는 로직을 성급하게 추상화
- ✅ 실제로 동일하게 유지될 로직만 추상화

**검토 포인트:**

- 겉보기에 비슷하지만 다른 컨텍스트에서 사용되는 로직을 무리하게 통합한 경우
- 추상화로 인해 각 사용처에 불필요한 props가 전달되는 경우

### 4.2 상태 관리 범위 한정

- ❌ 하나의 큰 hook/context가 모든 상태 관리
- ✅ 작고 집중된 hooks/contexts로 분리

```typescript
// Bad
function useQueryParams() {
  return { cardId, dateRange, category, sortOrder, ... }; // 너무 많은 책임
}

// Good
function useCardIdQueryParam() {
  const [cardId, setCardId] = useQueryParam('cardId', NumberParam);
  return [cardId ?? undefined, setCardId] as const;
}

function useDateRangeQueryParam() { /* ... */ }
function useCategoryQueryParam() { /* ... */ }
```

**검토 포인트:**

- 컴포넌트가 필요하지 않은 상태에도 의존하게 만드는 넓은 범위의 hooks
- 상태 변경 시 불필요한 리렌더링을 유발하는 구조

### 4.3 Props Drilling을 Composition으로 제거

- ❌ Props Drilling (중간 컴포넌트가 사용하지 않는 props를 전달)
- ✅ Component Composition 사용

```typescript
// Bad
function Modal({ open, onClose, keyword, setKeyword, items, ... }) {
  return (
    <ModalWrapper open={open} onClose={onClose}>
      <ModalBody keyword={keyword} setKeyword={setKeyword} items={items} ... />
    </ModalWrapper>
  );
}

function ModalBody({ keyword, setKeyword, items, ... }) {
  return (
    <>
      <Input value={keyword} onChange={setKeyword} />
      <ItemList items={items} ... />
    </>
  );
}

// Good
function Modal({ open, onClose, items, onConfirm }) {
  const [keyword, setKeyword] = useState('');

  return (
    <ModalWrapper open={open} onClose={onClose}>
      <Input value={keyword} onChange={e => setKeyword(e.target.value)} />
      <ItemList keyword={keyword} items={items} onConfirm={onConfirm} />
    </ModalWrapper>
  );
}
```

**검토 포인트:**

- 중간 컴포넌트가 자신은 사용하지 않고 단순 전달만 하는 props가 3개 이상인 경우

---

## 검토 우선순위

코드 검토 시 다음 순서로 우선순위를 두고 검토해주세요:

1. **Critical (반드시 수정)**:

   - 중첩된 삼항 연산자 (1.4)
   - 숨겨진 부수 효과 (2.2)
   - 불필요한 Props Drilling (4.3)

2. **Important (강력히 권장)**:

   - 매직 넘버 (1.1)
   - 복잡한 조건문 미명명 (1.6)
   - 반환 타입 불일치 (2.1)
   - 넓은 범위의 상태 관리 (4.2)

3. **Nice to have (개선 권장)**:
   - 구현 세부사항 추상화 (1.2)
   - 조건부 렌더링 분리 (1.3)
   - 코드 구조 개선 (3.2)
   - 성급한 추상화 (4.1)

---

## 코멘트 작성 가이드

### 형식

```
❌ [문제점]
현재 코드의 문제점을 간단히 설명

✅ [개선 방안]
구체적인 개선 방법 제시

📋 [참고]
관련 원칙: [원칙 번호 및 이름]
```

### 예시

```
❌ 중첩된 삼항 연산자로 인해 로직을 파악하기 어렵습니다.

const status = isA ? (isB ? "BOTH" : "A") : (isB ? "B" : "NONE");

✅ IIFE 패턴을 사용하여 각 조건을 명확히 표현하세요.

const status = (() => {
  if (isA && isB) return "BOTH";
  if (isA) return "A";
  if (isB) return "B";
  return "NONE";
})();

📋 참고: 1.4 복잡한 삼항 연산자 단순화
```

---

## 추가 참고사항

- 코드 검토는 비판이 아닌 코드 품질 향상을 위한 협업입니다
- 제안은 구체적이고 실행 가능해야 합니다
- 긍정적인 면도 언급하여 균형잡힌 피드백을 제공합니다
- 팀의 컨텍스트를 고려하여 유연하게 적용합니다
