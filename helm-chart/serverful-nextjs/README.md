# 간단한 Next.js Helm Chart

이 Helm Chart는 Next.js 애플리케이션을 Kubernetes에 간단하게 배포하기 위한 최소한의 설정입니다.

## 빠른 시작

### 1. Docker 이미지 빌드

```bash
docker build -t your-registry/serverful-nextjs:latest .
docker push your-registry/serverful-nextjs:latest
```

### 2. 배포

```bash
# 기본 배포
helm install my-app helm-chart/serverful-nextjs/

# 이미지 설정하여 배포
helm install my-app helm-chart/serverful-nextjs/ \
  --set image.repository=your-registry/serverful-nextjs \
  --set image.tag=latest
```

### 3. 접근

```bash
# 포트 포워딩으로 로컬 접근
kubectl port-forward svc/my-app-serverful-nextjs 8080:3000

# 브라우저에서 http://localhost:8080 접근
```

## 설정

### 주요 설정값

| 설정                      | 기본값             | 설명                 |
| ------------------------- | ------------------ | -------------------- |
| `replicaCount`            | `1`                | Pod 복제본 수        |
| `image.repository`        | `serverful-nextjs` | Docker 이미지 저장소 |
| `image.tag`               | `latest`           | 이미지 태그          |
| `service.port`            | `3000`             | 서비스 포트          |
| `resources.limits.cpu`    | `500m`             | CPU 제한             |
| `resources.limits.memory` | `512Mi`            | 메모리 제한          |

### 사용자 정의 설정

`my-values.yaml` 파일 생성:

```yaml
replicaCount: 2
image:
  repository: my-registry/my-app
  tag: v1.0.0
resources:
  limits:
    cpu: 1000m
    memory: 1Gi
```

배포:

```bash
helm install my-app helm-chart/serverful-nextjs/ -f my-values.yaml
```

## 관리

### 업그레이드

```bash
helm upgrade my-app helm-chart/serverful-nextjs/
```

### 제거

```bash
helm uninstall my-app
```

### 상태 확인

```bash
# Pod 상태
kubectl get pods

# 서비스 상태
kubectl get svc

# 로그 확인
kubectl logs -l app.kubernetes.io/name=serverful-nextjs -f
```

## 📚 Helm 템플릿 문법 가이드 (초보자용)

### 기본 문법

Helm 템플릿에서 사용되는 주요 문법들:

```yaml
# 1. 값 출력: values.yaml의 값을 가져옵니다
{{ .Values.replicaCount }}

# 2. 함수 호출: _helpers.tpl에 정의된 함수를 사용합니다
{{ include "serverful-nextjs.fullname" . }}

# 3. 조건문: 값이 있을 때만 실행
{{- if .Values.ingress.enabled }}
ingress 설정
{{- end }}

# 4. 반복문: 배열의 각 항목에 대해 반복
{{- range .Values.env }}
- name: {{ .name }}
  value: {{ .value }}
{{- end }}

# 5. 들여쓰기: | nindent 4는 4칸 들여쓰기
labels:
  {{- include "serverful-nextjs.labels" . | nindent 4 }}

# 6. YAML 변환: 객체를 YAML로 변환
resources:
  {{- toYaml .Values.resources | nindent 12 }}
```

### 자주 사용되는 변수들

```yaml
{{ .Chart.Name }}           # 차트 이름
{{ .Chart.Version }}        # 차트 버전
{{ .Release.Name }}         # 릴리스 이름 (helm install에서 지정)
{{ .Release.Namespace }}    # 배포될 네임스페이스
{{ .Values.키이름 }}         # values.yaml의 값들
```

### 디버깅 팁

```bash
# 템플릿이 어떻게 렌더링되는지 확인
helm template my-release ./helm-chart/serverful-nextjs/

# 특정 파일만 확인
helm template my-release ./helm-chart/serverful-nextjs/ -s templates/deployment.yaml

# 실제 배포 전에 미리보기
helm install my-release ./helm-chart/serverful-nextjs/ --dry-run --debug
```

그게 전부입니다! 🚀
