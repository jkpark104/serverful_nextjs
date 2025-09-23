# 🚀 Serverful Next.js Helm 배포 가이드

## 📋 목차

1. [사전 준비사항](#사전-준비사항)
2. [로컬 쿠버네티스 환경 설정](#로컬-쿠버네티스-환경-설정)
3. [Docker 이미지 빌드](#docker-이미지-빌드)
4. [Helm Chart 배포](#helm-chart-배포)
5. [애플리케이션 접근](#애플리케이션-접근)
6. [상태 확인 및 관리](#상태-확인-및-관리)
7. [종료 및 정리](#종료-및-정리)

---

## 🛠️ 사전 준비사항

### 필수 도구 설치 확인

```bash
# Docker 확인
docker --version

# Kubernetes CLI 확인
kubectl version --client

# Helm 확인
helm version
```

**설치가 필요한 경우:**

- **Docker Desktop**: https://docs.docker.com/get-docker/
- **kubectl**: https://kubernetes.io/docs/tasks/tools/install-kubectl/
- **Helm**: https://helm.sh/docs/intro/install/

---

## ⚙️ 로컬 쿠버네티스 환경 설정

### Docker Desktop 사용 (권장)

#### 1. Kubernetes 활성화

```bash
# Docker Desktop 열기
# Settings > Kubernetes > Enable Kubernetes 체크
# Apply & Restart 클릭
```

#### 2. 상태 확인

```bash
# 클러스터 연결 확인
kubectl cluster-info

# 노드 상태 확인
kubectl get nodes

# 현재 컨텍스트 확인
kubectl config current-context
# 결과: docker-desktop
```

### Minikube 사용 (대안)

```bash
# Minikube 시작
minikube start

# 상태 확인
minikube status

# kubectl 컨텍스트 설정
kubectl config use-context minikube
```

---

## 🐳 Docker 이미지 빌드

### 1. 프로젝트 디렉토리로 이동

```bash
cd /Users/joonkyu/Desktop/develop/serverful_nextjs
```

### 2. Docker 이미지 빌드

```bash
# 이미지 빌드 (로컬 태그)
docker build -t serverful-nextjs:latest .

# 빌드 진행 상황 확인
# ✅ Successfully built [이미지ID]
# ✅ Successfully tagged serverful-nextjs:latest
```

### 3. 빌드된 이미지 확인

```bash
# 이미지 목록 확인
docker images | grep serverful-nextjs

# 예상 결과:
# serverful-nextjs   latest   [이미지ID]   [시간]   [크기]
```

---

## 📦 Helm Chart 배포

### 1. Chart 검증

```bash
# Helm Chart 문법 검증
helm lint helm-chart/serverful-nextjs/

# 예상 결과:
# ==> Linting helm-chart/serverful-nextjs/
# [INFO] Chart.yaml: icon is recommended
# 1 chart(s) linted, 0 chart(s) failed
```

### 2. 템플릿 렌더링 테스트

```bash
# 템플릿이 올바르게 렌더링되는지 확인
helm template my-app helm-chart/serverful-nextjs/

# YAML 출력이 정상적으로 나오면 성공
```

### 3. 드라이런으로 배포 시뮬레이션

```bash
# 실제 배포 전 시뮬레이션
helm install my-nextjs-app helm-chart/serverful-nextjs/ \
  --set image.repository=serverful-nextjs \
  --set image.tag=latest \
  --dry-run --debug
```

### 4. 실제 배포

```bash
# Helm으로 애플리케이션 배포
helm install my-nextjs-app helm-chart/serverful-nextjs/ \
  --set image.repository=serverful-nextjs \
  --set image.tag=latest

# 예상 결과:
# NAME: my-nextjs-app
# LAST DEPLOYED: [시간]
# NAMESPACE: default
# STATUS: deployed
# REVISION: 1
```

### 5. 배포 상태 확인

```bash
# Helm 릴리스 확인
helm list

# 예상 결과:
# NAME           NAMESPACE  REVISION  UPDATED  STATUS    CHART
# my-nextjs-app  default    1         [시간]   deployed  serverful-nextjs-0.1.0
```

---

## 🌐 애플리케이션 접근

### 1. Pod 상태 확인

```bash
# Pod 상태 확인 (Running 상태가 되어야 함)
kubectl get pods

# 예상 결과:
# NAME                                    READY   STATUS    RESTARTS   AGE
# my-nextjs-app-serverful-nextjs-[해시]   1/1     Running   0          30s
```

### 2. 서비스 상태 확인

```bash
# 서비스 확인
kubectl get svc

# 예상 결과:
# NAME                           TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
# my-nextjs-app-serverful-nextjs ClusterIP   10.96.xxx.xxx   <none>        3000/TCP   1m
```

### 3. 포트 포워딩으로 접근

```bash
# 포트 포워딩 실행 (백그라운드에서 계속 실행됨)
kubectl port-forward svc/my-nextjs-app-serverful-nextjs 8080:3000

# 예상 결과:
# Forwarding from 127.0.0.1:8080 -> 3000
# Forwarding from [::1]:8080 -> 3000
```

### 4. 웹 브라우저에서 접근

```
브라우저 주소창에 입력: http://localhost:8080
```

**또는 터미널에서 테스트:**

```bash
# 새 터미널 창에서
curl http://localhost:8080
```

---

## 📊 상태 확인 및 관리

### 실시간 모니터링

#### Pod 로그 확인

```bash
# 실시간 로그 확인
kubectl logs -l app.kubernetes.io/name=serverful-nextjs -f

# Ctrl+C로 중단
```

#### Pod 상세 정보

```bash
# Pod 상세 정보 확인
kubectl describe pods -l app.kubernetes.io/name=serverful-nextjs
```

#### 리소스 사용량 확인

```bash
# 전체 리소스 확인
kubectl get all

# 특정 네임스페이스의 모든 리소스
kubectl get all -n default
```

### 배포 관리

#### 업그레이드

```bash
# 설정 변경 후 업그레이드
helm upgrade my-nextjs-app helm-chart/serverful-nextjs/ \
  --set replicaCount=2

# 업그레이드 히스토리 확인
helm history my-nextjs-app
```

#### 롤백

```bash
# 이전 버전으로 롤백
helm rollback my-nextjs-app 1

# 롤백 상태 확인
helm status my-nextjs-app
```

---

## 🛑 종료 및 정리

### 1. 포트 포워딩 중단

```bash
# 포트 포워딩이 실행 중인 터미널에서
# Ctrl+C 입력하여 중단
```

### 2. Helm 애플리케이션 제거

```bash
# 배포된 애플리케이션 완전 삭제
helm uninstall my-nextjs-app

# 예상 결과:
# release "my-nextjs-app" uninstalled
```

### 3. 리소스 정리 확인

```bash
# 모든 리소스가 삭제되었는지 확인
kubectl get all

# Pod, Service 등이 모두 제거되었는지 확인
```

### 4. Docker 이미지 정리 (선택사항)

```bash
# 빌드한 이미지 삭제
docker rmi serverful-nextjs:latest

# 사용하지 않는 이미지 정리
docker image prune
```

### 5. 로컬 쿠버네티스 종료

#### Docker Desktop 사용 시

```bash
# 방법 1: Docker Desktop GUI에서
# Docker Desktop > Settings > Kubernetes > Enable Kubernetes 체크 해제

# 방법 2: Docker Desktop 완전 종료
# Docker Desktop 우클릭 > Quit Docker Desktop
```

#### Minikube 사용 시

```bash
# Minikube 중지
minikube stop

# Minikube 삭제 (완전 제거)
minikube delete

# 상태 확인
minikube status
# 결과: host: Stopped 또는 Does Not Exist
```

---

## 🔧 문제 해결

### 자주 발생하는 문제들

#### 1. Pod가 시작되지 않을 때

```bash
# Pod 상태 확인
kubectl get pods

# Pod 상세 정보 확인
kubectl describe pod [POD_NAME]

# 이벤트 확인
kubectl get events --sort-by=.metadata.creationTimestamp
```

#### 2. 이미지를 찾을 수 없을 때

```bash
# Docker 이미지 확인
docker images | grep serverful-nextjs

# 이미지가 없으면 다시 빌드
docker build -t serverful-nextjs:latest .
```

#### 3. 포트 포워딩이 안 될 때

```bash
# 서비스 확인
kubectl get svc

# 올바른 서비스 이름으로 재시도
kubectl port-forward svc/[정확한-서비스-이름] 8080:3000
```

#### 4. 완전 초기화가 필요할 때

```bash
# 모든 리소스 삭제
kubectl delete all --all

# 네임스페이스의 모든 리소스 삭제
kubectl delete all --all -n default
```

---

## 📝 참고사항

- **포트 포워딩**은 개발/테스트 용도로만 사용하세요
- **운영 환경**에서는 Ingress나 LoadBalancer를 사용하세요
- **리소스 제한**을 적절히 설정하여 시스템 안정성을 확보하세요
- **로그 모니터링**을 통해 애플리케이션 상태를 주기적으로 확인하세요

---

## 🎯 성공 확인 체크리스트

- [ ] Docker Desktop/Minikube가 실행 중
- [ ] `kubectl get nodes`에서 Ready 상태 확인
- [ ] Docker 이미지 빌드 성공
- [ ] `helm lint` 통과
- [ ] `helm install` 성공
- [ ] `kubectl get pods`에서 Running 상태
- [ ] 포트 포워딩으로 http://localhost:8080 접근 가능
- [ ] 애플리케이션 정상 로드 확인

모든 단계를 완료하시면 Next.js 애플리케이션이 Kubernetes에서 성공적으로 실행됩니다! 🎉
