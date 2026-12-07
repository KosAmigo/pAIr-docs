# 실전 시험·감독 API 명세 (프론트 ↔ 백엔드)

> 작성: 팀원 4 (실전 시험 흐름) · 현재 코드 기준 (pAIr-back `main`, pAIr-front `main`)
> 감독은 회차 설정으로 갈린다. 감독 없음(`proctoring=false`)은 감독 이벤트를 받지 않는다. 감독 있음 + 서버 추론 끔은 카메라 없이 브라우저 이벤트만 기록한다. 감독 있음 + 서버 추론 켬(`serverVision=true`)은 웹캠·휴대폰 사진을 추론 서버가 분석한다(§2). 휴대폰 보조 캠 PC 중계·PC 화면 공유·감독관 실시간 보기는 코드는 있고 꺼져 있다(§9).
> 프론트 호출 코드는 pAIr-front `frontend/src/proctor/api/proctorApi.ts`(응시자), `frontend/src/consoleApi.ts`(콘솔)에 모여 있다. 구현은 pAIr-back `backend/src/main/java/com/pair/domain/exam/`.
> 역할 범위·화면·흐름은 [담당_기술명세_상혁.md](../기획/담당_기술명세_상혁.md), 서버 추론 설계(모델·규칙·저장 정책)는 [카메라_감독_설계.md](../설계/카메라_감독_설계.md), 당일 운영은 [실전시험_당일_운영_런북.md](../설계/실전시험_당일_운영_런북.md).

## 0. 공통

| 항목 | 규칙 |
|---|---|
| 시각 | 모두 ISO-8601 UTC 문자열. **판단은 서버 시각으로만** 한다 |
| 오류 | HTTP 상태 + `{"message": "사용자에게 그대로 보여 줄 한국어 문장"}`. 코드가 있는 오류는 `code` 가 함께 온다 |
| 상태 코드 | 400 입력·상태 오류, 401 로그인 없음, 403 권한 없음, 404 없는 토큰·회차(다른 회사 회차 포함), 409 충돌, 413 너무 큼, 503 추론 서버 미준비 |
| 응시자 인증 | 로그인 없음. 메일 링크의 **초대 토큰(invite)** 이 본인 확인. 43자 `[A-Za-z0-9_-]`, `SecureRandom` 32바이트. **DB 에는 SHA-256 해시만** 저장하고 원문은 초대 메일에만 담는다. 다시 보내면 새 토큰이 나오고 이전 링크는 막힌다 |
| 입장 링크 | `{프론트 주소}/entry?invite={초대 토큰}` |
| 콘솔 인증 | 로그인한 사용자(`CurrentUser`). 개발용 `pair.auth.mode=header` 는 `X-Pair-User-Id`·`X-Pair-Role`·`X-Pair-Company-Id` 헤더, 기본은 Bearer 토큰 |

**콘솔 권한.** 로그인 정보 없음·형식 틀림 401, 역할이 안 됨 403, 다른 회사 회차 404(있는지도 알리지 않음).

| 역할 | 할 수 있는 일 |
|---|---|
| MANAGER (매니저) | 자기 회사 회차 생성·수정·취소, 대상자, 결과, 감독 화면. **회차 생성은 매니저만** |
| PROCTOR (감독관) | 자기 회사 회차 보기, 이벤트·사진·판정, 환경 점검·안내 메시지, 보관 연장, 링크 복구 |
| ADMIN (관리자) | 모든 회사. 수정·취소·결과 등 매니저 일 + 과제 콘솔·AI 비용·추론 서버 관리. `companyId` 는 목록 조회 필터로 쓴다 |

기업 회원이 보낸 `companyId` 는 무시하고 로그인한 회사로 저장한다.

**개인정보 원칙 (동의서 문구와 맞춰야 함)**
- 감독 회차의 동의 문구는 세 가지다: 서버 추론 회차 `v3`(웹캠·휴대폰 사진이 해외 서버에서 분석되고 초당 1장 상시 저장된다는 내용), 서버 추론 끈 감독 회차 `b1`(브라우저 이벤트만), 감독 없음은 문구 없음. 동의 버전은 그대로 저장한다.
- 얼굴을 식별하지 않는다(얼굴이 있는지·어디를 보는지만 본다). 연속 영상은 저장하지 않고 초당 1장 사진만 둔다.
- 감독 이벤트는 자동 탈락이 아니라 담당자가 확인(OK/SUSPECT)하는 기록이다.
- 사진 보관 기간은 §7.

---

## 1. 응시자 API (프론트 `Entry.tsx`, `RealExam.tsx` 가 부른다)

### 1-1. `GET /api/time` 서버 시각
```json
{ "serverNow": "2026-12-01T05:58:12.345Z" }
```
프론트는 `서버 시각 - 내 시각` 을 보정값으로 써서 카운트다운을 그린다.

### 1-2. `GET /api/entry/{invite}` 입장 정보
```json
{
  "sessionTitle": "2026 하반기 신입 개발자 역량평가",
  "companyName": "(주)넥스트커머스",
  "name": "김지원",
  "email": "jiwon.kim@example.com",
  "startsAt": "2026-12-01T06:00:00Z",
  "endsAt": "2026-12-01T07:00:00Z",
  "serverNow": "2026-12-01T05:58:12Z",
  "phase": "UPCOMING",
  "proctoring": true,
  "consented": false,
  "startedAt": null,
  "submittedAt": null,
  "taskIds": ["order-deadlock"],
  "attempts": {},
  "tasks": [{ "taskId": "order-deadlock", "attemptId": null, "submitted": false }],
  "linkExpired": false,
  "serverVision": false,
  "serverVisionReady": false,
  "consentVersionRequired": "b1"
}
```
| 필드 | 규칙 |
|---|---|
| `phase` | `UPCOMING`(시작 전) · `LIVE`(진행 중) · `ENDED`(종료) · `CANCELED`(취소, 입장·시작 불가). 서버 시각 기준 |
| `name`·`email`·`companyName` | 취소됐거나 종료 + 10초(유예)가 지나면 `null`. 끝난 시험의 링크로 개인정보를 보여 주지 않는다. `companyName` 은 회사를 알 수 없어도 `null` |
| `attempts` | 과제 코드 → 응시 ID. 시작 전에는 빈 객체 |
| `tasks` | 과제별 진행 상태(회차 과제 순서). `submittedAt` 은 **모든 과제**를 낸 시각 |
| `linkExpired` | 시험을 시작한 뒤 연결 유예(5분)를 넘겨 입장 링크가 만료됐는지(§1-8). 진행 중인 회차에서만 `true` |
| `serverVision` | 이 회차가 서버 추론 감독을 요구하는지(`proctoring` 과 회차 플래그). 백엔드 스위치·추론 서버 상태와 무관 |
| `serverVisionReady` | 서버 추론을 요구하는 회차에서 지금 추론 서버가 준비됐는지(백엔드 `pair.vision.enabled` 켜짐 + 상태 확인 `readyz` 정상). 요구하지 않는 회차는 항상 `false` |
| `consentVersionRequired` | 서버 추론 회차 `v3`, 서버 추론 끈 감독 회차 `b1`, 감독 없는 회차 `none` |

`serverVision=true` 이고 `serverVisionReady=false` 면 프론트는 입장 단계 대신 "카메라 감독을 준비하고 있습니다" 안내를 띄우고 10초마다 이 API 를 다시 읽다가 `true` 가 되면 동의·환경 점검으로 넘어간다. 대기실 입장 마감은 없다. 시작 전이면 언제든 입장해 대기한다.

### 1-3. `POST /api/entry/{invite}/consent` 감독 동의 + 환경 점검 결과
```json
{ "consentVersion": "v3", "envCheck": { "passed": true, "items": [ ... ] } }
```
- `envCheck` 는 프론트 점검 결과 JSON 그대로(최대 20,000자). 다시 점검하면 덮어쓴다. 응답: 1-2 와 같은 입장 정보.
- **점검 결과가 실패(`passed: false`)여도 그대로 저장하고 입장시킨다.** 실패 결과는 콘솔 '점검 미통과'에 보인다(§3-4).
- 종료·취소된 회차면 400.
- 서버 추론 회차는 `consentVersion` 이 `v3` 가 아니면 400 `CONSENT_VERSION_MISMATCH`. 서버 추론 회차에서 휴대폰 점검을 통과하지 못한 채 저장하면 서버가 점검 중 마지막 휴대폰 사진을 점검 사진 `PHONE_SETUP` 으로 남긴다(§1-9).
- 서버 추론 회차인데 추론 서버가 준비되지 않았으면 **503** `{"code":"VISION_SERVER_NOT_READY","message":"AI 카메라 감독 서버가 아직 준비되지 않았습니다. 준비되면 입장할 수 있습니다."}`. 이미 시험을 시작한 응시자는 막지 않는다.
- 서버 추론 회차는 동의 단계에서 `consent`(`v3`)를 **먼저** 저장하고 그 뒤에 `/ws/vision` 을 연다. 점검을 마치면 같은 API 로 점검 결과를 다시 저장해 덮어쓴다.

### 1-4. `POST /api/entry/{invite}/enter` 대기실 입장
처음 들어온 시각만 기록한다(`entered_at`). 응답: 입장 정보. 종료·취소면 400. 서버 추론 회차인데 추론 서버가 준비되지 않았으면 503 `VISION_SERVER_NOT_READY`. 이미 시작한 응시자의 재입장은 연결 유예(§1-8) 안에서만 되고 넘으면 링크가 만료된다.

### 1-5. `POST /api/entry/{invite}/start` 시험 시작
- **서버 시각 ≥ startsAt** 이어야 한다. 아니면 400 `아직 시작 시각이 아닙니다.` (프론트는 1초 뒤 다시 시도)
- 감독 회차인데 동의 기록이 없으면 400. 서버 추론 회차인데 추론 서버가 준비되지 않았으면 503(이미 시작한 응시자의 재입장은 막지 않는다).
- 시작 시각이 지난 뒤 처음 입장해도 종료 전이면 입장·동의·시작이 된다. 종료 시각은 모두 같다. 종료되면 `enter`·`start` 모두 400.
- 과제마다 응시(attempt)를 만든다. **두 번 불러도 응시는 한 번만**(대상자 행 잠금 `SELECT ... FOR UPDATE`).
- 응답: 입장 정보(`attempts` 가 채워짐). 프론트는 첫 응시로 `/exam/{attemptId}?mode=live` 로 이동한다.

### 1-6. 제출
| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/api/entry/{invite}/tasks/{taskId}/submit` | 그 과제의 응시만 제출. 제출한 과제부터 채점을 시작한다(팀원 1 채점 큐). 모든 과제를 내면 대상자도 제출 완료(`submittedAt`) |
| POST | `/api/entry/{invite}/submit` | 남은 과제를 모두 제출(시험 끝내기) |

이 회차 과제가 아니면 404, 시작 전이면 400, 종료 시각이 지났으면 400(스케줄러가 남은 과제를 대신 제출한다). 두 번 불러도 안전하다. 응답: 입장 정보.

### 1-7. `POST /api/entry/{invite}/proctor-events` 브라우저·화면 공유 이벤트 1건
```json
{
  "type": "TAB_HIDDEN",
  "source": "BROWSER",
  "startedAt": "2026-12-01T06:12:03.120Z",
  "durationMs": 2100,
  "confidence": null,
  "detail": { "from": "editor" },
  "clientId": "0b8e4c1e-5f6a-4c52-9d1a-3f5b2e7c8a10"
}
```
| 필드 | 규칙 |
|---|---|
| `type` | 아래 표. `source` 는 `type` 이 정한다 |
| `source` | 필수. `BROWSER` · `SCREEN`. 저장·응답의 출처는 `type` 이 정한 값이다 |
| `startedAt` | 이상 상태가 시작된 시각. 시작 시각 앞·서버 현재 시각 뒤로 어긋난 값은 가장자리로 맞춰 저장하고, `startsAt - 5분` ~ `서버 시각 + 5분` 밖이면 400 |
| `clientId` | 선택. 브라우저가 이벤트마다 만든 고유값(8~36자 영숫자·`-`). 같은 값으로 다시 보내면 이벤트를 또 만들지 않는다 |
| `durationMs` | 0 ~ 3,600,000 |
| `confidence` | 선택, 0~1 |
| `detail` | 선택, 자유 JSON(최대 4,000자) |
| `snapshot` | **붙이지 않는다.** 브라우저·화면 공유 이벤트에 사진을 붙이면 400 "브라우저 이벤트와 화면 공유 이벤트에는 사진을 붙이지 않습니다." |

- 거절(400): 시작하지 않은 응시자, 감독 없는 회차, 종료 30분이 지난 뒤(연결이 끊겼던 브라우저가 몰아서 보내는 이벤트를 위해 종료 뒤 30분까지 받는다), **카메라 이벤트**(`PC_CAM`·`PHONE_CAM`: 서버 추론 회차는 `SERVER_VISION_ONLY`, 서버 추론을 끈 회차는 `BROWSER_ONLY`), 서버가 직접 남기는 유형.
- 응답 201: `{ id, participantId, type, source, startedAt, durationMs, confidence, detail, snapshot, snapshotBytes, review, reviewNote, reviewedBy, reviewedAt, snapshotMissing }`. 사진이 없으므로 `snapshot` 은 `null`.
- 프론트 아웃박스가 같은 `clientId` 로 다시 보낸다(네트워크 오류·5xx 만 재시도, 4xx 는 버림).

**이벤트 유형** (DB 코드표 `proctor_event_types`: 경고 문구·심각도 LOW/MEDIUM/HIGH)

| type | source | 누가 만드나 | 뜻 |
|---|---|---|---|
| `TAB_HIDDEN` `WINDOW_BLUR` `MOUSE_LEAVE` `FULLSCREEN_EXIT` `PASTE` | BROWSER | 응시자 화면(이 API) | 탭·창 이탈, 마우스 이탈, 전체 화면 해제, 외부 붙여넣기 |
| `CONNECTION_LOST` `LINK_EXPIRED` `LINK_RESTORED` | BROWSER | 서버 | 연결이 90초 넘게 끊겼다 돌아옴, 유예(5분) 안에 돌아오지 않아 링크 만료, 담당자의 링크 복구(§1-8, §3-1) |
| `NO_FACE` `MULTI_FACE` `HEAD_TURN` `HEAD_DOWN` `TORSO_SHIFT` `TORSO_TURN` | PC_CAM | 추론 서버(서버 추론 회차) | 얼굴 없음, 여러 얼굴, 고개 돌림, 오래 숙임, 자리 이동, 몸 돌림 |
| `HANDS_OUT` `HAND_OUT_ONE` `PHONE_MOVED` `TABLET` `NOTE` `SMARTWATCH` | PHONE_CAM | 추론 서버 | 두 손이 키보드·마우스 영역 밖(7초 이상), 한 손만 영역 밖(10초 이상), 휴대폰 거치대 위치 변경, 태블릿·필기물·스마트워치 감지 |
| `SUPERVISION_PAUSED` | SERVER | 백엔드 | AI 감독이 중단된 구간(추론 서버 장애 등). `durationMs` 로 구간 길이, `detail.reason`: `VISION_DOWN`·`NO_STATE`·`NO_CAPACITY` |
| `SCREEN_STOPPED` `SCREEN_PARTIAL` `SCREEN_RESTARTED` | SCREEN | 응시자 화면(이 API) | 화면 공유 이벤트(§9, 스위치로 꺼져 있어 오지 않는다). 종류와 시각만 저장 |

예전 기록용으로 `GAZE_AWAY`, `HAND_MISSING`, `HAND_MOVED`, `ARM_MOVE`, `PHONE`, `EXTRA_SCREEN`, `BOOK`, `PHONE_DISCONNECTED` 가 코드표에 남아 있다. 서버 추론이 새로 만들지 않고 콘솔은 오류 없이 보여 준다. 모르는 유형이 와도 콘솔이 오류 없이 표시해야 한다.

### 1-8. `POST /api/entry/{invite}/heartbeat` 시험 화면 연결 신호
시험 화면이 **10초마다** 보낸다. 응답: `{ "expired": false }`.
- 시작 전·제출 후·종료된 시험·시작하지 않은 응시자의 신호는 무시하고, 이미 만료됐는지만 돌려준다.
- 신호가 **90초 넘게** 끊겼다 돌아오면 `CONNECTION_LOST`(끊긴 초를 `detail.gapSeconds` 에)를 남긴다.
- 마지막 신호 뒤 **5분(유예)** 안에 돌아오지 못하면 링크를 만료시키고 `LINK_EXPIRED` 를 남긴다. 응답은 `expired: true`, 입장 정보의 `linkExpired` 도 `true`. 재입장(`enter`·`start`)도 같은 규칙으로 막는다.
- 서버가 꺼져 있던 시간은 유예에 넣지 않는다(유예는 마지막 신호와 서버가 켜진 시각 중 늦은 쪽부터 센다).
- 돌아오지 않는 경우는 30초 주기 점검이 만료와 `LINK_EXPIRED` 를 남긴다. 두 이벤트는 자동 탈락이 아니라 담당자가 보는 기록이다.
- 만료된 링크는 콘솔에서 되살린다(§3-1 `restore-link`).
- 프론트의 연결 필수 규칙(채널 끊김 15초 유예 뒤 응시 화면 차단)은 서버와 별개로 응시자 화면에서 동작한다.

### 1-9. 환경 점검 진행·사진
| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/api/entry/{invite}/env-progress` | `{ "result": {...} }` 점검 진행 상태. 점검 화면이 **3초 간격**으로 올리고 대상자당 최신 1건을 덮어쓴다(`env_check_progress`, 최대 20,000자). 응답 204 |
| POST | `/api/entry/{invite}/env-check/photos` | `{ "stage": "EAR_LEFT"\|"EAR_RIGHT"\|"WRIST", "image": "data:image/jpeg;base64,..." }` 점검 사진(귀 왼쪽·오른쪽, 손목). 단계마다 한 장이고 다시 올리면 덮어쓴다. 응답 201 `{id, participantId, stage, sizeBytes, capturedAt, deleted}`. 감독 없는 회차·취소 회차는 400, 종료 5분 뒤는 400. `PHONE_SETUP` 은 서버가 남기므로 올리면 400 |

점검 항목은 서버 추론 회차에서 PC(브라우저·원격·모니터·가상 카메라·조명·얼굴 위치·귀·손목 등)와 휴대폰(`phone_keyboard` `phone_mouse` `phone_hand_left` `phone_hand_right` `phone_desk` 등, 서버가 `/ws/vision` 의 `check` 로 판정)이다. 점검 JSON 의 항목 하나이므로 API 모양은 고정이다. 서버 추론을 끈 회차는 환경 점검 단계 없이 동의만 저장한다.

### 1-10. 안내 메시지
| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/entry/{invite}/notices` | 콘솔이 보낸 안내 `[{id, message, sentAt, readAt}]`. 입장 대기·시험 화면이 주기적으로 가져가 시험을 막지 않는 배너로 보여 준다. 시험이 끝난 뒤에도 읽을 수 있다 |
| POST | `/api/entry/{invite}/notices/{noticeId}/read` | "확인"을 누르면 읽음 시각을 남긴다(204). 이미 읽은 메시지는 처음 읽은 시각을 유지한다. 다른 응시자의 안내면 404 |

---

## 2. 서버 추론 감독 연결 (WebSocket `/ws/vision`)

서버 추론 회차(`serverVision=true`, 백엔드 `PAIR_SERVER_VISION_ENABLED=true`, 프론트 빌드 스위치 `VITE_SERVER_VISION_ENABLED=true`)에서만 열린다. 응시자 PC(웹캠)와 휴대폰 페이지가 사진을 보내고 백엔드가 추론 서버로 넘긴다. 영상은 쓰지 않는다. 메시지 원문 계약은 [카메라_감독_설계.md](../설계/카메라_감독_설계.md).

```
PC   ── hello {role:"webcam", invite} ──▶ 서버: 토큰·회차 상태·동의 v3 확인
PC   ◀── paired {pairCode, phoneUrl} ────  PC 는 phoneUrl 을 QR 로 보여 줌
폰   ── hello {role:"phone", pairCode} ─▶ 서버: 짝 확인
양쪽 ◀── ready {mode:"check"|"exam", vision:"up"|"down", rate} ── 이후 JPEG(binary)을 보낸다
```
- **프레임**: binary = 4바이트 `seq`(uint32 BE) + JPEG, 최대 100KB. 서버가 `rate`(`fps`·`maxEdge`·`quality`)로 간격·크기를 지시한다(기본 웹캠 1fps·400px·0.55, 휴대폰 1fps·512px). 서버는 최신 한 장만 처리하고 밀리면 버린다.
- 클라이언트 → 서버 텍스트: `hello`(소켓당 한 번), `ping`(5초마다, 서버가 `pong`). 15초 무신호면 상대에게 `peer: stale`.
- 서버 → 클라이언트: `paired`·`ready`·`peer`(`phone: connected|disconnected|stale`)·`mode`·`rate`·`status`(`vision: up|down`, `phone`)·`pong`·`error {code, message}`, 입장 점검 판정 `check`(`keyboard`·`mouse`·`leftHand`·`rightHand`·`desk`·`noSmartwatch` 불리언 + `hints` + `holdMs` + `passed`. 사진·영상 없음).
- 휴대폰 페이지: `{프론트 주소}/proctor/phone?p={pairCode}`. 짝 코드는 초대 토큰과 다른 값이다(QR 에 토큰을 넣지 않는다). 같은 짝으로 새로 붙으면 이전 연결은 4409 로 끊는다.
- 닫기 코드: 4400 형식, 4401 인증(입장 링크 틀림·시험 끝남), **4403** `VISION_DISABLED`(스위치 꺼짐·서버 추론 아님)/`CONSENT_REQUIRED`(동의 v3 아님), 4409 `REPLACED`, 4429 `RATE_LIMITED`(연결 과다), 4500 `INTERNAL`. 프론트는 4400·4401·4409 는 재연결하지 않고, 4429 는 5초, 나머지는 1·2·4·8초(최대 30초) 뒤 재연결한다.
- 시험을 시작하면 `mode` 가 `exam` 으로 바뀌고 서버가 웹캠·휴대폰 사진을 초당 1장 상시 저장한다(§7). 추론 서버가 끊기면 시험은 계속되고 그 구간은 `SUPERVISION_PAUSED` 로 남는다.
- 서버 상한(임시값, 실측 전): 전체 연결·방 수 상한, 연결 후 10초 안에 `hello` 가 없으면 닫음, 휴대폰 1대 초당 프레임 상한(`RelayLimitService`).

---

## 3. 기업 콘솔 API (콘솔 화면이 `consoleApi.ts` 로 부른다)

### 3-1. 회차·대상자
| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `/api/console/sessions` | 콘솔 | 내 회사 회차 목록(인원 집계·`unreviewedEvents`). 관리자는 `?companyId=` 로 좁히고 없으면 전체 |
| POST | `/api/console/sessions` | 매니저 | 회차 생성 `{title, startsAt, endsAt, proctoring, taskIds[], serverVision?, scoringMode?, focus?, candidateSummaryVisible?}` |
| GET | `/api/console/sessions/{id}` | 콘솔 | 상세: 회차 요약 + 서버 시각 + `closedAt` + 대상자 목록(`linkExpired` 포함) |
| PUT | `/api/console/sessions/{id}` | 매니저·관리자 | 수정(**시작 전만**). 시각이 바뀌면 대상자에게 초대 메일을 새 시각으로 다시 보내고(이미 입장한 사람은 변경 안내만), 이름·과제만 바뀌면 변경 안내 메일. `serverVision` 도 시작 전에만 바꾼다 |
| POST | `/api/console/sessions/{id}/cancel` | 매니저·관리자 | 취소(시작 전만). 지우지 않고 `canceled_at` 을 남기고 대상자에게 취소 안내 메일 |
| GET | `/api/console/sessions/{id}/vision-server-request` | 콘솔 | 이 회차의 추론 서버 준비 대기 상태 `{state: NONE\|WAITING\|READY}` (읽기 전용) |
| POST | `/api/console/sessions/{id}/participants` | 매니저·관리자 | 대상자 추가 `{participants:[{name,email}]}` → `{added, rejected:[{line,name,email,reason}]}` |
| POST | `/api/console/sessions/{id}/participants/csv?dryRun=` | 매니저·관리자 | 대상자 파일(**.csv 또는 .xlsx**, 2MB, 최대 1,000명). 첫 행 `이름,이메일`. CSV 는 UTF-8(BOM 가능)·MS949. `dryRun=true` 면 저장 없이 미리 보기(`added` = 등록될 인원). 틀린 행 하나 때문에 전체를 거절하지 않는다. 저장하면 원본을 `participant-csv/{회차}/{업로드 ms}.csv` 에 보관 |
| GET | `/api/console/sessions/participants-template.csv` · `.xlsx` | 공개 | 대상자 양식(엑셀은 꾸민 기본 양식) |
| DELETE | `/api/console/sessions/{id}/participants/{pid}` | 매니저·관리자 | 명단에서 빼기(시작 전 회차, 입장 전 대상자만). 204 |
| POST | `/api/console/sessions/{id}/participants/{pid}/invite` | 매니저·관리자 | 초대 메일 다시 보내기(**새 토큰, 이전 링크 무효**). 202 |
| POST | `/api/console/sessions/{id}/participants/{pid}/restore-link` | 콘솔(감독관 포함) | 연결 유예를 넘겨 **만료된 링크를 되살린다**. 진행 중인 회차의 아직 제출하지 않은 응시자만. 응시자는 같은 링크로 들어와 종료 시각까지 이어서 푼다. 종료 시각은 그대로(끊긴 시간은 돌려주지 않는다). 만료 기록(`LINK_EXPIRED`)은 두고 `LINK_RESTORED`(복구한 사람, 만료 시각)를 따로 남긴다. 횟수 제한 없음. 응답: 대상자 |
| POST | `/api/console/sessions/{id}/restore-links` | 콘솔(감독관 포함) | 진행 중인 회차에서 만료됐고 미제출인 응시자를 **한꺼번에** 복구(서버 장애 뒤 등). 권한·기록은 한 명 복구와 같다. 응답 `{restored}` |
| POST | `/api/console/sessions/{id}/rescue` | 매니저·관리자 | 종료된 회차에서 채점 단계에 가지 못한 응시(풀이 중·후속 질문 단계)를 다시 채점으로 넘김. `{pending, failed}`. 이미 채점 단계인 응시는 건드리지 않아 여러 번 불러도 안전. 채점에 AI 호출 비용이 든다 |

회차에는 **OPEN + LIVE 과제만** 걸 수 있다(생성·수정 모두 400). `taskIds` 는 최대 10개, 제목 최대 100자. `scoringMode` 는 `BATCH`(기본)/`IMMEDIATE`, `focus` 는 `BALANCE`/`VERIFY`/`DECOMPOSE`/`JUDGE`/`DELIVER`, 다른 값은 400. 응시자 본인에게 강점 요약을 보여 줄지는 `candidateSummaryVisible`(기본 `false`).

### 3-2. 감독 이벤트·사진
| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/console/sessions/{id}/events` | 회차 전체 감독 이벤트(시간순, `participantId` 포함) |
| GET | `/api/console/sessions/{id}/participants/{pid}/events` | 대상자 한 명의 이벤트(판정 포함) |
| PUT | `/api/console/sessions/{id}/events/{eid}/review` | 담당자 판정 `{review: "OK"\|"SUSPECT"\|null, note(최대 1000자)}`. `null` 이면 판정을 지움. 판정자(`reviewedBy`)는 로그인한 사람. **카메라 이벤트(`PC_CAM`·`PHONE_CAM`)만 판정한다.** 브라우저·화면 공유·서버(`SUPERVISION_PAUSED`) 이벤트는 400 "판정하지 않고 기록만 봅니다". 이들은 콘솔에 이력(시각)만 남는다 |
| GET | `/api/console/sessions/{id}/events/{eid}/snapshot` | 이벤트 대표 사진(image/jpeg, no-store). 사진이 없는 이벤트면 404, 보관 기간이 지나 삭제됐으면 400 |
| GET | `/api/console/sessions/{id}/events/{eid}/clip` | 증거 구간(§3-3) |
| GET | `/api/console/sessions/{id}/events/{eid}/clip/{frameId}/image` | 증거 사진(image/jpeg, no-store). 삭제됐으면 400 |
| GET | `/api/console/sessions/{id}/clips` | `{ "이벤트번호": 장수 }` 타임라인에서 증거 구간이 있는 이벤트를 표시하는 용도 |

**증거 구간 응답** `{eventId, status, availableAt, frames:[{id, source, offsetMs, sizeBytes, deleted}], startedAtMs, boxes, faces, shoulders}` 시간순.
- `status`: `READY`(사진 있음) · `PENDING`(뒤 4초·마지막 묶음이 저장되기 전. `availableAt` 이후 다시 열면 그 자리에서 만든다. `frames` 는 빈 배열) · `EXPIRED`(보관 기간이 지나 사진이 없음) · `NONE`(만들 수 없음: 서버 추론이 아닌 회차의 이벤트·감독 중단 이벤트·묶음 유실).
- 사진은 이벤트 시각 기준 **앞 8초·뒤 4초**(`offsetMs` -8000~4000), 채널(웹캠·휴대폰)당 1초 간격 최대 12장이고 상시 저장분에서 꺼낸다. `frames[].source` 는 `PC_CAM`·`PHONE_CAM`.
- `boxes`(추론 서버가 찾은 물체 박스 `{recvMs,x0,y0,x1,y1,score}`, 좌표 0~1 비율, 최대 16), `faces`(얼굴 박스·`yaw`·`pitch`·`leftEar`·`rightEar`, 최대 48), `shoulders`(`{recvMs,cx,cy,width}`, 최대 16). `recvMs` 는 `startedAtMs + frames[].offsetMs` 와 같은 시계다. 사진이 없거나 `READY` 가 아니면 빈 배열.
- 콘솔 이벤트 조회·판정·사진·구간 API 는 회차 종료 여부를 검사하지 않고 회사 권한만 본다. 완료된 회차에서도 확정/기각한다.
- 이벤트 응답의 `snapshotMissing`: 사진이 없는 카메라 이벤트의 사유 `LIMIT_EXCEEDED`(대상자당 사진 300장 상한 초과) · `UPLOAD_FAILED`. 사진이 있거나 삭제됐거나 브라우저·서버 이벤트거나 추론 서버가 만든 이벤트(`clientId` 가 `v` + 16진수 32자)면 `null`.
- 대상자당 증거가 붙은 이벤트는 최대 100건이다.

### 3-3. 서버 추론 사진 열람 (서버 추론 회차만, 아니면 404)
| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/console/sessions/{id}/participants/{pid}/stream?eventId=&channel=webcam\|phone&from=&limit=` | 감독 중단(`SUPERVISION_PAUSED`) 이벤트 구간 안의 상시 저장 사진 목록 `{eventId, channel, from, to, frames:[{t, n}], next}`. `limit` 기본 120·최대 300. `next` 가 있으면 다음 요청의 `from` 으로 쓴다. 구간 밖이면 403 `OUT_OF_ALLOWED_RANGE`, 보관 기간이 지나면 410 `EXPIRED` |
| GET | `/api/console/sessions/{id}/participants/{pid}/stream/frame?eventId=&channel=&t=` | 사진 한 장(image/jpeg, no-store) |

감독관은 상시 저장분 전체를 열람하지 못한다. 열람 범위는 이벤트 구간(`/clip`)과 감독 중단 구간(`/stream`)뿐이고, 열람마다 `proctor_stream_access_logs` 에 기록한다.

### 3-4. 환경 점검·안내 메시지 (감독관도 가능)
| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/console/sessions/{id}/participants/{pid}/env-check` | 환경 점검 결과 `{source: LIVE\|SAVED, updatedAt, result}`. 진행 상태(`env_check_progress`)와 저장된 결과(`proctor_consents.env_check`) 중 **더 최근 것**, 둘 다 없으면 204. no-store |
| GET | `/api/console/sessions/{id}/participants/{pid}/env-check/photos` | 점검 사진 목록 `[{id, participantId, stage, sizeBytes, capturedAt, deleted}]`. `stage`: `EAR_LEFT`·`EAR_RIGHT`·`WRIST`·`PHONE_SETUP` |
| GET | `/api/console/sessions/{id}/env-check/photos/{photoId}/image` | 점검 사진(image/jpeg, no-store). 삭제됐으면 400 |
| GET | `/api/console/sessions/{id}/env-check-failures` | **점검 미통과 입장자** `[{participantId, name, email, enteredAt, checkedAt, failed:[{id,label,detail,channel}], noticeSent}]`. 입장했고(`enteredAt`) 저장된 점검 결과에 `status=fail` 항목이 있는 응시자만. `channel` 은 `WEBCAM`(점검 JSON 의 `pc`)·`PHONE`(`phone`). `noticeSent` 는 안내 메시지를 한 번이라도 보냈는지. 점검 JSON 모양이 달라 읽을 수 없으면 제외한다(오류 없이 빈 목록) |
| POST | `/api/console/sessions/{id}/participants/{pid}/notices` | 응시자에게 안내 메시지 `{message}`(최대 500자, 일방향). 응답 201 `{id, message, sentAt, readAt}`. **취소·종료된 회차는 400** |
| GET | `/api/console/sessions/{id}/participants/{pid}/notices` | 보낸 안내와 읽음 여부 `[{id, message, sentAt, readAt}]` |

### 3-5. 보관
| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/console/sessions/{id}/retention` | `{expiresAt, extensionsUsed, maxExtensions, extensionDays, canExtend, history:[{seq, extendedBy, extendedAt, days, expiresBefore, expiresAfter}], baseDays, extendableFromDaysBefore}` |
| POST | `/api/console/sessions/{id}/retention/extend` | 보관 연장. 응답은 위와 같은 객체. 조건 위반은 400 + 한국어 `message` |

규칙은 §7. **프론트는 상수를 쓰지 말고 응답 값(`baseDays`·`extensionDays`·`maxExtensions`·`extendableFromDaysBefore`)을 쓴다.**

### 3-6. 결과·내려받기
| 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|
| GET | `/api/console/sessions/{id}/results` | 매니저·관리자 | 순위(`rows`)·점수 분포(10점 구간)·항목별 평균·상하위 25% 평균·감독 이벤트 유형별 합계(`eventTotals`)·지표(`metrics`: `autoSubmitLagMs`, `snapshotBytes`, `videoBytesEstimate`, `savedRatio`) |
| GET | `/api/console/sessions/{id}/results.csv` | 매니저·관리자 | CSV(UTF-8 BOM, `= + - @` 로 시작하는 값 앞에 `'` 를 붙여 수식 주입 방지) |
| GET | `/api/console/sessions/{id}/results.xlsx` | 매니저·관리자 | 엑셀(요약·분포·응시자별 결과표) |
| GET | `/api/console/sessions/{id}/ai-cost` | 관리자 | 회차 AI 비용(채팅·채점 토큰과 추정 금액). 기업에는 원가를 보여 주지 않는다 |
| GET | `/api/console/sessions/{id}/audit-logs?page=&size=` | 매니저·관리자 | 회차 변경 기록(페이지, 기본 20). 개인정보 없는 `summary` JSON |
| GET | `/api/console/audit-logs?companyId=&page=&size=` | 매니저·관리자 | 회사의 변경 기록(최신순). 관리자는 `companyId` 필수 |

감사 기록 `action`: `SESSION_CREATED` `SESSION_UPDATED` `SESSION_CANCELED` `PARTICIPANTS_ADDED` `PARTICIPANT_REMOVED` `INVITE_RESENT` `LINK_RESTORED` `LINKS_RESTORED_ALL` `RETENTION_EXTENDED` `RESCUE_REQUESTED`.

### 3-7. 추론 서버 관리 (관리자 전용, 운영 절차는 런북)
| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/admin/vision-server` | 추론 서버(RunPod Pod) 상태 |
| POST | `/api/admin/vision-server/start` | 켜기(202) |
| POST | `/api/admin/vision-server/stop?force=` | 끄기(202). 시험 중인 응시자가 있으면 409 `ACTIVE_PARTICIPANTS` + `activeParticipants` |
| GET | `/api/admin/vision-server/requests` | 서버 추론 회차의 서버 켜기 요청 목록 |
| POST | `/api/admin/vision-server/requests/{sessionId}/notify` | 회차 생성자에게 "추론 서버 준비됨" 메일을 보낸다(준비됨일 때만, 이미 보냈어도 다시) |

### 3-8. 관리자 과제 콘솔 (`com.pair.domain.task`)
| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/console/tasks` | 관리자: 모든 과제(언어판은 기준 과제 줄에 묶임). 매니저: 공개(OPEN)한 실전(LIVE) 과제만(회차 만들 때 고르는 목록) |
| GET | `/api/console/tasks/{taskId}` · `/variants` | 과제 정의 + 상태 · 언어판 목록 (관리자) |
| POST | `/api/console/tasks/{taskId}/publish` · `/hide` | 공개(HIDDEN → OPEN) · 숨기기 (관리자) |
| DELETE | `/api/console/tasks/{taskId}` | 기준 과제 삭제(언어판 포함). 공개 중·응시 기록·회차·복사본이 있으면 409 (관리자) |
| PATCH | `/api/console/tasks/{taskId}/usage` | 용도(SELF/LIVE) 바꾸기. 공개한 과제·실전 복사본은 409 (관리자) |
| GET | `/api/console/tasks/{taskId}/files` · `/questions` | 검수용 파일·문항 (관리자) |
| GET | `/api/console/tasks/{taskId}/materials` · `/materials/file?path=` · `/materials/pages?path=&pages=` | 검수용 PDF 자료 목록·원본·페이지 텍스트 (관리자) |

---

## 4. 서버 쪽 필수 동작

| 동작 | 규칙 |
|---|---|
| 동시 시작 | 시작 가능 여부는 서버 시각으로만. 프론트 시계는 믿지 않는다 |
| 자동 제출 | 2초 주기 스케줄러가 `ends_at ≤ 지금` 이고 안 닫힌 회차를 찾아, 시작했고 미제출인 응시자를 전원 제출(`submit_kind=AUTO`). 회차마다 트랜잭션 분리, 두 번 돌아도 안전. 여러 서버에서도 한 번만 돌게 ShedLock 을 쓴다 |
| 종료 시 마무리 | 직접 제출해 후속 질문 단계에 있던 응시도 포함해 시작한 응시자의 응시를 끝까지 넘긴다: 풀이 중이면 제출하고, 후속 질문 단계면 **빈 답으로 마무리해 채점 큐에 올린다**. 이미 채점 단계인 응시는 건드리지 않는다 |
| 마무리 실패 재시도 | 채점으로 못 넘긴 응시가 있으면 회차를 닫지 않고 2초, 4초, 8초, 16초(최대 30초) 간격으로 다시 시도한다. 5번 실패하면 포기하고 닫으며 오류 로그를 남긴다. 재시도 상태는 서버 메모리에만 있다. 포기한 응시는 콘솔의 `rescue` 로 다시 넘긴다 |
| 지연 지표 | `closed_at - ends_at` 을 결과 API `metrics.autoSubmitLagMs` 로 |
| 사진 삭제 | 1시간 주기로 보관 기간이 지난 감독 사진·증거 구간·점검 사진·상시 저장 묶음을 삭제하고 `snapshot_deleted_at`·`deleted_at` 만 남긴다(§7) |
| 연결 유예 | §1-8. 30초 주기 점검이 돌아오지 않는 응시자를 만료시킨다(이미 다 제출한 응시자는 제외) |
| 초대 메일 | 대상자 등록·다시 보내기 트랜잭션 **커밋 뒤** 비동기 발송. 토큰 원문은 메모리 이벤트로만 메일러에 넘긴다. 결과는 `invite_status`(PENDING/SENT/FAILED). 초대·일정 변경·하루 전 메일에 "시험 시작 30분 전까지 입장" 안내와 입장 가능 시각(시작 − 30분, 한국 시간)을 넣는다. 입장 API 는 시작 전이면 언제든 열려 있어 30분은 안내일 뿐 강제하지 않는다. 문구는 감독 없음 / 감독·서버 추론 끔 / 감독·서버 추론 세 가지 |
| 하루 전 알림 | 5분 주기로 시작 24시간 안에 든 회차의 대상자에게 1번(`reminded_at`). 초대 메일을 받은(SENT) 사람만, 시작 24시간 안에 초대된 사람은 건너뜀. 토큰 원문이 없으므로 링크 대신 "초대 메일의 링크" 안내 |
| 변경·취소 안내 | 수정·취소 트랜잭션 커밋 뒤 대상자 전원에게 비동기 발송 |
| 로그 | 초대 토큰이 경로에 들어가므로 접근 로그에서 가린다. 메일 주소도 로그에 남기지 않는다 |
| 브라우저 이벤트 | 감독 회차의 응시 화면은 탭·창 이탈, 마우스 이탈(좌우만), 전체 화면 해제, **외부 붙여넣기(`PASTE`)** 를 1-7 로 보낸다. 붙여넣기는 시험 화면 안에서 복사한 글이면 세지 않고 20자 미만은 무시하며, 글 내용 대신 글자 수·줄 수·위치만 보낸다 |
| 서버 일관성 | 서버 1대 기준이다. 짝 코드·방·상시 저장 버퍼·연결 정보는 서버 메모리에 있다 |

---

## 5. 서버 추론 내부 API (추론 서버 → 백엔드, 응시자·콘솔 인증 없음)

`POST /internal/vision/events` · 헤더 `X-Vision-Key-Id`·`X-Vision-Timestamp`(epoch 초, ±60초)·`X-Vision-Signature`(= hex HMAC-SHA256(비밀, `timestamp + "." + 본문`)). 본문 최대 16KB. 본문 필드: `clientId`(결정적, 33자)·`sessionKey`·`type`·`source`·`startedAtMs`·`durationMs`·`confidence`·`detail`·`final`·`rulesVersion`. **사진은 붙이지 않는다**(사진은 백엔드가 상시 저장분에서 꺼낸다).

| 응답 | 뜻 · 재시도 |
|---|---|
| 201 `{id, duplicate:false}` / 200 `{id, duplicate:true, updated}` | 저장 / 같은 `clientId` 중복(새 `durationMs` 가 더 크면 갱신) |
| 400 `INVALID_EVENT` · 404 `UNKNOWN_SESSION_KEY` · 409 `SESSION_NOT_ACTIVE` · 413 `TOO_LARGE` · 422 `LIMIT_REACHED` | **재시도 안 함** |
| 401 `MISSING_SIGNATURE` · 403 `BAD_SIGNATURE`/`STALE_TIMESTAMP`/`UNKNOWN_KEY_ID` | 서명·시각 문제 |
| 404 `VISION_DISABLED` | 백엔드 스위치 꺼짐 |
| 429·5xx·연결 오류 | 1·2·4·8·16·30초 뒤 재시도(최대 10분), 같은 `clientId` |

`POST /internal/vision/register` · 서명은 위와 같다. 본문 `{"url": "https://<pod id>-<port>.proxy.runpod.net"}`.
- 백엔드 `PAIR_VISION_INFERENCE_REGISTRATION=true` 일 때만 열린다. 꺼져 있으면 404 `REGISTRATION_DISABLED`.
- 200 `{url, changed}`: 백엔드가 이 주소를 `PAIR_VISION_INFERENCE_URL` 보다 우선해 쓴다. 주소는 백엔드 메모리에만 있고 추론 서버가 60초마다 다시 보낸다. 180초 동안 오지 않으면 등록이 만료돼 설정값으로 돌아간다(비었으면 "준비 안 됨").
- 400 `INVALID_URL`(RunPod 프록시 주소 형태가 아님) · 400 `INVALID_REGISTRATION`.
- 운영 nginx 는 `/internal/vision/events`·`/internal/vision/register` 두 경로만 백엔드로 넘긴다.

---

## 6. 응시자 API 오류 코드

| 코드 | 상태 | 뜻 |
|---|---|---|
| `VISION_SERVER_NOT_READY` | 503 | 서버 추론 회차인데 추론 서버가 준비되지 않음(`consent`·`enter`·`start`) |
| `CONSENT_VERSION_MISMATCH` | 400 | 서버 추론 회차인데 동의 버전이 `v3` 가 아님 |
| `SERVER_VISION_ONLY` | 400 | 서버 추론 회차의 카메라 이벤트·증거 사진은 서버가 만든다 |
| `BROWSER_ONLY` | 400 | 서버 추론을 끈 회차는 브라우저 이벤트만 받는다 |

---

## 7. 보관 기간

| 대상 | 기본 보관 | 연장 |
|---|---|---|
| 서버 추론 회차: 상시 저장분(웹캠·휴대폰 초당 1장, `exam-stream/…` 10초 묶음)·이벤트 구간·대표 사진·점검 사진 | 시험 종료 후 **3일** | **3일씩 최대 2번**, 삭제 예정 **1일 전**부터 |
| 서버 추론을 끈 회차 | 시험 종료 후 **7일** | **7일씩 최대 2번**, 삭제 예정 **2일 전**부터 |

- 연장 단위는 **회차 단위**다. 연장하면 그 회차의 사진 삭제 시각이 함께 늦춰진다. 삭제 예정 시각 = 회차 종료 + 기본 보관일 + 연장 횟수 × 연장일수. 연장 이력 테이블에서 계산한다.
- **종료된 회차만** 연장할 수 있다(미시작·진행 중·취소는 400 "종료된 회차만 보관을 연장할 수 있습니다."). 삭제 예정이 지났거나 3번째면 400. 이미 삭제된 사진은 되살릴 수 없다. 누가·언제·얼마나 연장했는지 이력을 남긴다. 감독관·매니저·관리자 모두 연장할 수 있다.
- 서버 설정: `pair.exam.snapshot-retention-days`(기본 7), `pair.vision.stream-retention-days`·`clip-retention-days`(3). 삭제 배치(1시간 주기)가 회차 플래그로 기본일수를 정한다.
- 알림은 콘솔 표시만(메일·푸시 없음).

---

## 8. 테이블

pAIr-back `backend/src/main/resources/db/migration/` 참고. 열 설명은 테이블 정의서(`설계/erd`)에 있다.

| 묶음 | 테이블 |
|---|---|
| 회차·대상자 | `exam_sessions`(`server_vision` 포함), `exam_session_tasks`, `exam_participants`(`last_seen_at`, `link_expired_at`, `vision_key`) |
| 감독 | `proctor_consents`, `proctor_events`, `proctor_event_types`(코드표), `env_check_progress`, `env_check_photos`, `proctor_notices` |
| 증거·보관 | `proctor_event_frames`(증거 구간 사진), `snapshot_retention_extensions`(연장 이력), `proctor_stream_packs`(상시 저장 묶음), `proctor_stream_access_logs`(열람 기록) |
| 감사 | `exam_audit_logs`(회차 변경 기록) |

시작·제출 시각은 응시(`attempts`, `attempts.participant_id`)에서 계산한다(`ParticipantProgressService`).

---

## 9. 코드는 있고 꺼져 있는 기능

| 기능 | 스위치 | 현재 코드 상태 |
|---|---|---|
| 휴대폰 보조 캠 PC 중계 | 프론트 `PHONE_CAM_ENABLED`(`VITE_PHONE_CAM_ENABLED=true` 로 켬, 기본 꺼짐) | 휴대폰 JPEG 를 `/ws/proctor` 로 PC 에 중계하고 PC 가 분석하는 방식. 서버 추론 회차의 휴대폰은 이것과 별개로 `/ws/vision` 을 쓴다 |
| PC 화면 공유 | 프론트 `SCREEN_SHARE_ENABLED`(코드에서 `false`) | `SCREEN` 출처·`SCREEN_STOPPED`·`SCREEN_PARTIAL`·`SCREEN_RESTARTED` 이벤트를 §1-7 이 받는다(종류·시각만, 사진 없음) |
| 감독관 실시간 보기 | 프론트 `LIVE_VIEW_ENABLED`(`VITE_LIVE_VIEW_ENABLED=true` 로 켬), 백엔드 `pair.exam.live-view-enabled`(`PAIR_LIVE_VIEW_ENABLED`, 기본 꺼짐) | `/ws/proctor` 의 `watch`·`view-rtc` 시그널링. 꺼져 있으면 `watch` 에 `watch-state: error` 로 거절한다 |
| PC 증거 구간 업로드 | — | `POST /api/entry/{invite}/proctor-events/{clientId}/clip` 이 남아 있으나 카메라 이벤트를 응시자 화면이 보내지 않아 쓰이지 않는다(서버 추론 회차는 `SERVER_VISION_ONLY`) |
