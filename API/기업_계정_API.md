# 기업 계정·알림 API

**한 줄 요약**: 기업(회사) 고객이 도입 문의를 내면 관리자가 승인해 계정을 만들고, 매니저가 감독관을 초대하는 과정의 API. 콘솔 상단바의 앱 안 알림 API도 여기 있다.

기업 회원은 스스로 가입하지 않는다. 문의 승인 때 명단(엑셀·CSV)대로 계정이 만들어지고, 그 뒤 매니저가 감독관을 초대한다.

## 한눈에

| 영역 | 엔드포인트 수 | 용도 |
| --- | --- | --- |
| 1. 도입 문의 (공개) | 3 | 명단 양식 내려받기(엑셀·CSV), 문의 제출 |
| 2. 관리자: 문의·회사 | 10 | 문의 목록·명단 교체·승인·거절·숨기기, 회사 조회·삭제, 매니저 교체, 온보딩 재발급 |
| 3. 매니저 콘솔 | 3 | 회사 회원 목록, 감독관 초대, 매니저 위임 |
| 4. 초대 가입·첫 로그인 | 6 | 초대 확인·가입, 이메일 인증, 임시 비밀번호 변경 |
| 5. 콘솔 알림 | 3 | 내 알림 목록, 읽음 처리 |

## 공통 규칙

| 항목 | 규칙 |
| --- | --- |
| 인증 | 표에서 "공개"가 아니면 `Authorization: Bearer <Access Token>` 필요 |
| 권한 | `ADMIN` 은 전체 회사. `MANAGER` 는 자기 회사 회차 관리와 감독(감독관 권한 포함). `PROCTOR` 는 자기 회사 감독만 |
| 회사 범위 | 회사 ID 를 요청으로 받아 범위를 정하지 않는다. 서버가 로그인한 사용자의 회사로 정한다 |
| 오류 | HTTP 상태 코드 + `{"message":"화면에 보여 줄 문장"}`. 401 인증, 403 권한, 400 입력·상태, 404 대상 없음, 409 중복·충돌 |
| 시간 | ISO-8601 UTC |
| 기업 계정 제한 | 기업 계정은 자가진단 시작·롤백·크레딧 구매를 못 한다(403). 예전 기록 조회는 가능 |
| 공개 API 횟수 제한 | 가입·초대 메일 발송·가입·기업 문의는 IP 별로 횟수를 제한한다 |

코드: pAIr-back `domain/company`, `domain/auth`, `domain/notification`.

## 1. 도입 문의 (공개)

| 메서드·경로 | 권한 | 요청 | 응답 | 오류 |
| --- | --- | --- | --- | --- |
| GET `/api/company-inquiries/members-template.xlsx` | 공개 | - | 200 엑셀 양식 | - |
| GET `/api/company-inquiries/members-template.csv` | 공개 | - | 200 `text/csv`(UTF-8), 머리 행 `회원명,회원이메일,역할` | - |
| POST `/api/company-inquiries` | 공개 | `multipart/form-data` (아래) | 201 문의 | 400 입력, 409 명단 문제 |

- 엑셀 양식: 안내 띠, 머리 행(`회원명`·`회원이메일`·`역할`), 예시 행(지우지 않고 올려도 무시), 역할 목록(`MANAGER`/`PROCTOR`)·이메일 형식 검사, "작성 안내" 시트.
- 문의 제출 파트: `companyName`(100자), `businessNo`(20자, 진위 확인 안 함), `contactName`(50자), `contactEmail`, `message`(선택), `privacyVersion`(개인정보 처리방침 버전, 필수, 비면 400), `members`(`.xlsx` 또는 `.csv`).
- 명단: 1~1000명, 매니저(`MANAGER`)는 정확히 1명, 감독관(`PROCTOR`)은 0명 이상. 파일 안 중복 이메일, 허용되지 않은 역할, 이미 가입된 이메일은 거절한다. 기존 회원을 기업 계정으로 바꾸지 않는다.

```json
{ "id": 31, "companyName": "예시 회사", "businessNo": "123-45-67890", "contactName": "홍길동",
  "contactEmail": "manager@example.com", "message": null, "status": "PENDING", "companyId": null,
  "createdAt": "2026-12-01T06:00:00Z", "dismissed": false,
  "members": [{ "name": "홍길동", "email": "manager@example.com", "role": "MANAGER" }] }
```

## 2. 관리자: 문의·회사 (ADMIN)

| 메서드·경로 | 요청 | 응답 | 오류 |
| --- | --- | --- | --- |
| GET `/api/admin/company-inquiries` | - | 200 문의와 각 명단 | 403 |
| POST `/api/admin/company-inquiries/{id}/members` | `multipart` `file`(엑셀·CSV) | 200 갱신된 문의. 대기(`PENDING`) 문의의 명단을 통째로 교체 | 400 처리된 문의·명단 오류, 409 이미 가입된 이메일 |
| POST `/api/admin/company-inquiries/{id}/approve` | - | 200 회사 `{id, name, businessNo, contact, createdAt}` | 400 이미 처리됨, 409 이미 가입된 이메일 |
| POST `/api/admin/company-inquiries/{id}/reject` | - | 204 | 404 |
| POST `/api/admin/company-inquiries/{id}/dismiss` | - | 204. 처리된 문의를 목록에서 숨김(모든 관리자에게) | 400 대기 중 문의 |
| POST `/api/admin/company-inquiries/{id}/restore` | - | 204. 숨긴 문의를 다시 보임 | 404 |
| GET `/api/admin/companies` | - | 200 회사 목록 | - |
| GET `/api/admin/companies/{id}` | - | 200 `{company, members[]}` | 404 |
| DELETE `/api/admin/companies/{id}` | - | 200 `{companyId, withdrawnMembers, canceledSessions, revokedInvites}`. 회사를 소프트 삭제하고 멤버 탈퇴, 예정 회차 취소, 대기 초대 무효 처리 | 409 진행 중 회차가 있음·이미 삭제됨 |
| POST `/api/admin/companies/{id}/manager` | `{"name","email"}` | 200 `{companyId, managerUserId, message}`. 기존 매니저는 해지·탈퇴, 새 계정과 임시 비밀번호 발급 | 409 이미 가입된 이메일, 404 |
| POST `/api/admin/members/{userId}/onboarding/reissue` | - | 200 회원 `{id, name, email, role, status, emailVerified, passwordChangeRequired, onboardingMailStatus}` | 400 기업 계정이 아님 |

**승인 처리**

- 승인은 한 트랜잭션으로 회사 생성, 문의 승인, 명단 계정 저장까지만 하고 바로 응답한다(H2 테스트에서 1,000명 약 1초).
- 계정은 로그인할 수 없는 상태(`onboardingMailStatus=PENDING`)로 저장된다. 임시 비밀번호 생성과 메일 발송은 커밋 뒤 별도 스레드에서 한 명씩 한다.
- 발송 결과는 계정의 `onboardingMailStatus` 에 남는다: `PENDING`(처리 중) → `SENT` / `FAILED`. 화면은 새로고침해야 갱신된다. 한 명이 실패해도 나머지는 계속 보낸다.
- 서버가 중간에 꺼져 `PENDING` 으로 남았거나 `FAILED` 면 관리자가 **온보딩 재발급**을 한다. 재발급하면 이전 세션·인증 코드가 무효가 되고 기존 임시 비밀번호로 로그인할 수 없다. 이메일·비밀번호는 응답에 담지 않는다.

## 3. 매니저 콘솔 (MANAGER)

| 메서드·경로 | 요청 | 응답 | 오류 |
| --- | --- | --- | --- |
| GET `/api/console/company/members` | - | 200 `{companyId, members[]}` 같은 회사 회원 | 403 |
| POST `/api/console/company/proctor-invites` | `{"email"}` | 202 `{"message":"감독관 초대 이메일을 발송했습니다."}` | 403, 409 이미 가입된 이메일·진행 중인 초대 |
| POST `/api/console/company/manager-delegation` | `{"proctorUserId"}` | 204. 기존 매니저는 `PROCTOR`, 선택한 감독관은 `MANAGER` 가 되고 두 계정의 세션은 폐기 | 400 인증·비밀번호 변경을 마친 활성 감독관이 아님, 403 |

- 초대 링크는 7일간 유효하다. 이메일당 미사용 초대는 하나만 허용한다.

## 4. 초대 가입·첫 로그인

### 4-1. 감독관 초대 가입 (공개)

초대 링크의 원문 토큰은 응답 캐시에 저장하지 않는다(`Cache-Control: no-store`).

| 메서드·경로 | 요청 | 응답 | 오류 |
| --- | --- | --- | --- |
| GET `/api/company-invites/{token}` | - | 200 `{email, role, companyName, expiresAt}` | 401 유효하지 않거나 만료·사용된 초대 |
| POST `/api/company-invites/{token}/email-verifications` | - | 202 인증 코드 메일 발송 | 401, 409 이미 가입된 이메일 |
| POST `/api/company-invites/accept` | `{"token","name","password","code"}` | 201 로그인 토큰과 회원 정보(인증 응답) | 400 코드 오류, 401, 409 |

가입 이메일·역할·회사는 초대 기록에서 정한다. 가입 인증 코드는 일반 회원가입과 같이 10분간 유효하다.

### 4-2. 기업 계정 첫 로그인 (로그인 필요)

승인으로 만든 계정은 `POST /api/auth/login` 에 임시 비밀번호로 로그인한다. 인증 응답의 `user.emailVerified`, `user.passwordChangeRequired` 로 온보딩 상태를 안다. 둘 다 끝나기 전에는 아래 3개 API 와 로그인 외의 일반 API 가 401 로 막히므로, 프런트는 인증·비밀번호 변경 화면으로 안내한다.

| 메서드·경로 | 요청 | 응답 | 오류 |
| --- | --- | --- | --- |
| POST `/api/auth/onboarding/email-verifications` | - | 202 `{"message":"인증 코드를 이메일로 보냈습니다."}` | 400 60초 안에 다시 요청 |
| POST `/api/auth/onboarding/email-verification` | `{"code":"123456"}` | 204 | 400 코드 오류(코드당 5회까지) |
| PATCH `/api/auth/password` | `{"currentPassword","newPassword"}` | 204. 새 비밀번호 8~72자 | 400 현재 비밀번호와 같음·길이 오류 |

- 임시 비밀번호에는 만료 시각이 없다. 바꾸기 전에는 로그인할 때마다 변경 필요 상태가 유지된다.
- 온보딩 인증 코드도 만료 시각이 없다. 새 코드를 발급하거나 인증을 마치면 이전 코드는 못 쓴다.
- 인증 시도는 코드당 최대 5회다. 틀린 횟수는 요청이 400 으로 끝나도 남는다. 코드 확인 뒤 가입이 실패하면 코드 소비가 취소되어 같은 코드로 다시 할 수 있다. 메일 발송이 실패하면 방금 저장한 코드를 지우므로 60초를 기다리지 않고 다시 요청할 수 있다(초대 가입·일반 가입 코드도 같다).
- `GET /api/auth/me` 의 회원 객체: `id`, `email`, `name`, `role`, `companyId`, `emailVerified`, `passwordChangeRequired`.

## 5. 콘솔 알림

콘솔 상단바 종 모양 알림(앱 안 알림)이 쓴다. 로그인한 사용자가 **본인 알림만** 보고 읽는다. 관리자·매니저·감독관이 같은 경로를 쓴다. 프런트(`NotificationBell`)는 30초마다 목록을 다시 읽는다.

| 메서드·경로 | 권한 | 요청 | 응답 | 오류 |
| --- | --- | --- | --- | --- |
| GET `/api/notifications` | 로그인 | - | 200 최근 20개(최신순)와 전체 안 읽은 수 | 401 |
| POST `/api/notifications/{id}/read` | 로그인 | - | 204. 이미 읽었어도 204 | 404 없거나 남의 알림 |
| POST `/api/notifications/read-all` | 로그인 | - | 204. 내 안 읽은 알림 모두 읽음 | 401 |

남의 알림도 404 로 답해 존재 여부를 알리지 않는다.

```json
{ "unreadCount": 3,
  "items": [ { "id": 41, "type": "VISION_SERVER_READY", "title": "AI 감독 서버 준비 완료",
               "body": "'백엔드 실전' 회차의 AI 카메라 감독 서버가 준비되었습니다. 응시자는 시작 30분 전부터 입장할 수 있습니다.",
               "link": "/console/sessions/10", "createdAt": "2026-12-03T04:05:00Z", "readAt": null } ] }
```

- `unreadCount` 는 목록 20개에 안 담긴 것까지 센 전체 안 읽은 수다.
- `link` 는 앱 안 경로(없을 수 있음). 프런트는 `/` 로 시작하는 경로만 이동한다.
- `type` 은 지금 `VISION_SERVER_READY`(AI 카메라 감독 서버 준비 완료) 하나다.

**알림이 만들어지는 때**: 추론 서버가 준비(READY)되어 준비 메일을 보내는 두 경로가 앱 알림도 만든다. 메일과 따로 처리해서 알림 생성이 실패해도 메일 발송과 스케줄러는 멈추지 않는다(로그만 남김).

| 경로 | 받는 사람 | 중복 |
| --- | --- | --- |
| 스케줄러 자동 발송 | 회차 회사의 매니저·감독관 전원 + 회차 생성자(중복 제거, 탈퇴자 제외) | 회차당 사용자별 한 번(`dedupe_key = vision-ready:{sessionId}`) |
| 관리자 `POST /api/admin/vision-server/requests/{sessionId}/notify` | 위와 같음 | 키 없이 매번 새 알림(다시 알리기) |

표 `notifications`: `user_id`(받는 사람, 탈퇴로 지워지면 함께 삭제), `type`, `title`(100자), `body`(500자), `link`(200자), `dedupe_key`(있으면 `(user_id, dedupe_key)` 유일), `created_at`, `read_at`(비어 있으면 안 읽음).
