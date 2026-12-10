# pAIr: AI 활용 역량 진단 플랫폼

<a href="https://github.com/KosAmigo"><img src="https://raw.githubusercontent.com/KosAmigo/.github/main/profile/buttons/home.svg" alt="프로젝트 소개"></a>
<a href="https://kosamigo.github.io/.github/"><img src="https://raw.githubusercontent.com/KosAmigo/.github/main/profile/buttons/preview.svg" alt="서버 없이 보기"></a>

> 정답 코드만 보는 시험이 아니라, **AI에게 무엇을 맡기고 어떻게 확인하고 어디서 직접 판단했는지**를 재는 서비스입니다.
> 응시자는 브라우저에서 코드를 고치고 실행하며 내장 AI와 대화해 과제를 풉니다. 제출하면 AI 채점 모델 4표가 대화와 작업 기록을 근거로 6개 역량 점수를 매깁니다.

| 저장소 | 내용 |
| --- | --- |
| [pAIr-back](https://github.com/KosAmigo/pAIr-back) | Spring Boot 백엔드, 코드 실행 샌드박스, 배포 스크립트 |
| [pAIr-front](https://github.com/KosAmigo/pAIr-front) | React 프런트엔드 |
| [pAIr-vision](https://github.com/KosAmigo/pAIr-vision) | 실전 시험 카메라 감독용 GPU 추론 서버 |
| pAIr-docs (여기) | 서비스, 구조, 기술 검증 문서 |

## 한눈에 보기

| 구분 | 자가진단 | 실전 시험 |
| --- | --- | --- |
| 누가 | 개인 회원 | 기업이 초대한 지원자 |
| 시작 | 과제를 골라 크레딧으로 시작 | 메일로 받은 개인 링크로 입장(가입 없음) |
| 감독 | 없음 | 회차마다 선택: 없음 / 브라우저 이벤트 / 웹캠과 휴대폰 사진을 GPU 서버가 분석 |
| 결과 | 리포트, 복기 트리, 점수 추이, 랭킹 | 기업 담당자가 점수 분포, 순위, 감독 기록 확인 |

```mermaid
flowchart LR
  A[과제 선택 또는 입장 링크] --> B[코드 편집, 실행, AI 채팅]
  B --> C[제출과 후속 질문]
  C --> D[Redis 채점 큐]
  D --> E[AI 판정 4표 + 코드가 점수 계산]
  E --> F[리포트]
  F --> G[개인: 복기 트리, 랭킹]
  F --> H[기업: 순위, 분포, 감독 요약]
```

## 시스템 구성

![전체 시스템 아키텍처](설계/아키텍처/전체_시스템_아키텍처.png)

## 대표 기능

| 기능 | 내용 |
| --- | --- |
| 근거 기반 AI 채점 | 모델은 체크 항목을 "근거 대화 턴"과 함께 판정만 하고 점수는 코드가 계산. 근거 없는 판정은 무효 |
| 안전한 코드 실행 | 응시마다 일회용 Docker 컨테이너(Java, Python, C++), 네트워크 차단과 자원 제한, 별도 EC2 |
| 브라우저 IDE | CodeMirror 6, 입력 중 오류 밑줄, 자동 완성, 정의로 이동 |
| AI 채팅 | SSE 스트리밍, 파일과 PDF 첨부, AI 수정 제안 적용 |
| 복기 트리 | 질문마다 자동 체크포인트, 원하는 시점에서 갈라 다시 풀고 두 풀이를 비교 |
| AI 과제 생성 | 설계도, 작성, 정답, 자동 검사 단계로 과제를 만들고 세 언어판까지 검증 |
| 실전 시험 감독 | 브라우저 이탈 감지, GPU 서버 사진 분석, 이벤트 앞 8초 뒤 4초 증거 사진 |
| 운영 | 블루그린 무중단 배포, Prometheus와 Grafana, Slack 경보, 매일 DB 백업 |

## 대표 숫자

모두 측정 조건과 한계가 있습니다. 자세한 내용은 [기술검증_및_개선](기술검증_및_개선/README.md)에 있습니다.

| 항목 | 결과 |
| --- | --- |
| 동시 제출 100건 | 7개 시나리오(강제 종료 포함) 모두 유실 0, 중복 채점 0 |
| 채점 처리량 | 병목 수정 후 동시 8건에서 분당 5.2건 → 13.3건 |
| 응시 목록 API | N+1 제거로 60건 기준 8,956ms → 255ms, DB 문장 695개 → 21개 |
| 샌드박스 격리 | 운영 EC2에서 세 언어 34개 격리 항목 모두 통과 |
| 채점 정확도 | 평가 세트 54개에서 기대 점수대 안 23개 → 45개, 판정 일치 83.7% → 93.3% |
| 감독 추론 서버 | GPU 1장으로 20명의 웹캠, 휴대폰 사진 20분, 버린 사진 0장, 경고 지연 p95 0.10초 |

## 팀

| 팀원 | 맡은 흐름 | 주요 기술 | 기록 |
| --- | --- | --- | --- |
| 성진 | 플랫폼 | 인증과 JWT, 회사 분리, 크레딧과 토스 결제, Redis 채점 큐, 블루그린 배포, 모니터링 | [성진.md](기술검증_및_개선/성진.md) |
| 문희 | 응시 | Docker 샌드박스, 편집기 진단, AI 채팅 스트리밍, 체크포인트와 복기 트리 | [문희.md](기술검증_및_개선/문희.md) |
| 정현 | 채점과 과제 생성 | LLM 채점 엔진과 평가 세트, RAG(pgvector), AI 과제 생성 파이프라인, Batch API | [정현.md](기술검증_및_개선/정현.md) |
| 상혁 | 실전 시험 | 회차, 초대, 입장, 자동 제출, 카메라 감독(Web Worker, GPU 추론 서버), RunPod 운영 | [상혁.md](기술검증_및_개선/상혁.md) |

기간: 2026-11-10 ~ 2026-12-07 (약 4주)

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| 백엔드 | Java 21, Spring Boot 3.5.8, Spring AI 1.1.8, Spring Data JPA, Flyway, WebSocket, SSE, 가상 스레드 |
| 데이터 | PostgreSQL(pgvector), Redis(스트림 큐, 호출 제한), ShedLock, AWS S3 |
| AI | Claude(Haiku, Sonnet), OpenAI(gpt 계열), text-embedding-3-small, Batch API, 프롬프트 캐시 |
| 프런트 | React 19, TypeScript, Vite, React Router 7, TanStack Query, Zustand, Tailwind CSS 4, CodeMirror 6 |
| 감독 | MediaPipe, Web Worker, D-FINE, RTMW(ONNX Runtime GPU), RunPod |
| 인프라 | AWS EC2, RDS, S3(서울 리전), Docker Compose, nginx, Caddy, GitHub Actions, GHCR |
| 관측 | Actuator, Micrometer, Prometheus, Alertmanager(Slack), Grafana |
| 테스트 | JUnit 5(테스트 약 2,300개), H2와 실제 PostgreSQL, Playwright e2e, JaCoCo, Qodana |

## 문서 목록

| 문서 | 내용 |
| --- | --- |
| [서비스_소개.md](서비스_소개.md) | 사용자별 기능, 화면 목록, 사용 흐름 |
| [설계/화면설계서](설계/화면설계서/index.html) | 화면 24개 캡처와 번호별 설명([PDF](설계/화면설계서/pAIr_화면설계서.pdf)) |
| [아키텍처.md](아키텍처.md) | 시스템 구성, 백엔드와 프런트 구조, 데이터, 비동기 처리, 배포 |
| [설계/아키텍처](설계/아키텍처/) | 시스템, AI 서비스, 인프라 아키텍처 그림(PNG와 HTML 원본) |
| [설계/ERD.md](설계/ERD.md) | 테이블 관계도(영역별 7개 다이어그램) |
| [AI_기능.md](AI_기능.md) | 채점, 과제 생성, AI 채팅, RAG, 카메라 감독 추론 |
| [API.md](API.md) | 엔드포인트 요약 |
| [실행과_운영.md](실행과_운영.md) | 로컬 실행, 테스트, 배포, 모니터링, 꺼 둔 기능 |
| [기술검증_및_개선/](기술검증_및_개선/README.md) | 팀원별 문제 해결 기록과 근거 커밋 |
| [평가/채점_기준표.md](평가/채점_기준표.md) | 6개 역량 배점과 점수 계산 |
| [설계/좋은_과제_기준.md](설계/좋은_과제_기준.md) | AI 과제 생성기와 검수가 따르는 기준(M, Q 번호) |
| [설계/샌드박스_서버_운영.md](설계/샌드박스_서버_운영.md) | 코드 실행 서버 구성, 보안, 측정, 시험 날 체크리스트 |
| [옛_문서_경로_안내.md](옛_문서_경로_안내.md) | 코드 주석에 적힌 옛 문서 경로를 지금 문서와 원문으로 연결 |
