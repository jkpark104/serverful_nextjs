{{/*
===============================================================================
Helm 템플릿 헬퍼 함수들을 정의하는 파일입니다
이 파일의 함수들은 다른 템플릿에서 {{ include "함수이름" . }} 형태로 재사용됩니다
중복되는 코드를 줄이고 일관성을 유지하기 위해 사용합니다

주요 개념:
- {{/* */}}: 주석 (렌더링 결과에 포함되지 않음)
- {{- define "이름" -}}: 함수 정의 시작
- {{- end }}: 함수 정의 끝
- . (점): 현재 컨텍스트 (values, chart 정보 등이 포함)
- | trunc 63: 문자열을 63자로 자르기 (Kubernetes 이름 제한)
- | trimSuffix "-": 끝에 있는 "-" 문자 제거
===============================================================================
*/}}

{{/*
앱의 기본 이름을 생성하는 함수
사용자가 nameOverride를 설정했으면 그 값을, 아니면 Chart.Name을 사용
*/}}
{{- define "serverful-nextjs.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
앱의 전체 이름을 생성하는 함수 (가장 많이 사용됨)
Kubernetes 리소스들의 이름으로 사용됩니다

생성 규칙:
1. fullnameOverride가 있으면 그 값 사용
2. 없으면 "릴리스이름-차트이름" 조합으로 생성
3. 단, 릴리스 이름에 이미 차트 이름이 포함되어 있으면 릴리스 이름만 사용

예시:
- 릴리스: my-app, 차트: serverful-nextjs → my-app-serverful-nextjs
- 릴리스: serverful-nextjs, 차트: serverful-nextjs → serverful-nextjs
*/}}
{{- define "serverful-nextjs.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
차트 이름과 버전을 조합한 문자열 생성
helm.sh/chart 라벨의 값으로 사용됩니다
"+" 문자는 "_"로 변환 (Kubernetes 라벨 규칙)

예시: serverful-nextjs-0.1.0
*/}}
{{- define "serverful-nextjs.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
모든 Kubernetes 리소스에 공통으로 붙이는 라벨들
이 라벨들로 리소스를 식별하고 관리할 수 있습니다

포함되는 라벨:
- helm.sh/chart: 차트 정보
- app.kubernetes.io/name: 앱 이름
- app.kubernetes.io/instance: 릴리스 인스턴스
- app.kubernetes.io/version: 앱 버전
- app.kubernetes.io/managed-by: Helm으로 관리됨을 표시
*/}}
{{- define "serverful-nextjs.labels" -}}
helm.sh/chart: {{ include "serverful-nextjs.chart" . }}
{{ include "serverful-nextjs.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Pod를 선택하기 위한 라벨들 (Deployment와 Service에서 사용)
Deployment의 selector와 Service의 selector에서 동일한 값을 사용해야
Service가 올바른 Pod들을 찾을 수 있습니다

포함되는 라벨:
- app.kubernetes.io/name: 앱 이름
- app.kubernetes.io/instance: 릴리스 인스턴스
*/}}
{{- define "serverful-nextjs.selectorLabels" -}}
app.kubernetes.io/name: {{ include "serverful-nextjs.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}