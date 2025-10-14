This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## 배포 설정 가이드

### 사전 준비사항

1. GitHub 저장소 설정:

   - GitHub Packages 권한 확인
   - `GITHUB_TOKEN` 시크릿 확인 (자동 생성됨)

2. EKS 클러스터 생성:

```bash
# EKS 클러스터 및 노드 그룹 생성
eksctl create cluster \
    --name serverful-nextjs-cluster \
    --region ap-northeast-2 \
    --node-type t3.medium \
    --nodes 2 \
    --nodes-min 1 \
    --nodes-max 3 \
    --managed

# 클러스터 생성 확인
aws eks describe-cluster \
    --name serverful-nextjs-cluster \
    --region ap-northeast-2 \
    --query 'cluster.status'
```

### GitHub Container Registry (GHCR) 설정

1. 이미지 태그 형식: `ghcr.io/USERNAME/REPOSITORY:YYYYMMDDHHMM`
2. 이미지는 자동으로 GitHub Packages에 저장됨
3. GitHub Actions에서 자동으로 인증 처리

### ArgoCD Image Updater 설치

ArgoCD가 자동으로 새로운 이미지를 감지하고 배포하기 위해 Image Updater를 설치합니다:

```bash
# ArgoCD Image Updater 설치
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj-labs/argocd-image-updater/stable/manifests/install.yaml

# GHCR 접근을 위한 시크릿 생성
kubectl create secret docker-registry ghcr-secret \
  --docker-server=ghcr.io \
  --docker-username=$GITHUB_USER \
  --docker-password=$GITHUB_TOKEN \
  -n argocd
```

### 리소스 제거

프로젝트 종료 후 불필요한 비용 발생을 방지하기 위해 생성한 리소스를 제거합니다:

```bash
# EKS 클러스터 삭제
eksctl delete cluster \
    --name serverful-nextjs-cluster \
    --region ap-northeast-2
```

### 주의사항

- EKS 클러스터 생성에는 약 15-20분이 소요됩니다.
- 클러스터가 생성되면 자동으로 kubeconfig가 업데이트됩니다.
- GitHub Container Registry의 이미지는 GitHub 저장소 설정에서 관리할 수 있습니다.
- ArgoCD Image Updater는 GHCR의 새로운 이미지를 자동으로 감지하여 배포합니다.
