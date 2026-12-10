# API 요약

`pAIr-back` develop 컨트롤러 기준입니다. 요청과 응답의 자세한 형식은 Swagger 명세에서 봅니다.

| 보는 곳 | 주소 |
| --- | --- |
| 서버 없이 보는 명세(읽기 전용) | https://kosamigo.github.io/.github/api/ |
| 로컬 서버의 Swagger UI | `http://localhost:8180/swagger-ui.html` (운영 서버는 꺼 둠) |
| 명세 파일 다시 뽑기 | `backend/`에서 `./gradlew test --tests '*OpenApiIntegrationTest' -PopenapiOut=build/openapi/openapi.json` |

권한 표기: **공개**(로그인 없음), **로그인**, **USER**, **MANAGER**, **콘솔**(MANAGER, PROCTOR, ADMIN), **ADMIN**, **입장 토큰**(실전 응시자).

## 인증 `/api/auth`

| 메서드 경로 | 설명 | 권한 |
| --- | --- | --- |
| POST `/email-verifications` | 가입 인증 코드 발송(IP별 제한) | 공개 |
| POST `/signup` | 가입(약관 동의 버전 기록) | 공개 |
| POST `/login` | 로그인(이메일, IP별 실패 횟수 제한) | 공개 |
| POST `/refresh` | 쿠키의 리프레시 토큰으로 재발급 | 쿠키 |
| POST `/logout` | 세션 폐기 | 로그인 |
| GET, PATCH `/me` | 내 정보 | 로그인 |
| PATCH `/me/nickname`, `/me/ranking`, `/password` | 닉네임, 랭킹 공개, 비밀번호 | 로그인 |
| POST `/withdrawal` | 탈퇴(개인정보 익명화) | 로그인 |
| POST `/onboarding/email-verification(s)` | 기업 계정 온보딩 인증 | 로그인 |

## 과제와 응시 `/api`

| 메서드 경로 | 설명 | 권한 |
| --- | --- | --- |
| GET `/tasks`, `/tasks/{id}` | 자가진단 과제 목록, 상세 | 공개 |
| POST `/attempts` | 자가진단 응시 시작(크레딧 차감, 부족하면 402) | USER |
| GET `/attempts` | 내 응시 목록 | 로그인 |
| GET `/attempts/{id}` | 응시 상태 | 주인, 실전 |
| GET, PUT `/attempts/{id}/file` | 작업 파일 읽기, 저장 | 주인, 실전 |
| POST `/attempts/{id}/language` | 언어 전환(Java, Python, C++) | 주인, 실전 |
| POST `/attempts/{id}/build`, `/run` | 빌드, 실행(분당 10회, 대기열이 차면 503) | 주인, 실전 |
| POST `/attempts/{id}/diagnostics`, `/complete`, `/definition` | 편집기 오류, 자동 완성, 정의로 이동 | 주인, 실전 |
| POST `/attempts/{id}/chat/stream` | AI 채팅 SSE | 주인, 실전 |
| POST `/attempts/{id}/edits` | AI 수정 제안 적용, 거절 기록 | 주인, 실전 |
| GET `/attempts/{id}/questions`, PUT `/questions/{qid}/answer` | 비개발 문항과 답 | 주인, 실전 |
| GET `/attempts/{id}/materials`, `/materials/pages` | 과제 자료(PDF 쪽 단위) | 주인, 실전 |
| POST `/attempts/{id}/submit`, `/followups` | 제출, 후속 질문 답(채점 시작) | 주인, 실전 |
| GET `/attempts/{id}/report` | 리포트 | 자가진단 본인, 실전은 그 회사 MANAGER |
| POST `/attempts/{id}/rescore` | 재채점(하루 10회) | 자가진단 |
| GET `/attempts/{id}/checkpoints`, `/tree`, `/compare` | 체크포인트, 복기 트리, 두 풀이 비교 | 자가진단 |
| POST `/checkpoints/{id}/rollback` | 그 시점에서 새 응시로 갈라짐(크레딧 차감) | 자가진단 |
| DELETE `/attempts/{id}` | 미제출 응시 삭제 | 주인 |

## 랭킹, 크레딧, 기타

| 메서드 경로 | 설명 | 권한 |
| --- | --- | --- |
| GET `/api/rankings`, `/rankings/seasons/{season}`, `/tasks/{id}/ranking` | MMR 랭킹, 시즌, 과제별 랭킹 | 로그인 |
| GET `/api/recommendations/tasks` | 추천 과제 | 로그인 |
| GET, POST `/api/attempts/{id}/stars` | 과제 별점 | 로그인 |
| POST `/api/task-issues` | 과제 문제 건의 | 로그인 |
| GET `/api/credits`, `/credits/products`, `/credits/ledger` | 잔액, 상품, 원장 | 로그인 |
| POST `/api/credits/purchases`, `/{orderId}/confirm`, `/refund` | 주문, 토스 승인, 환불 | USER |
| GET `/api/notifications`, POST `/{id}/read` | 콘솔 알림 | 로그인 |
| GET `/api/push/config`, POST `/api/push/subscriptions`, `/subscriptions/remove` | 브라우저 알림(웹 푸시) 사용 여부와 공개 키, 이 브라우저 등록·해제 | 로그인 |
| GET `/api/announcements` | 지금 보여 줄 장애·점검 공지 | 공개 |
| GET, POST `/api/admin/announcements`, POST `/{id}/close` | 공지 목록, 올리기, 내리기 | ADMIN |
| POST `/api/client-errors` | 프런트 오류 수집 | 공개 |

## 실전 응시자 `/api/entry/{token}`

로그인 없이 입장 토큰으로 본인을 확인합니다.

| 메서드 경로 | 설명 |
| --- | --- |
| GET `/api/time` | 서버 시각(남은 시간 보정) |
| GET `/api/entry/{token}` | 입장 정보(회차, 감독 방식, 동의 버전) |
| POST `/consent`, `/enter`, `/start`, `/heartbeat` | 동의, 입장, 시작, 연결 신호(10초) |
| POST `/env-progress`, `/env-check/photos` | 환경 점검 진행, 점검 사진 |
| POST `/tasks/{taskId}/submit`, `/submit` | 과제별 제출, 전체 제출 |
| POST `/proctor-events`, `/proctor-events/{clientId}/clip` | 감독 이벤트(`clientId`로 중복 방지), 증거 구간 사진 |
| GET `/notices`, POST `/notices/{id}/read` | 감독관 안내 메시지 |

## 기업 콘솔 `/api/console`

| 메서드 경로 | 설명 | 권한 |
| --- | --- | --- |
| GET, POST `/sessions` | 회차 목록, 생성 | 콘솔, 생성은 MANAGER |
| GET, PUT `/sessions/{id}`, POST `/cancel` | 상세, 수정, 취소(시작 전) | MANAGER |
| POST `/sessions/{id}/participants`, `/participants/csv` | 대상자 추가, CSV, XLSX 업로드 | MANAGER |
| POST `/participants/{pid}/invite`, `/restore-link` | 초대 메일, 링크 복구 | MANAGER, 복구는 콘솔 |
| GET `/sessions/{id}/events`, PUT `/events/{eid}/review` | 감독 이벤트, 의심 또는 기각 판정 | 콘솔 |
| GET `/events/{eid}/snapshot`, `/clip` | 증거 사진, 구간 | 콘솔 |
| GET `/retention`, POST `/retention/extend` | 사진 보관 기간, 연장 | 콘솔 |
| GET `/env-check-failures`, `/participants/{pid}/env-check` | 환경 점검 미통과, 점검 내용 | 콘솔 |
| POST `/participants/{pid}/notices` | 응시자에게 안내 메시지 | 콘솔 |
| GET `/sessions/{id}/results`, `.csv`, `.xlsx` | 결과와 내보내기 | MANAGER |
| POST `/sessions/{id}/rescue` | 멈춘 응시 다시 채점으로 넘기기 | MANAGER |
| GET `/sessions/{id}/audit-logs` | 회차 변경 감사 기록 | MANAGER |
| GET, POST `/session-compose/options`, `/suggest` | 회차 빠른 구성(직무 x 시간 칸에 과제 추천) | MANAGER |
| GET `/company/members`, POST `/company/proctor-invites` | 회사 회원, 감독관 초대 | MANAGER |

## 기업 가입

| 메서드 경로 | 설명 | 권한 |
| --- | --- | --- |
| POST `/api/company-inquiries` | 기업 도입 문의 | 공개 |
| GET `/api/company-invites/{token}`, POST `/accept` | 초대 확인, 수락과 가입 | 초대 토큰 |

## 관리자

| 메서드 경로 | 설명 |
| --- | --- |
| GET `/api/admin/company-inquiries`, POST `/{id}/approve`, `/reject` | 도입 문의 승인, 거절 |
| GET, DELETE `/api/admin/companies/{id}` | 회사 관리 |
| GET `/api/admin/stats`, `/api/admin/members` | 통계, 회원 목록 |
| GET `/api/admin/monitoring` | 서버 현황: 지금 값, 항목별 상태(health), 지표 기록(`?range=10m`(기본)·`30m`·`1h`·`24h`, 24시간은 5분 평균), 실전 시험 지표(추론 서버, 자동 제출, 감독 사진), AI 사용량(호출·실패·토큰·추정 비용·용도별) |
| GET `/api/console/tasks/{id}`, POST `/publish`, `/hide`, PATCH `/usage` | 과제 검수, 공개, 숨김, 용도 |
| POST `/api/admin/task-gen`, `/task-gen/auto`, GET `/cost-estimate` | 과제 생성, 자동 생성, 예상 비용 |
| GET `/api/admin/task-gen/jobs`, POST `/{jobId}/cancel`, `/retry` | 생성 작업 관리 |
| POST `/api/admin/task-gen/variants` | 언어판 생성 |
| GET `/api/admin/tasks/{code}/gen-report` | 생성 보고서(단계별 재생성 원인, 비용) |
| GET `/api/admin/vision-server`, POST `/start`, `/stop` | 추론 서버 켜기, 끄기 |
| `/api/grader/**` | 채점 실험(프롬프트 버전, 실험 실행, 비용 추정, 결과 내보내기) |

## WebSocket과 내부 API

| 경로 | 설명 |
| --- | --- |
| `/ws/vision` | 서버 추론 감독. 웹캠과 휴대폰 JPEG를 받아 최신 한 장만 추론 서버로 넘김. 소켓당 초당 3장 처리 |
| `/ws/proctor` | 휴대폰 보조 카메라 프레임 중계(이전 방식, 서버는 분석하지 않음) |
| `/internal/vision/events`, `/register` | 추론 서버 콜백. HMAC 서명만 인정 |
| `/internal/run`, `/build`, `/check` | 샌드박스 서버 전용. 앱 서버가 공유 토큰으로만 호출 |
| 관리 포트 8181 `/actuator/health`, `/prometheus`, `/livesessions` | 헬스 체크, 지표, 배포 게이트용 진행 중 회차 |
