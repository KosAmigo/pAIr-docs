# 실전 시험·감독 API 명세

프론트·추론 서버가 백엔드를 부르는 엔드포인트, 요청/응답 필드, 오류 코드만 적는다. 동작 규칙(감지 규칙·저장·보관·열람·장애 처리)은 [카메라_감독_설계.md](../설계/카메라_감독_설계.md), 무엇을 왜 만들었는지는 [개요](../기획/담당_기술명세_상혁.md), 당일 절차는 [운영 런북](../설계/실전시험_당일_운영_런북.md)에 있다.

기준 코드: pAIr-back `backend/src/main/java/com/pair/domain/exam/`, 호출 코드는 pAIr-front `frontend/src/proctor/api/proctorApi.ts`(응시자)·`frontend/src/consoleApi.ts`(콘솔).

## 한눈에

| 영역 | 엔드포인트 | 용도 | 절 |
|---|---|---|---|
| 응시자 | 14개 | 입장·동의·시작·제출, 감독 이벤트, 연결 신호, 환경 점검, 안내 | 1 |
| 서버 추론 웹소켓 | 1개 (`/ws/vision`) | 웹캠·휴대폰 사진 전송, 입장 점검 판정 | 2 |
| 기업 콘솔 | 50개 | 회차·대상자, 이벤트 확인, 사진 열람, 점검, 보관, 결과, 과제 | 3 |
| 추론 서버 관리 | 5개 | 추론 서버(RunPod) 켜기·끄기, 켜기 요청 | 4 |
| 내부 | 2개 | 추론 서버 → 백엔드 이벤트 콜백·주소 등록 | 5 |

## 공통 규칙

| 항목 | 규칙 |
|---|---|
| 시각 | ISO-8601 UTC 문자열. 판단은 서버 시각으로만 한다 |
| 오류 형식 | HTTP 상태 + `{"message":"한국어 문장"}`. 코드가 있는 오류는 `code` 가 함께 온다 |
| 상태 코드 | 400 입력·상태 오류, 401 로그인 없음, 403 권한 없음, 404 없는 토큰·회차(다른 회사 회차 포함), 409 충돌, 413 너무 큼, 503 추론 서버 미준비 |
| 응시자 인증 | 로그인 없음. 메일 링크의 **초대 토큰**(`invite`, 43자 `[A-Za-z0-9_-]`)이 본인 확인. DB 에는 SHA-256 해시만 저장한다. 다시 보내면 새 토큰이 나오고 이전 링크는 막힌다 |
| 입장 링크 | `{프론트 주소}/entry?invite={초대 토큰}` |
| 콘솔 인증 | 로그인한 사용자. 기본은 Bearer 토큰, 개발용 `pair.auth.mode=header` 는 `X-Pair-User-Id`·`X-Pair-Role`·`X-Pair-Company-Id` |

**콘솔 권한:** 로그인 없음·형식 틀림 401, 역할 불가 403, 다른 회사 회차 404(있는지도 알리지 않음). 기업 회원이 보낸 `companyId` 는 무시하고 로그인한 회사로 저장한다.

| 역할 | 할 수 있는 일 |
|---|---|
| MANAGER | 자기 회사 회차 생성·수정·취소, 대상자, 결과. **회차 생성은 매니저만** |
| PROCTOR | 자기 회사 회차 보기, 이벤트·사진·판정, 환경 점검·안내, 보관 연장, 링크 복구 |
| ADMIN | 모든 회사. 매니저 일 + 과제 콘솔·AI 비용·추론 서버 관리. `companyId` 는 목록 필터 |

---

## 1. 응시자 API

권한: 초대 토큰. 경로의 `{invite}` 가 토큰이다.

| 메서드 | 경로 | 용도 |
|---|---|---|
| GET | `/api/time` | 서버 시각 |
| GET | `/api/entry/{invite}` | 입장 정보 |
| POST | `/api/entry/{invite}/consent` | 감독 동의 + 환경 점검 결과 저장 |
| POST | `/api/entry/{invite}/enter` | 대기실 입장 |
| POST | `/api/entry/{invite}/start` | 시험 시작 |
| POST | `/api/entry/{invite}/tasks/{taskId}/submit` | 과제 하나 제출 |
| POST | `/api/entry/{invite}/submit` | 남은 과제 모두 제출 |
| POST | `/api/entry/{invite}/proctor-events` | 브라우저·화면 공유 이벤트 1건 |
| POST | `/api/entry/{invite}/proctor-events/{clientId}/clip` | (쓰이지 않음, 7절) |
| POST | `/api/entry/{invite}/heartbeat` | 시험 화면 연결 신호 |
| POST | `/api/entry/{invite}/env-progress` | 환경 점검 진행 상태 |
| POST | `/api/entry/{invite}/env-check/photos` | 환경 점검 사진 |
| GET | `/api/entry/{invite}/notices` | 안내 메시지 목록 |
| POST | `/api/entry/{invite}/notices/{noticeId}/read` | 안내 읽음 |

### 1-1. `GET /api/time`

응답 `{"serverNow":"2026-12-01T05:58:12.345Z"}`. 프론트는 `서버 시각 - 내 시각` 으로 카운트다운을 보정한다.

### 1-2. `GET /api/entry/{invite}`

응답 예:

```json
{
  "sessionTitle": "2026 하반기 신입 개발자 역량평가", "companyName": "(주)넥스트커머스",
  "name": "김지원", "email": "jiwon.kim@example.com",
  "startsAt": "2026-12-01T06:00:00Z", "endsAt": "2026-12-01T07:00:00Z", "serverNow": "2026-12-01T05:58:12Z",
  "phase": "UPCOMING", "proctoring": true, "consented": false, "startedAt": null, "submittedAt": null,
  "taskIds": ["order-deadlock"], "attempts": {},
  "tasks": [{ "taskId": "order-deadlock", "attemptId": null, "submitted": false }],
  "linkExpired": false, "serverVision": false, "serverVisionReady": false, "consentVersionRequired": "b1"
}
```

| 필드 | 규칙 |
|---|---|
| `phase` | `UPCOMING` · `LIVE` · `ENDED` · `CANCELED`(입장·시작 불가). 서버 시각 기준 |
| `name`·`email`·`companyName` | 취소됐거나 종료 10초(유예) 뒤면 `null`. 회사를 알 수 없어도 `companyName` 은 `null` |
| `attempts` | 과제 코드 → 응시 ID. 시작 전에는 빈 객체 |
| `tasks` | 과제별 진행 상태. `submittedAt` 은 **모든 과제**를 낸 시각 |
| `linkExpired` | 연결 유예(5분)를 넘겨 링크가 만료됐는지(1-8). 진행 중 회차에서만 `true` |
| `serverVision` | 회차가 서버 추론을 요구하는지(백엔드 스위치·서버 상태와 무관) |
| `serverVisionReady` | 요구하는 회차에서 지금 추론 서버가 준비됐는지. 요구하지 않으면 항상 `false` |
| `consentVersionRequired` | 서버 추론 회차 `v3`, 서버 추론 끈 감독 회차 `b1`, 감독 없음 `none` |

`serverVision=true` 이고 `serverVisionReady=false` 면 프론트는 "카메라 감독을 준비하고 있습니다" 를 띄우고 10초마다 이 API 를 다시 읽다가 준비되면 동의로 넘어간다. 시작 전이면 언제든 입장해 대기할 수 있다.

### 1-3. `POST …/consent`

요청 `{"consentVersion":"v3","envCheck":{"passed":true,"items":[...]}}`. 응답은 입장 정보.

- `envCheck` 는 점검 결과 JSON 그대로(최대 20,000자). 다시 저장하면 덮어쓴다. `passed:false` 여도 저장하고 입장시킨다.
- 오류: 종료·취소 회차 400, 서버 추론 회차에서 `v3` 가 아니면 400 `CONSENT_VERSION_MISMATCH`, 추론 서버 미준비 503 `VISION_SERVER_NOT_READY`(이미 시작한 응시자는 제외).
- 서버 추론 회차는 `consent` 를 **먼저** 저장한 뒤 `/ws/vision` 을 연다. 점검을 마치면 같은 API 로 다시 저장한다.

### 1-4. `POST …/enter`, 1-5. `POST …/start`

| | `enter` | `start` |
|---|---|---|
| 동작 | 처음 들어온 시각(`entered_at`)만 기록 | 과제마다 응시(attempt)를 만든다. 두 번 불러도 응시는 한 번(대상자 행 잠금) |
| 조건 | 종료·취소면 400 | **서버 시각 ≥ `startsAt`**. 아니면 400 `아직 시작 시각이 아닙니다.` 감독 회차인데 동의 기록이 없으면 400 |
| 서버 추론 | 미준비 503 `VISION_SERVER_NOT_READY` | 같음 |
| 응답 | 입장 정보 | 입장 정보(`attempts` 가 채워짐). 프론트는 `/exam/{attemptId}?mode=live` 로 이동 |

시작 시각 뒤 처음 입장해도 종료 전이면 입장·동의·시작이 된다. 이미 시작한 응시자의 재입장은 연결 유예(1-8) 안에서만 된다.

### 1-6. 제출

| 경로 | 설명 |
|---|---|
| `POST …/tasks/{taskId}/submit` | 그 과제만 제출하고 채점을 시작한다. 모두 내면 대상자도 제출 완료 |
| `POST …/submit` | 남은 과제를 모두 제출(시험 끝내기) |

오류: 이 회차 과제가 아니면 404, 시작 전·종료 시각 후 400. 두 번 불러도 안전하다. 응답은 입장 정보.

### 1-7. `POST …/proctor-events`

요청:

```json
{ "type": "TAB_HIDDEN", "source": "BROWSER", "startedAt": "2026-12-01T06:12:03.120Z",
  "durationMs": 2100, "confidence": null, "detail": { "from": "editor" }, "clientId": "0b8e4c1e-5f6a-4c52-9d1a-3f5b2e7c8a10" }
```

| 필드 | 규칙 |
|---|---|
| `type`·`source` | 필수. `source` 는 `BROWSER`·`SCREEN`, 저장되는 출처는 `type` 이 정한다 |
| `startedAt` | 시작 시각 앞·서버 현재 시각 뒤로 어긋난 값은 가장자리로 맞춰 저장. `startsAt - 5분` ~ `서버 시각 + 5분` 밖이면 400 |
| `clientId` | 선택, 8~36자 영숫자·`-`. 같은 값으로 다시 보내도 이벤트는 한 번만 만든다 |
| `durationMs` | 0 ~ 3,600,000 |
| `confidence` | 선택, 0~1 |
| `detail` | 선택, 자유 JSON 최대 4,000자 |
| `snapshot` | 붙이면 400 (브라우저·화면 공유 이벤트에는 사진을 붙이지 않는다) |

- 응답 201: `{id, participantId, type, source, startedAt, durationMs, confidence, detail, snapshot(null), snapshotBytes, review, reviewNote, reviewedBy, reviewedAt, snapshotMissing}`.
- 오류 400: 시작하지 않은 응시자, 감독 없는 회차, 종료 30분 뒤, 서버가 직접 남기는 유형, **카메라 이벤트**(서버 추론 회차 `SERVER_VISION_ONLY`, 서버 추론 끈 회차 `BROWSER_ONLY`).
- 프론트 아웃박스가 같은 `clientId` 로 다시 보낸다(네트워크 오류·5xx 만 재시도, 4xx 는 버림).

**이벤트 유형** (코드표 `proctor_event_types`: 경고 문구·심각도 LOW/MEDIUM/HIGH)

| type | source | 누가 만드나 | 뜻 |
|---|---|---|---|
| `TAB_HIDDEN` `WINDOW_BLUR` `MOUSE_LEAVE` `FULLSCREEN_EXIT` `PASTE` | BROWSER | 응시자 화면(이 API) | 탭·창 이탈, 마우스 이탈, 전체 화면 해제, 외부 붙여넣기 |
| `CONNECTION_LOST` `LINK_EXPIRED` `LINK_RESTORED` | BROWSER | 서버 | 연결 90초 넘게 끊김, 유예 만료, 담당자의 링크 복구 |
| `NO_FACE` `MULTI_FACE` `HEAD_TURN` `HEAD_DOWN` `TORSO_SHIFT` `TORSO_TURN` | PC_CAM | 추론 서버 | 얼굴 없음, 여러 얼굴, 고개 돌림, 오래 숙임, 자리 이동, 몸 돌림 |
| `HANDS_OUT` `HAND_OUT_ONE` `TABLET` `NOTE` `SMARTWATCH` | PHONE_CAM | 추론 서버 | 두 손·한 손이 영역 밖, 태블릿·필기물·스마트워치 |
| `SUPERVISION_PAUSED` | SERVER | 백엔드 | AI 감독 중단 구간. `detail.reason`: `VISION_DOWN`·`NO_STATE`·`NO_CAPACITY` |
| `SCREEN_STOPPED` `SCREEN_PARTIAL` `SCREEN_RESTARTED` | SCREEN | 응시자 화면 | 화면 공유 이벤트(꺼져 있어 오지 않는다) |

예전 기록용 유형(`GAZE_AWAY` `HAND_MISSING` `HAND_MOVED` `ARM_MOVE` `PHONE` `EXTRA_SCREEN` `BOOK` `PHONE_DISCONNECTED` `PHONE_MOVED`)이 코드표에 남아 있고, 모르는 유형이 와도 콘솔은 오류 없이 표시해야 한다. 감지 규칙은 설계 문서의 "감지 규칙과 모델"을 본다.

### 1-8. `POST …/heartbeat`

시험 화면이 10초마다 보낸다. 응답 `{"expired":false}`. 시작 전·제출 후·종료·시작하지 않은 응시자의 신호는 무시하고 만료 여부만 돌려준다.

| 상황 | 결과 |
|---|---|
| 신호가 90초 넘게 끊겼다 돌아옴 | `CONNECTION_LOST` 기록(`detail.gapSeconds`) |
| 마지막 신호 5분(유예) 안에 돌아오지 못함 | 링크 만료, `LINK_EXPIRED` 기록. 응답 `expired:true`, 입장 정보 `linkExpired:true`. `enter`·`start` 도 막힘 |
| 서버가 꺼져 있던 시간 | 유예에 넣지 않음(마지막 신호와 서버 켜진 시각 중 늦은 쪽부터 센다) |
| 돌아오지 않는 응시자 | 30초 주기 점검이 만료 처리 |

만료된 링크는 콘솔 `restore-link`(3-1)로 되살린다. 두 이벤트는 자동 탈락이 아니라 담당자가 보는 기록이다.

### 1-9. 환경 점검

| 경로 | 요청 → 응답 |
|---|---|
| `POST …/env-progress` | `{"result":{...}}`(최대 20,000자). 점검 화면이 3초마다 올리고 대상자당 최신 1건을 덮어쓴다 → 204 |
| `POST …/env-check/photos` | `{"stage":"EAR_LEFT"\|"EAR_RIGHT"\|"WRIST","image":"data:image/jpeg;base64,..."}`. 단계마다 한 장, 다시 올리면 덮어쓴다 → 201 `{id, participantId, stage, sizeBytes, capturedAt, deleted}` |

오류 400: 감독 없는 회차·취소 회차, 종료 5분 뒤, `PHONE_SETUP`(서버가 남기므로 올릴 수 없다). 서버 추론 끈 회차는 환경 점검 없이 동의만 저장한다. 점검 항목의 의미는 설계 문서의 "입장 점검"을 본다.

### 1-10. 안내 메시지

| 경로 | 응답 |
|---|---|
| `GET …/notices` | `[{id, message, sentAt, readAt}]`. 시험이 끝난 뒤에도 읽을 수 있다 |
| `POST …/notices/{noticeId}/read` | 204. 이미 읽었으면 처음 읽은 시각을 유지. 다른 응시자의 안내면 404 |

---

## 2. 서버 추론 웹소켓 `/ws/vision`

서버 추론 회차에서만 열린다(켜지는 조건·연결 순서·사진 규칙은 설계 문서의 "응시자 PC·휴대폰 → 백엔드"). 영상은 쓰지 않고 JPEG 사진만 보낸다.

| 방향 | 메시지 |
|---|---|
| 클라이언트 → 서버 | `hello {role:"webcam", invite}` 또는 `hello {role:"phone", pairCode}`(연결 후 10초 안, 소켓당 1번), `ping`(5초마다), 사진(binary: `uint32 BE seq` + JPEG, 최대 100KB) |
| 서버 → 클라이언트 | `paired {pairCode, phoneUrl}`, `ready {mode, vision, rate, serverTimeMs}`, `peer {phone}`, `mode`, `status {vision, phone}`, `pong`, `error {type:"error", code, message}`, `check {items, hints, holdMs, passed}` |

- `check.items` 는 `keyboard` `mouse` `leftHand` `rightHand` `desk` `noSmartwatch` 불리언이다. `hints` 코드는 `KEYBOARD_MISSING` `MOUSE_MISSING` `LEFT_HAND_MISSING` `RIGHT_HAND_MISSING` `DESK_PARTIAL` `SMARTWATCH_DETECTED` `KEYBOARD_LEFT` `KEYBOARD_RIGHT` `KEYBOARD_TOP` `KEYBOARD_BOTTOM`. 모르는 코드는 무시한다.
- 휴대폰 페이지: `{프론트 주소}/proctor/phone?p={pairCode}`. 짝 코드는 초대 토큰과 다른 값이다.
- 프레임 오류: `FRAME_TOO_LARGE`·`BAD_FRAME`(소켓 유지).
- 닫기 코드: 4400 `BAD_REQUEST`, 4401 `UNAUTHORIZED`, 4403 `VISION_DISABLED`/`CONSENT_REQUIRED`, 4409 `REPLACED`, 4429 `RATE_LIMITED`, 4500 `INTERNAL`. 프론트 재연결 규칙은 설계 문서 "닫기 코드"를 본다.

---

## 3. 기업 콘솔 API

권한 열: 콘솔 = 매니저·감독관·관리자, 매니저+ = 매니저·관리자.

### 3-1. 회차·대상자

| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `/api/console/sessions` | 콘솔 | 내 회사 회차 목록(인원 집계·`unreviewedEvents`). 관리자는 `?companyId=` 로 좁힌다 |
| POST | `/api/console/sessions` | 매니저 | 생성 `{title, startsAt, endsAt, proctoring, taskIds[], serverVision?, scoringMode?, focus?, candidateSummaryVisible?}` |
| GET | `/api/console/sessions/{id}` | 콘솔 | 상세: 요약 + 서버 시각 + `closedAt` + 대상자 목록(`linkExpired` 포함) |
| PUT | `/api/console/sessions/{id}` | 매니저+ | 수정(시작 전만, `serverVision` 포함). 시각이 바뀌면 초대 메일을 새 시각으로 다시 보낸다 |
| POST | `/api/console/sessions/{id}/cancel` | 매니저+ | 취소(시작 전만). `canceled_at` 을 남기고 취소 안내 메일 |
| GET | `/api/console/sessions/{id}/vision-server-request` | 콘솔 | 추론 서버 준비 대기 상태 `{state: NONE\|WAITING\|READY}` |
| POST | `/api/console/sessions/{id}/participants` | 매니저+ | 대상자 추가 `{participants:[{name,email}]}` → `{added, rejected:[{line,name,email,reason}]}` |
| POST | `/api/console/sessions/{id}/participants/csv?dryRun=` | 매니저+ | `.csv`·`.xlsx`(2MB, 최대 1,000명, 첫 행 `이름,이메일`). `dryRun=true` 면 저장 없이 미리 보기. 틀린 행 때문에 전체를 거절하지 않는다 |
| GET | `/api/console/sessions/participants-template.csv` · `.xlsx` | 공개 | 대상자 양식 |
| DELETE | `…/participants/{pid}` | 매니저+ | 명단에서 빼기(시작 전 회차, 입장 전 대상자만). 204 |
| POST | `…/participants/{pid}/invite` | 매니저+ | 초대 메일 다시 보내기(새 토큰, 이전 링크 무효). 202 |
| POST | `…/participants/{pid}/restore-link` | 콘솔 | 만료된 링크 복구. 진행 중 회차의 미제출 응시자만. 종료 시각은 그대로. `LINK_RESTORED` 기록, 횟수 제한 없음 → 대상자 |
| POST | `/api/console/sessions/{id}/restore-links` | 콘솔 | 만료·미제출 응시자를 한꺼번에 복구 → `{restored}` |
| POST | `/api/console/sessions/{id}/rescue` | 매니저+ | 종료된 회차에서 채점으로 못 간 응시를 다시 채점으로 넘김 → `{pending, failed}`. 여러 번 불러도 안전, 채점에 AI 비용이 든다 |

회차에는 OPEN + LIVE 과제만 걸 수 있다(400). `taskIds` 최대 10개, 제목 최대 100자. `scoringMode` 는 `BATCH`(기본)/`IMMEDIATE`, `focus` 는 `BALANCE`/`VERIFY`/`DECOMPOSE`/`JUDGE`/`DELIVER`. `candidateSummaryVisible` 기본 `false`.

### 3-2. 감독 이벤트·증거 사진

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `…/sessions/{id}/events` | 회차 전체 이벤트(시간순, `participantId` 포함) |
| GET | `…/participants/{pid}/events` | 대상자 한 명의 이벤트(판정 포함) |
| PUT | `…/events/{eid}/review` | 판정 `{review:"OK"\|"SUSPECT"\|null, note(최대 1000자)}`. `null` 이면 지움. **카메라 이벤트만 판정**하고 브라우저·화면 공유·서버 이벤트는 400 |
| GET | `…/events/{eid}/snapshot` | 대표 사진(image/jpeg, no-store). 없으면 404, 삭제됐으면 400 |
| GET | `…/events/{eid}/clip` | 증거 구간(아래) |
| GET | `…/events/{eid}/clip/{frameId}/image` | 증거 사진(image/jpeg, no-store). 삭제됐으면 400 |
| GET | `…/sessions/{id}/clips` | `{"이벤트번호": 장수}`. 타임라인에서 증거 구간이 있는 이벤트를 표시 |

이 표의 경로는 모두 `/api/console/sessions/{id}/` 아래다. 조회·판정·사진 API 는 회차 종료 여부를 검사하지 않고 회사 권한만 본다.

**증거 구간 응답:** `{eventId, status, availableAt, frames:[{id, source, offsetMs, sizeBytes, deleted}], startedAtMs, boxes, faces, shoulders}`

| 필드 | 설명 |
|---|---|
| `status` | `READY` · `PENDING`(`availableAt` 뒤 다시 열기, `frames` 는 빈 배열) · `EXPIRED` · `NONE` |
| `frames` | 시간순. `offsetMs` -8000~4000, `source` 는 `PC_CAM`·`PHONE_CAM` |
| `boxes` | 물체 박스 `{recvMs,x0,y0,x1,y1,score}`, 좌표 0~1 비율, 최대 16 |
| `faces` | 얼굴 박스·`yaw`·`pitch`·`leftEar`·`rightEar`, 최대 48 |
| `shoulders` | `{recvMs,cx,cy,width}`, 최대 16 |

`recvMs` 는 `startedAtMs + frames[].offsetMs` 와 같은 시계다. `READY` 가 아니면 `boxes`·`faces`·`shoulders` 는 빈 배열이다. 구간을 만드는 규칙과 상태 뜻은 설계 문서의 "사진 상시 저장과 이벤트 구간"을 본다.

이벤트 응답의 `snapshotMissing`: 사진이 없는 카메라 이벤트의 사유 `LIMIT_EXCEEDED`·`UPLOAD_FAILED`. 그 밖에는 `null`.

### 3-3. 감독 중단 구간 사진 (서버 추론 회차만, 아니면 404)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `…/participants/{pid}/stream?eventId=&channel=webcam\|phone&from=<ISO>&limit=` | `eventId` 는 그 대상자의 `SUPERVISION_PAUSED` 이벤트(필수). 응답 `{eventId, channel, from, to, frames:[{t, n}], next}`. `limit` 기본 120·최대 300, `next` 가 있으면 다음 요청의 `from` |
| GET | `…/participants/{pid}/stream/frame?eventId=&channel=&t=<ISO>` | 사진 한 장(image/jpeg, no-store) |

오류: 이벤트 구간 밖 403 `OUT_OF_ALLOWED_RANGE`, 보관 기간 지남 410 `EXPIRED`. 열람 범위와 열람 기록은 설계 문서의 "열람 범위"를 본다.

### 3-4. 환경 점검·안내 메시지 (감독관도 가능)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `…/participants/{pid}/env-check` | `{source: LIVE\|SAVED, updatedAt, result}`. 진행 상태와 저장 결과 중 더 최근 것, 둘 다 없으면 204 |
| GET | `…/participants/{pid}/env-check/photos` | `[{id, participantId, stage, sizeBytes, capturedAt, deleted}]`. `stage`: `EAR_LEFT` `EAR_RIGHT` `WRIST` `PHONE_SETUP` |
| GET | `…/env-check/photos/{photoId}/image` | 점검 사진(image/jpeg, no-store). 삭제됐으면 400 |
| GET | `…/env-check-failures` | 점검 미통과 입장자 `[{participantId, name, email, enteredAt, checkedAt, failed:[{id,label,detail,channel}], noticeSent}]`. `channel` 은 `WEBCAM`·`PHONE`. 점검 JSON 을 읽을 수 없으면 제외(빈 목록) |
| POST | `…/participants/{pid}/notices` | 안내 `{message}`(최대 500자, 일방향) → 201 `{id, message, sentAt, readAt}`. 취소·종료 회차는 400 |
| GET | `…/participants/{pid}/notices` | 보낸 안내와 읽음 여부 |

### 3-5. 보관

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `…/sessions/{id}/retention` | `{expiresAt, extensionsUsed, maxExtensions, extensionDays, canExtend, history:[{seq, extendedBy, extendedAt, days, expiresBefore, expiresAfter}], baseDays, extendableFromDaysBefore}` |
| POST | `…/sessions/{id}/retention/extend` | 보관 연장 → 위와 같은 객체. 종료된 회차만 가능하며 조건 위반은 400 + 한국어 `message` |

프론트는 기간 상수를 쓰지 않고 응답 값을 쓴다. 기간 규칙은 설계 문서의 "보관 정책"을 본다.

### 3-6. 결과·감사

| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `…/sessions/{id}/results` | 매니저+ | 순위(`rows`)·점수 분포·항목별 평균·상하위 25% 평균·이벤트 유형별 합계(`eventTotals`)·지표(`metrics`: `autoSubmitLagMs`, `snapshotBytes`, `videoBytesEstimate`, `savedRatio`) |
| GET | `…/sessions/{id}/results.csv` | 매니저+ | CSV(UTF-8 BOM, 수식 주입 방지) |
| GET | `…/sessions/{id}/results.xlsx` | 매니저+ | 요약·분포·응시자별 결과표 |
| GET | `…/sessions/{id}/ai-cost` | 관리자 | 회차 AI 비용(기업에는 원가를 보여 주지 않는다) |
| GET | `…/sessions/{id}/audit-logs?page=&size=` | 매니저+ | 회차 변경 기록(기본 20개) |
| GET | `/api/console/audit-logs?companyId=&page=&size=` | 매니저+ | 회사 변경 기록(최신순). 관리자는 `companyId` 필수 |

감사 `action`: `SESSION_CREATED` `SESSION_UPDATED` `SESSION_CANCELED` `PARTICIPANTS_ADDED` `PARTICIPANT_REMOVED` `INVITE_RESENT` `LINK_RESTORED` `LINKS_RESTORED_ALL` `RETENTION_EXTENDED` `RESCUE_REQUESTED`.

### 3-7. 관리자 과제 콘솔 (`com.pair.domain.task`)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/console/tasks` | 관리자: 모든 과제. 매니저: 공개(OPEN)한 실전(LIVE) 과제만(회차 만들 때 고르는 목록) |
| GET·POST·PATCH·DELETE | `/api/console/tasks/{taskId}` 아래 `variants` `publish` `hide` `usage` `files` `questions` `materials…` | 과제 정의·언어판 조회, 공개·숨기기, 용도 변경, 검수용 파일·문항·PDF 자료, 삭제(공개 중·응시 기록·회차가 있으면 409). 관리자 전용 |

---|---|---|
| GET | `/api/console/tasks` | 관리자: 모든 과제. 매니저: 공개(OPEN)한 실전(LIVE) 과제만(회차 만들 때 고르는 목록) |
| GET | `/api/console/tasks/{taskId}` · `/variants` | 과제 정의 + 상태 · 언어판 목록 (관리자) |
| POST | `/api/console/tasks/{taskId}/publish` · `/hide` | 공개 · 숨기기 (관리자) |
| DELETE | `/api/console/tasks/{taskId}` | 기준 과제 삭제. 공개 중·응시 기록·회차·복사본이 있으면 409 (관리자) |
| PATCH | `/api/console/tasks/{taskId}/usage` | 용도(SELF/LIVE) 변경. 공개한 과제·실전 복사본은 409 (관리자) |
| GET | `/api/console/tasks/{taskId}/files` · `/questions` | 검수용 파일·문항 (관리자) |
| GET | `/api/console/tasks/{taskId}/materials` · `/materials/file?path=` · `/materials/pages?path=&pages=` | 검수용 PDF 자료 (관리자) |

---

## 4. 추론 서버 관리 (관리자 전용)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/admin/vision-server` | 상태 `OFF`/`STARTING`/`READY`/`STOPPING`/`ERROR`, 켜진 시간, 시간당·누적 요금, GPU 이름, 시험 중 인원, 유휴 시작, 자동 끄기 예정 시각 |
| POST | `/api/admin/vision-server/start` | 켜기 → 202 |
| POST | `/api/admin/vision-server/stop?force=` | 끄기 → 202. 응시자가 있으면 409 `ACTIVE_PARTICIPANTS` + `activeParticipants` |
| GET | `/api/admin/vision-server/requests` | 켜기 요청 목록 `{sessionId, companyName, sessionTitle, startsAt, requestedAt, handled, notifiedAt}` |
| POST | `/api/admin/vision-server/requests/{sessionId}/notify` | 회차 생성자에게 "추론 서버 준비됨" 메일을 다시 보낸다. 404 `REQUEST_NOT_FOUND`, 409 `VISION_SERVER_NOT_READY`·`NO_RECIPIENT`, 502 `MAIL_FAILED` |

켜기·끄기 구조와 자동 끄기는 설계 문서의 "추론 서버 켜기·끄기", 당일 절차는 운영 런북을 본다.

---

## 5. 내부 API (추론 서버 → 백엔드, 응시자·콘솔 인증 없음)

HMAC 서명만 인정한다. 헤더 `X-Vision-Key-Id`·`X-Vision-Timestamp`(epoch 초, ±60초)·`X-Vision-Signature`(= hex HMAC-SHA256(비밀, `timestamp + "." + 본문`)). 본문 최대 16KB. nginx 는 이 두 경로만 백엔드로 넘긴다.

### 5-1. `POST /internal/vision/events`

본문: `clientId`(결정적, 33자)·`sessionKey`·`type`·`source`·`startedAtMs`·`durationMs`(0~3,600,000)·`confidence`(선택)·`detail`(선택)·`final`·`rulesVersion`(40자 이하). 사진은 붙이지 않는다. 출처 불일치·목록 밖 유형은 400.

| 응답 | 뜻 · 재시도 |
|---|---|
| 201 `{id, duplicate:false}` / 200 `{id, duplicate:true, updated}` | 저장 / 같은 `clientId` 중복(새 `durationMs` 가 더 크면 갱신) |
| 400 `INVALID_EVENT` · 404 `UNKNOWN_SESSION_KEY` · 409 `SESSION_NOT_ACTIVE` · 413 `TOO_LARGE` · 422 `LIMIT_REACHED` | 재시도 안 함 |
| 401 `MISSING_SIGNATURE` · 403 `BAD_SIGNATURE`/`STALE_TIMESTAMP`/`UNKNOWN_KEY_ID` | 서명·시각 문제 |
| 404 `VISION_DISABLED` | 백엔드 스위치 꺼짐 |
| 429·5xx·연결 오류 | 재시도(최대 10분), 같은 `clientId` |

### 5-2. `POST /internal/vision/register`

요청 `{"url":"https://<pod id>-<port>.proxy.runpod.net"}` → 200 `{url, changed}`. 등록 주소는 백엔드 메모리에만 있고 180초 동안 다시 오지 않으면 만료돼 설정값으로 돌아간다.

오류: 404 `REGISTRATION_DISABLED`(`PAIR_VISION_INFERENCE_REGISTRATION` 꺼짐), 400 `INVALID_URL`(RunPod 프록시 주소 형태 아님), 400 `INVALID_REGISTRATION`.

---

## 6. 오류 코드

| 코드 | 상태 | 뜻 |
|---|---|---|
| `VISION_SERVER_NOT_READY` | 503 | 서버 추론 회차인데 추론 서버가 준비되지 않음(`consent`·`enter`·`start`) |
| `CONSENT_VERSION_MISMATCH` | 400 | 서버 추론 회차인데 동의 버전이 `v3` 가 아님 |
| `SERVER_VISION_ONLY` | 400 | 서버 추론 회차의 카메라 이벤트·증거 사진은 서버가 만든다 |
| `BROWSER_ONLY` | 400 | 서버 추론을 끈 회차는 브라우저 이벤트만 받는다 |
| `OUT_OF_ALLOWED_RANGE` | 403 | 감독 중단 이벤트 구간 밖의 사진 요청 |
| `EXPIRED` | 410 | 보관 기간이 지난 사진 요청 |
| `ACTIVE_PARTICIPANTS` | 409 | 응시자가 있어 추론 서버를 끌 수 없음 |

---

## 7. 코드는 있고 꺼져 있는 기능

| 기능 | 스위치 | 상태 |
|---|---|---|
| 휴대폰 보조 캠 PC 중계 | 프론트 `VITE_PHONE_CAM_ENABLED` | 기본 꺼짐. `/ws/proctor` 로 PC 에 중계. 서버 추론 회차는 `/ws/vision` 을 쓴다 |
| PC 화면 공유 | 프론트 `SCREEN_SHARE_ENABLED` | 코드에서 `false`. `SCREEN` 이벤트 3종을 1-7 이 받는다 |
| 감독관 실시간 보기 | 프론트 `VITE_LIVE_VIEW_ENABLED`, 백엔드 `PAIR_LIVE_VIEW_ENABLED` | 기본 꺼짐. 꺼져 있으면 `/ws/proctor` 의 `watch` 를 `watch-state: error` 로 거절 |
| PC 증거 구간 업로드 | — | `…/proctor-events/{clientId}/clip` 이 남아 있으나 카메라 이벤트를 응시자 화면이 보내지 않아 쓰이지 않는다(서버 추론 회차는 `SERVER_VISION_ONLY`) |
