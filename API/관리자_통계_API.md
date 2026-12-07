# 관리자 통계 API

**한 줄 요약**: 관리자 콘솔의 "서비스 현황" 화면이 쓰는 API 2개. 회원·응시·점수·AI 비용·결제를 기간별로 모으고, 회원 목록을 보여 준다.

## 한눈에

| 영역 | 엔드포인트 수 | 용도 |
| --- | --- | --- |
| 통계 | 1 | 기간별 회원, 자가진단·실전 응시와 평균 점수, AI 토큰·예상 비용, 크레딧 결제 |
| 회원 목록 | 1 | 역할·이름·이메일로 찾는 회원별 자가진단 이용 현황 |

## 공통 규칙

| 항목 | 규칙 |
| --- | --- |
| 인증·권한 | `Authorization: Bearer <Access Token>`, 관리자(ADMIN)만. 로그인 없음 401, 다른 역할 403 |
| 오류 | HTTP 상태 코드 + `{"message":"화면에 보여 줄 문장"}`. 입력 오류 400 |
| 시간 | 응답의 시각은 ISO-8601 UTC, 기간 날짜는 한국 시간 기준 |
| 집계 | 저장된 기록을 요청 때마다 집계한다(별도 집계 표 없음) |

코드: pAIr-back `domain/stats` (`AdminStatsController`, `AdminMemberController`, `AdminStatsService`).

## 1. 통계

### GET `/api/admin/stats`

| 구분 | 내용 |
| --- | --- |
| 권한 | ADMIN |
| 요청 | `from`, `to` (선택, `YYYY-MM-DD`). `from` 은 그날 0시부터, `to` 는 그날 끝까지 **포함** |
| 기본값 | 둘 다 없으면 오늘까지 최근 30일, 하나만 있으면 나머지를 30일 간격으로 채움 |
| 오류 | 400: 시작일이 종료일보다 늦음, 기간이 366일 초과, 날짜 형식 오류 |

```json
{
  "from": "2026-11-01", "to": "2026-11-15",
  "members": { "users": 120, "companyMembers": 8, "companies": 3, "newUsers": 42, "withdrawn": 2 },
  "selfDiagnosis": {
    "started": 310, "submitted": 240, "scored": 236, "averageScore": 64.3,
    "bands": [ { "range": "0-39", "count": 30 }, { "range": "40-59", "count": 70 },
               { "range": "60-79", "count": 90 }, { "range": "80-100", "count": 46 } ],
    "tasks": [ { "taskId": "order-deadlock", "title": "주문 처리 장애 원인 분석", "scored": 150, "averageScore": 61.2 } ]
  },
  "live": { "sessions": 4, "participants": 55, "started": 98, "submitted": 95, "scored": 95, "averageScore": 58.2, "bands": [ ... ] },
  "ai": {
    "totalUsd": 18.42,
    "selfChat": { "calls": 2100, "inputTokens": 3100000, "outputTokens": 420000, "cachedTokens": 0, "usd": 6.1,
                  "models": [ { "model": "...", "calls": 2100, "inputTokens": 3100000, "outputTokens": 420000, "cachedTokens": 0, "usd": 6.1 } ] },
    "liveChat": { ... }, "scoring": { ... },
    "taskGen": { "jobs": 12, "calls": 140, "inputTokens": 900000, "outputTokens": 120000, "cachedTokens": 50000, "usd": 4.3 },
    "unpricedModels": []
  },
  "credits": { "paidCount": 15, "paidKrw": 224850, "refundedCount": 1, "refundedKrw": 4990 }
}
```

값은 **지금 값**(기간과 무관)과 **기간 값**이 섞여 있다.

| 항목 | 종류 | 기준 |
| --- | --- | --- |
| `members.users` | 지금 | 탈퇴하지 않은 일반 회원(USER) |
| `members.companyMembers` | 지금 | 탈퇴하지 않은 기업 계정(MANAGER·PROCTOR) |
| `members.companies` | 지금 | 삭제하지 않은 회사 |
| `members.newUsers` | 기간 | 가입 시각이 기간 안인 일반 회원 |
| `members.withdrawn` | 기간 | 탈퇴 시각이 기간 안인 계정(회사 삭제로 정리된 멤버 포함) |
| `selfDiagnosis.*`, `live.started/submitted/scored` | 기간 | **응시 시작 시각**이 기간 안인 응시. 지운 응시와 관리자 계정의 응시는 뺌 |
| `live.sessions`, `live.participants` | 기간 | 회차 **시작 시각**이 기간 안이고 취소하지 않은 회차와 그 대상자 |
| `ai.selfChat`, `ai.liveChat` | 기간 | AI 답변을 만든 시각이 기간 안인 채팅(비용이므로 관리자 응시도 포함) |
| `ai.scoring` | 기간 | 채점 시작 시각이 기간 안인 채점의 모델 호출 |
| `ai.taskGen` | 기간 | 만든 시각이 기간 안인 AI 과제 생성 작업과 그 호출 |
| `credits.paid*` | 기간 | 결제 완료 시각이 기간 안인 구매(나중에 환불돼도 포함) |
| `credits.refunded*` | 기간 | 환불 완료 시각이 기간 안인 구매 |

- 실전의 `started/submitted/scored` 는 대상자 × 과제 단위다. 과제가 둘인 회차는 대상자 한 명이 2건이다.
- 10월 31일에 시작해 11월 1일에 제출한 응시는 10월 기간에 잡힌다(시작 시각 기준).

**점수**

- `scored`: 채점 리포트가 나온 응시 수(리포트 버전 2 이상, 총점 있음).
- `averageScore`: 총점을 100점 만점으로 바꿔 평균한 값, 소수 첫째 자리. 채점된 응시가 없으면 `null`.
- `bands`: 점수 구간별 응시 수. `0-39`, `40-59`, `60-79`, `80-100`(하한 포함).
- `selfDiagnosis.tasks`: 과제별 채점 수와 평균, 채점이 많은 순. `taskId` 는 과제 코드(화면 주소의 ID), 지운 과제의 제목은 `(지운 과제)`. 사람 수가 아니라 응시 건수다.

**AI 비용**

- 채팅·채점은 설정 단가(`pair.pricing`, 100만 토큰당 USD)로 계산한 추정치다. 회차 AI 비용 카드(`GET /api/console/sessions/{id}/ai-cost`)와 같은 계산을 쓴다. 캐시 입력 토큰도 일반 입력 단가로 세므로 실제 청구액보다 같거나 크다.
- 단가가 없는 모델은 그 줄의 `usd` 가 `null` 이고 `unpricedModels` 에 이름이 들어가며 합계에서 빠진다.
- 과제 생성은 작업마다 기록된 비용(`task_gen_jobs.cost_usd`)의 합이다.
- `totalUsd` = 자가진단 채팅 + 실전 채팅 + 채점 + 과제 생성.

## 2. 회원 목록

### GET `/api/admin/members`

| 구분 | 내용 |
| --- | --- |
| 권한 | ADMIN |
| 요청 | `role` (기본 `ALL`): `ALL` 전체, `USER` 일반 회원, `COMPANY` 기업 계정, `ADMIN` 관리자<br>`q` (기본 빈 값): 이름 또는 이메일 일부, 대소문자 무시<br>`page` (기본 0, 0부터), `size` (기본 20, 1~100) |
| 응답 | 최근 가입 순 페이지. 탈퇴한 계정은 안 보임 |
| 오류 | 400: `role` 값이 다르거나 `size` 범위 밖 |

```json
{
  "members": [
    { "id": 12, "name": "김자가", "email": "kim@example.com", "role": "USER", "status": "ACTIVE", "companyName": null,
      "joinedAt": "2026-11-20T03:00:00Z", "selfAttempts": 3, "selfSubmitted": 2, "averageScore": 82.4,
      "creditBalance": 170, "lastAttemptAt": "2026-11-27T05:00:00Z" }
  ],
  "page": 0, "size": 20, "totalElements": 1, "totalPages": 1
}
```

| 항목 | 설명 |
| --- | --- |
| `role` | `USER`, `MANAGER`, `PROCTOR`, `ADMIN` |
| `status` | `ACTIVE` 이용 중, `PENDING` 기업 계정 첫 로그인 전 |
| `companyName` | 기업 계정의 회사 이름 |
| `selfAttempts`, `selfSubmitted` | 자가진단 응시(시작) 수와 그중 제출 수. **전체 기간**, 지운 응시 제외 |
| `averageScore` | 채점된 자가진단 총점(0~100) 평균. 통계와 같은 기준. 없으면 `null` |
| `creditBalance` | 크레딧 잔액. 일반 회원만, 관리자·기업 계정은 `null` |
| `lastAttemptAt` | 마지막 자가진단 시작 시각. 없으면 `null` |

회원별 값은 한 페이지의 회원 ID 로 한 번에 모아 읽는다(회원마다 따로 조회하지 않는다).
