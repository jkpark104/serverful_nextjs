# ArgoCD 배포 가이드

## 사전 요구사항

- Kubernetes 클러스터 (로컬 또는 EKS)
- kubectl CLI
- ArgoCD CLI
- Helm 3
- AWS CLI (EKS 배포 시 필요)

## ArgoCD 설치

1. ArgoCD 네임스페이스 생성 및 설치:

```bash
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
```

2. ArgoCD CLI 설치 (Mac OS):

```bash
brew install argocd
```

3. 초기 admin 비밀번호 확인:

```bash
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d
```

4. ArgoCD UI 접근:

```bash
kubectl port-forward svc/argocd-server -n argocd 8080:443
```

브라우저에서 https://localhost:8080 접속 (사용자: admin)

## Git 저장소 등록

1. Git 저장소 시크릿 적용:

```bash
# repository.yaml 파일의 Git URL을 수정한 후
kubectl apply -f helm-chart/argocd/repository.yaml
```

## 애플리케이션 배포

### 로컬 Kubernetes 환경 배포

로컬 환경 특징:

- 단일 Pod 실행 (replicaCount: 1)
- 로컬 이미지 사용
- ClusterIP 서비스 타입
- 적은 리소스 할당 (CPU: 500m, Memory: 512Mi)

1. 로컬 환경용 ArgoCD Application 생성:

```zsh
cat << 'EOF' | kubectl apply -f -
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: serverful-nextjs-local
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/jkpark104/serverful_nextjs
    targetRevision: HEAD
    path: helm-chart/serverful-nextjs
    helm:
      valueFiles:
        - values.yaml
  destination:
    server: https://kubernetes.default.svc
    namespace: serverful-nextjs-local
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
EOF
```

### EKS 환경 배포

EKS 환경 특징:

- 고가용성을 위한 다중 Pod 실행 (replicaCount: 2)
- AWS ECR 레지스트리 사용
- LoadBalancer 서비스 타입 (AWS ELB 자동 생성)
- 더 많은 리소스 할당 (CPU: 1000m, Memory: 1Gi)

1. ECR 로그인 (필요한 경우):

```bash
aws ecr get-login-password --region ap-northeast-2 | docker login --username AWS --password-stdin 637423184630.dkr.ecr.ap-northeast-2.amazonaws.com
```

2. EKS 환경용 ArgoCD Application 생성:

```zsh
cat << 'EOF' | kubectl apply -f -
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: serverful-nextjs-eks
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/jkpark104/serverful_nextjs
    targetRevision: HEAD
    path: helm-chart/serverful-nextjs
    helm:
      valueFiles:
        - values-eks.yml
  destination:
    server: https://kubernetes.default.svc
    namespace: serverful-nextjs-eks
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
EOF
```

### 배포 상태 확인

- ArgoCD UI에서 애플리케이션 상태 확인
- 또는 CLI 사용:

```bash
# 로컬 환경
argocd app get serverful-nextjs-local
argocd app sync serverful-nextjs-local

# EKS 환경
argocd app get serverful-nextjs-eks
argocd app sync serverful-nextjs-eks
```

## 배포 업데이트

1. Git 저장소에 변경사항 푸시
2. ArgoCD가 자동으로 변경사항 감지 및 동기화
3. 수동 동기화가 필요한 경우:

```bash
# 로컬 환경
argocd app sync serverful-nextjs-local

# EKS 환경
argocd app sync serverful-nextjs-eks
```

## 트러블슈팅

1. 동기화 상태 확인:

```bash
argocd app get serverful-nextjs-local  # 또는 serverful-nextjs-eks
```

2. 애플리케이션 로그 확인:

```bash
# 로컬 환경
kubectl logs -n serverful-nextjs-local deployment/serverful-nextjs

# EKS 환경
kubectl logs -n serverful-nextjs-eks deployment/serverful-nextjs
```

3. ArgoCD 컨트롤러 로그 확인:

```bash
kubectl logs -n argocd deployment/argocd-application-controller
```

## 초기화 및 복구 가이드

### 로컬 환경 초기화

1. 실행 중인 포트 포워딩 프로세스 확인 및 종료:

```bash
# 포트 포워딩 프로세스 확인
ps aux | grep port-forward

# 프로세스 종료 (PID는 실제 프로세스 ID로 대체)
kill <PID>
```

2. 배포된 리소스 삭제:

```bash
# 애플리케이션 삭제
kubectl delete application serverful-nextjs-local -n argocd

# 애플리케이션 네임스페이스 삭제
kubectl delete namespace serverful-nextjs-local

# Git 저장소 설정 삭제
kubectl delete -f helm-chart/argocd/repository.yaml

# ArgoCD 삭제
kubectl delete namespace argocd
```

### 환경 복구

1. ArgoCD 재설치:

```bash
# ArgoCD 네임스페이스 생성 및 설치
kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# ArgoCD 서버 접근을 위한 포트 포워딩
kubectl port-forward svc/argocd-server -n argocd 8080:443
```

2. Git 저장소 재등록:

```bash
# repository.yaml 적용
kubectl apply -f helm-chart/argocd/repository.yaml
```

3. 애플리케이션 재배포:

```bash
# 로컬 환경 애플리케이션 배포
cat << 'EOF' | kubectl apply -f -
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: serverful-nextjs-local
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/jkpark104/serverful_nextjs
    targetRevision: HEAD
    path: helm-chart/serverful-nextjs
    helm:
      valueFiles:
        - values.yaml
  destination:
    server: https://kubernetes.default.svc
    namespace: serverful-nextjs-local
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
EOF
```

4. 애플리케이션 접근:

```bash
# Next.js 애플리케이션 포트 포워딩
kubectl port-forward svc/serverful-nextjs-local -n serverful-nextjs-local 3000:3000
```

이제 http://localhost:3000 으로 애플리케이션에 접근할 수 있습니다.

```

```
