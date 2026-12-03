# 실전 시험·감독 API 명세 (프론트 ↔ 백엔드)

> 작성: 팀원 4 (실전 시험 흐름) · 2026-11-19 · **2026-11-24 최종 정책 반영** (웹캠만 사용, 실시간 영상·휴대폰 보조 캠·PC 화면 공유 전부 사용 안 함, 점검 실패여도 입장, 환경 점검 확인·안내 메시지)

> **최종 정책 (2026-11-24):** 감독관 실시간 영상(웹캠·화면·휴대폰 3채널)은 쓰지 않는다. 휴대폰 보조 캠과 PC 화면 공유도 쓰지 않으며, 연결 필수는 웹캠만이다. 카메라 부정행위 이벤트는 **웹캠의 앞뒤 사진**(§7-2)으로 감독관이 확인하고, 브라우저 이벤트(탭·창·마우스 이탈, 전체 화면 해제, 붙여넣기)는 감독관 콘솔에 **이력만** 남긴다(확정/기각 없음). 아래 §2(휴대폰 릴레이), §6-11(감독관 영상 시그널링), §7-1(휴대폰 프레임 중계), 화면 공유 이벤트(§1-7, §6-6)와 `PHONE_CAM` 이벤트 유형은 **사용 안 함**이며, 계약과 코드는 남겨 두고 스위치 `PHONE_CAM_ENABLED`·`SCREEN_SHARE_ENABLED`·`LIVE_VIEW_ENABLED`(백엔드 `PAIR_LIVE_VIEW_ENABLED`)로 끈다(꺼진 상태가 정책). 의도: [실전시험-감독.md](../docs/intent/실전시험-감독.md).
> **서버 추론 모드(2026-11-25 설계, 2026-11-30 구현·실기기 테스트 회차 통과, §8):** 웹캠·휴대폰 사진을 RunPod GPU 서버가 분석하는 모드다. 회차별 스위치(`exam_sessions.server_vision`)가 켜진 회차에서만 적용되며 **꺼진 회차는 이 문서 §0~§7 그대로**(PC 분석, 보관 7일)다. 이 문서 앞쪽의 "영상은 서버로 보내지 않는다"·"사진 7일"은 서버 추론이 꺼진 회차의 규칙이다. 새 계약은 §8.
> **2026-11-23 구현됨(§7):** 이벤트 앞 8초·뒤 4초 **증거 구간 사진**을 저장해 완료된 회차에서도 확정/기각하며, 보관은 **연장(최대 2번)** 할 수 있다. 백엔드는 `develop`, 프론트는 `main` 에 들어갔고 **실제 카메라 확인은 아직**이다. 휴대폰 프레임 중계(§7-1)는 만들어 두었으나 2026-11-24 에 사용 안 함으로 정했다. 근거: [../docs/intent/실전시험-감독.md](../docs/intent/실전시험-감독.md). 
> 프론트는 이 명세대로만 부른다. 호출 코드는 pAIr-front `frontend/src/proctor/api/proctorApi.ts` 한 파일에 모여 있어서, 주소가 바뀌면 그 파일만 고치면 된다.
> 참고 구현: pAIr-back `backend/src/main/java/com/pair/exam/` (Spring Boot, JPA, PostgreSQL). 그대로 옮겨 써도 된다.

## 0. 공통

| 항목 | 규칙 |
|---|---|
| 시각 | 모두 ISO-8601 UTC 문자열 (`2026-12-01T06:00:00Z`). **판단은 서버 시각으로만** 한다 |
| 오류 | HTTP 상태 + `{"message": "사용자에게 그대로 보여 줄 한국어 문장"}` |
| 상태 코드 | 400 입력·상태 오류, 404 없는 토큰·회차, 413 파일 너무 큼 |
| 응시자 인증 | 로그인 없음. 메일 링크의 **초대 토큰(invite)** 이 곧 본인 확인. 43자 `[A-Za-z0-9_-]`, `SecureRandom` 32바이트. **DB 에는 SHA-256 해시(`invite_token_hash`)만** 저장하고, 원문은 초대 메일에만 담는다. 다시 보내면 새 토큰이 나오고 이전 링크는 막힌다 |
| 입장 링크 | `{프론트 주소}/entry?invite={초대 토큰}` |

**개인정보 원칙 (동의서 문구와 맞춰야 함)**
- 영상은 서버로 보내지 않는다. 카메라 분석은 응시자 브라우저 안에서만 한다.
- 이상이 확정된 순간에만 이벤트 1건과 JPEG 사진 1장(320px, 보통 10~20KB)을 보낸다.
- 얼굴을 식별하지 않는다(누구인지가 아니라 얼굴이 있는지만 본다).
- 사진은 **회차 종료 7일 뒤** 지우고 `snapshot_deleted_at` 만 남긴다. 삭제 2일 전부터 감독관·매니저가 회차 단위로 7일씩 최대 2번(총 21일) 연장할 수 있고 동의 문구에도 반영했다(§7-3)
- 연속 영상은 저장하지 않는다. 이벤트 앞 8초·뒤 4초 웹캠 사진(최대 12장)만 올린다.
- 감독 이벤트는 자동 탈락이 아니라 담당자가 확인(OK/SUSPECT)하는 기록이다.

---

## 1. 응시자 API (프론트 `Entry.tsx`, `RealExam.tsx`, 휴대폰 페이지가 부름)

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
  "consentVersionRequired": "v2"
}
```
- `serverVision`: 이 회차가 **서버 추론 감독을 요구하는지**(회차 플래그 + 감독 사용). 백엔드 스위치(`pair.vision.enabled`)나 추론 서버 상태와 무관하다 (2026-12-03 부터. 그전에는 스위치까지 켜져야 true 였다)
- `serverVisionReady`: 서버 추론을 요구하는 회차에서 **지금 추론 서버가 준비됐는지** (`pair.vision.enabled` 켜짐 + `VisionHealthService.isUp()`, readyz 5초 간격·연속 3회 실패면 내려감). 요구하지 않는 회차는 항상 `false`. **`serverVision=true` 이고 `serverVisionReady=false` 면 프론트는 입장 단계를 보이지 않고 "카메라 감독을 준비하고 있습니다" 안내를 띄우며, 10초마다 이 API 를 다시 읽다가 `true` 가 되면 동의·환경 점검으로 넘어간다**
- `consentVersionRequired`: `serverVision` 이면 `v3`, 아니면 `v2`
- `phase`: `UPCOMING`(시작 전) · `LIVE`(진행 중) · `ENDED`(종료) · `CANCELED`(취소됨, 입장·시작 불가) — 서버 시각 기준
- `linkExpired`: 시험을 시작한 뒤 연결 유예(5분)를 넘겨 입장 링크가 만료됐는지 (§1-9). 만료되면 같은 링크로 다시 들어올 수 없다
- 대기실 입장 마감은 없다 (한때 감독 회차에 시작 10분 전 마감을 뒀으나 2026-11-21 에 없앴다). 시작 전이면 언제든 입장해 대기할 수 있다
- `companyName` 은 선택. 없으면 프론트는 비워 둔다
- `attempts`: 과제 ID → 응시 ID. 시작 전에는 빈 객체
- `tasks`: 과제별 진행 상태 (회차 과제 순서). `submittedAt` 은 **모든 과제**를 낸 시각

### 1-3. `POST /api/entry/{invite}/consent` 감독 동의 + 환경 점검 결과
```json
{ "consentVersion": "v1", "envCheck": { "passed": true, "items": [ ... ], "phone": { ... } } }
```
- `envCheck` 는 프론트 환경 점검 결과 JSON 그대로 (최대 20,000자). 다시 점검하면 덮어쓴다
- **점검 결과가 실패(`passed: false`)여도 그대로 저장하고 입장시킨다**(2026-11-22). 서버는 통과 여부로 입장을 막지 않으며, 실패 결과는 감독 기록에 남아 감독관이 확인한다
- 종료·취소된 회차면 400. 응답: 1-2 와 같은 입장 정보
- **서버 추론 회차인데 추론 서버가 준비되지 않았으면 503** `{"code":"VISION_SERVER_NOT_READY","message":"AI 카메라 감독 서버가 아직 준비되지 않았습니다. 준비되면 입장할 수 있습니다."}` (2026-12-03). 동의 저장 전에 거절한다. 이미 시험을 시작한 응시자는 막지 않는다

### 1-4. `POST /api/entry/{invite}/enter` 대기실 입장
처음 들어온 시각만 기록한다 (`entered_at`). 응답: 입장 정보. 서버 추론 회차인데 추론 서버가 준비되지 않았으면 503 `VISION_SERVER_NOT_READY` (§1-3). 이미 시작한 응시자의 유예 안 재입장은 막지 않는다.

### 1-5. `POST /api/entry/{invite}/start` 시험 시작
- **서버 시각 ≥ startsAt** 이어야 한다. 아니면 400 `아직 시작 시각이 아닙니다.` (프론트는 1초 뒤 다시 시도)
- 감독 회차인데 동의 기록이 없으면 400
- 서버 추론 회차인데 추론 서버가 준비되지 않았으면 503 `VISION_SERVER_NOT_READY` (§1-3). 이미 시작한 응시자의 재입장은 막지 않는다
- **시작 시각이 지난 뒤 처음 입장해도** 종료 전이면 입장(`enter`)·동의·시작이 모두 된다 (입장 마감 없음). 종료 시각이 되면 `enter`·`start` 모두 400 "끝난 시험"
- 과제마다 응시(attempt)를 만든다. **두 번 불러도 응시는 한 번만** (대상자 행 잠금, `SELECT ... FOR UPDATE`)
- 응답: 입장 정보 (`attempts` 가 채워짐). 프론트는 첫 응시로 `/exam/{attemptId}?mode=live` 로 이동

### 1-6. `POST /api/entry/{invite}/tasks/{taskId}/submit` 과제별 제출
- 그 과제의 응시만 제출한다. 제출한 과제부터 채점을 시작한다 (팀원 1 채점 큐)
- 모든 과제를 내면 대상자도 제출 완료 (`submittedAt`, `submit_kind=MANUAL`)
- 이 회차 과제가 아니면 404, 시작 전이면 400, 종료 시각이 지났으면 400 (스케줄러가 남은 과제를 대신 제출한다)
- 두 번 불러도 안전. 응답: 입장 정보

### 1-6b. `POST /api/entry/{invite}/submit` 남은 과제 모두 제출 (시험 끝내기)
- 아직 풀고 있는 응시를 모두 제출하고 `submit_kind=MANUAL`. 규칙은 1-6 과 같다

### 1-8. `POST /api/entry/{invite}/env-scan` 환경 점검 사진 1장 — 제거됨 (V27, 2026-11-25)
> **제거됨:** 책상 위 스캔은 휴대폰 보조 캠이 있어야 동작했고, 휴대폰 보조 캠을 쓰지 않기로 해 이 API(`POST /api/entry/{invite}/env-scan`), 콘솔 조회(`GET .../participants/{pid}/env-scan`, `GET .../env-scan/{photoId}/image`), 테이블 `env_scan_photos`(Flyway `V27__drop_env_scan_photos.sql`)를 모두 없앴다. 응시자 점검 결과의 책상 위(`DESK`) 감지 경고 문구와 감독관 콘솔의 "환경 점검 사진"도 함께 없어졌다. 점검 결과 자체(`proctor_consents.env_check`)는 그대로다. **운영 DB에 기존 사진 행과 파일(저장소 `env-scan/` 아래)이 있었는지는 확인하지 못했다 — 기존 데이터 정리 확인 필요.**

### 1-10. `POST /api/entry/{invite}/env-progress` 환경 점검 진행 상태
```json
{ "result": { ...점검 항목별 상태 JSON, 1-3 의 envCheck 와 같은 모양... } }
```
- 점검 화면이 **3초 간격**으로 올린다. 대상자당 최신 1건을 덮어쓴다(`env_check_progress`, 최대 20,000자). 응답 204
- 점검 항목에 `performance`(이 PC의 분석 속도)가 추가됐다(2026-11-23, 프론트 `main` 에 merge). 분석 1회 시간·초당 횟수를 재서 pass/warn 으로만 기록하고 입장은 막지 않는다. 결과는 `envCheck` JSON 의 항목 하나이므로 **서버 계약 변경은 없다** ([Worker_분리_설계.md](../기술검증%20및%20개선/상혁/Worker_분리_설계.md) 11장)
- 콘솔이 점검에서 막힌 응시자를 실시간으로 보기 위한 것이다. 동의 저장 뒤의 최종 결과(`proctor_consents.env_check`)는 따로 있다

### 1-11. `GET /api/entry/{invite}/notices` · `POST /api/entry/{invite}/notices/{noticeId}/read` 안내 메시지
- GET: 콘솔이 보낸 안내 목록 `[{id, message, sentAt, readAt}]`. 입장 대기·시험 화면이 주기적으로 가져가 시험을 막지 않는 배너로 보여 준다. 응시자는 시험이 끝난 뒤에도 읽을 수 있다
- POST `.../read`: 응시자가 "확인"을 누르면 읽음 시각을 남긴다(응답 204). 이미 읽은 메시지는 **처음 읽은 시각을 유지**한다. 다른 응시자의 안내 번호면 없는 안내로 처리한다(404)

### 1-9. `POST /api/entry/{invite}/heartbeat` 시험 화면 연결 신호
시험 화면이 **10초마다** 보냅니다. 응답: `{ "expired": false }`.
- 시작 전·제출 후·종료된 시험·시작하지 않은 응시자의 신호는 무시하고, 이미 만료됐는지만 돌려줍니다.
- 신호가 **90초 넘게** 끊겼다 돌아오면 감독 이벤트 `CONNECTION_LOST`(끊긴 초를 `detail.gapSeconds` 에)를 남깁니다.
- 마지막 신호 뒤 **5분(유예)** 안에 돌아오지 못하면 입장 링크를 만료시키고 `LINK_EXPIRED` 를 남깁니다. 이때 응답은 `expired: true`, 입장 정보의 `linkExpired` 도 `true` 입니다. 재입장(`enter`) 때도 같은 규칙으로 막습니다.
- 돌아오지 않는 경우도 30초 주기 점검(`ConnectionGrace.expireAbsent`)이 만료와 `LINK_EXPIRED` 를 남깁니다. 두 이벤트는 자동 탈락이 아니라 담당자가 보는 기록입니다.
- 프론트의 연결 필수 규칙(웹캠 한 채널 15초 유예, 휴대폰·화면 공유는 스위치를 켠 때만, 응시 화면 차단)은 서버와 별개로 응시자 화면에서 동작합니다 (명세서 §5.10).

### 1-7. `POST /api/entry/{invite}/proctor-events` 감독 이벤트 1건
```json
{
  "type": "NO_FACE",
  "source": "PC_CAM",
  "startedAt": "2026-12-01T06:12:03.120Z",
  "durationMs": 2100,
  "confidence": 0.91,
  "detail": { "faceCount": 0 },
  "snapshot": "data:image/jpeg;base64,/9j/4AAQ..."
}
```
| 필드 | 규칙 |
|---|---|
| `type` | 아래 표 |
| `source` | `BROWSER` · `PC_CAM` · `PHONE_CAM`(사용 안 함) |
| `startedAt` | 이상 상태가 시작된 시각. PC 시계가 조금 틀려도 버리지 않는다: 시작 시각 앞·서버 현재 시각 뒤로 어긋난 값은 가장자리로 맞춰 저장하고, `startsAt - 5분` ~ `서버 시각 + 5분` 밖이면 400 |
| `clientId` | 선택, 브라우저가 이벤트마다 만든 고유값(UUID, 8~36자 영숫자·`-`). 같은 값으로 다시 보내면 이벤트를 또 만들지 않는다 |
| `durationMs` | 0 ~ 3,600,000 |
| `confidence` | 선택, 0~1 |
| `detail` | 선택, 자유 JSON (최대 4,000자) |
| `snapshot` | 선택, JPEG data URL 또는 base64. **카메라 이벤트만**, 최대 200KB, JPEG 매직(FF D8 FF) 확인 |

- 시작하지 않은 응시자, 감독 없는 회차, 종료 30분이 지난 뒤의 요청은 400 (연결이 끊겼던 브라우저가 몰아서 보내는 이벤트를 위해 종료 뒤 30분까지 받는다)
- 사진은 S3 `exam-snapshots/{회차ID}/{이벤트ID}.jpg` (SSE-S3, 비공개 버킷, 회차 종료 7일 뒤 삭제, 연장 §7-3). 키에 이벤트 번호가 들어 있어 이벤트와 사진이 항상 짝이 된다
- **저장은 세 단계로 나눈다**(작은 서버·적은 DB 연결에서도 버티게): ① 짧은 트랜잭션으로 이벤트 저장·커밋 ② 트랜잭션 밖에서 사진 업로드 ③ 이벤트에 사진 위치만 UPDATE. 업로드 중에 DB 연결을 쥐지 않는다
- **업로드가 실패하면 5xx 로 응답**하고, 프론트 아웃박스가 같은 `clientId` 로 다시 보낸다 (네트워크 오류·5xx 만 재시도, 4xx 는 버림). 다시 온 요청은 이미 저장된 이벤트를 찾아 **이벤트를 또 만들지 않고 사진만 올려 같은 이벤트에 연결**한다. `clientId` 가 없는 옛 클라이언트는 업로드 실패 시 이벤트도 되돌린다
- 대상자 한 명에게 붙는 사진은 최대 300장이다. 넘으면 이벤트는 저장하고 사진만 받지 않는다 (저장 공간 보호)
- 응답 201: `{ "id": 12, "type": "NO_FACE", "source": "PC_CAM", "startedAt": "...", "durationMs": 2100, "confidence": 0.91, "detail": "{...}", "snapshot": "ok", "snapshotBytes": 14203, "review": null, "reviewNote": null, "reviewedBy": null, "reviewedAt": null }`

**이벤트 유형** (DB 코드표 `proctor_event_types`: 경고 문구·심각도 LOW/MEDIUM/HIGH)

| type | source | 뜻 |
|---|---|---|
| `TAB_HIDDEN` `WINDOW_BLUR` `MOUSE_LEAVE` `PASTE` `FULLSCREEN_EXIT` | BROWSER | 탭·창 이탈, 외부 붙여넣기, 전체 화면 해제 |
| `NO_FACE` `MULTI_FACE` `HEAD_TURN` `HEAD_DOWN` `GAZE_AWAY` `TORSO_SHIFT` `TORSO_TURN` | PC_CAM | 얼굴 없음, 여러 얼굴, 고개 돌림, 오래 숙임, 시선 이탈, 자리 이동, 몸 돌림 |
| `HAND_MISSING` `PHONE` `EXTRA_SCREEN` `BOOK` | PHONE_CAM (사용 안 함) | 양손이 화면 밖으로 벗어남(3초), 휴대폰, 다른 화면, 책. `HAND_MOVED`·`ARM_MOVE`는 더 이상 보내지 않지만 예전 기록 때문에 받는다 |
| `PHONE_DISCONNECTED` | PHONE_CAM (사용 안 함) | 휴대폰 캠 연결 끊김·응답 없음·화면 이탈 (**릴레이 서버가 만든다**) |
| `CONNECTION_LOST` `LINK_EXPIRED` | BROWSER | 시험 화면 연결이 90초 넘게 끊겼다 돌아옴, 유예(5분) 안에 돌아오지 않아 링크 만료 (**서버가 §1-9 에서 만든다**, 요청으로는 받지 않는다) |

> 브라우저 이벤트(`TAB_HIDDEN` `WINDOW_BLUR` `MOUSE_LEAVE` `FULLSCREEN_EXIT` `PASTE`)도 이 API(1-7)로 `source=BROWSER`, 사진 없이 보낸다. 응시 화면의 `anti-cheating` 이 감지한 신호를 `proctor/core/events.ts` 의 `toBrowserViolation` 이 같은 이벤트 형식으로 바꾼다.
> **사용 안 함 (2026-11-24 최종):** PC 화면 공유를 쓰지 않으므로 아래 이벤트는 오지 않는다. 받는 쪽 계약은 남겨 둔다.
> **화면 공유 이벤트(2026-11-24 구현, V25)**: `source=SCREEN` 과 유형 `SCREEN_STOPPED`(공유 중단) · `SCREEN_PARTIAL`(전체 화면이 아닌 창·탭만 공유) · `SCREEN_RESTARTED`(끊겼던 공유를 다시 시작)를 이 API 로 받는다. **종류와 시각만 저장하고 사진·증거 구간은 받지 않는다**(사진을 붙이면 400 "브라우저 이벤트와 화면 공유 이벤트에는 사진을 붙이지 않습니다.", 증거 구간 업로드도 거절). 콘솔 이벤트 목록에는 다른 이벤트와 함께 보이고, 사진이 없어도 `snapshotMissing` 은 `null` 이다. 프론트는 시험 중에만 보내고(연습 제외) 중단 뒤 다시 공유하면 `SCREEN_RESTARTED` 를 남긴다 (`screenContract.ts`, `camHub.ts`). §6-6 의 "화면 사진" 제안은 이 결정으로 **채택하지 않았다**.

---

## 2. 휴대폰 보조 캠 릴레이 (WebSocket `/ws/proctor`) — 사용 안 함

> **사용 안 함 (2026-11-24 최종):** 휴대폰 보조 캠과 이 절의 릴레이는 쓰지 않는다. 아래는 구현돼 있는(스위치로 끈) 동작의 기록이다.
>
> **재개됨(2026-11-23):** 휴대폰 캠은 **WebRTC 영상 대신 JPEG 프레임을 서버 중계**로 응시자 PC 에 보낸다(TURN 불필요). 아래 §2-1~§2-5 는 **개발 릴레이(Vite 플러그인)의 영상 방식**을 적은 것이고, 운영 서버 릴레이(binary 프레임)는 §7-1 이다. 개발 릴레이도 바이너리 프레임을 쓰도록 바뀌었으나 이 절의 `rtc` 시그널링 설명은 갱신하지 않았다(감독관 영상 보기 §6-11 의 WebRTC 는 별개로 유지).
>
> **현재 상태(2026-11-24):** 프론트 스위치 `PHONE_CAM_ENABLED`·`SCREEN_SHARE_ENABLED`·`LIVE_VIEW_ENABLED` 는 전부 꺼진 상태가 정책이라 응시 흐름은 **웹캠만** 쓴다(코드 기본값은 휴대폰 캠·화면 공유가 아직 `true` 라서 정리가 남았다). 이 절의 릴레이와 §6-11 의 휴대폰 채널은 `PHONE_CAM_ENABLED` 를 켰을 때의 동작이다.

PC 와 휴대폰을 잇는다. **이 WebSocket 으로는 영상이 오가지 않는다.** 휴대폰 영상은 `rtc` 메시지(시그널링)로 맺은 WebRTC 연결로 PC 에 직접 가고, 서버에 저장되지 않는다 (§2-5). 메시지는 모두 JSON 문자열. 최대 2MB.

### 2-1. 연결 순서
```
PC  ── hello-pc {invite} ─────────────▶ 서버: 초대 토큰 확인, 짝 코드 발급
PC  ◀── paired {pairCode, phoneUrl} ──  서버   (PC 는 phoneUrl 을 QR 로 보여 줌)
폰  ── hello-phone {pairCode} ────────▶ 서버: 짝 코드 확인
폰  ◀── phone-joined                    PC ◀── peer {phone:"connected"}
폰  ── phone-alert / phone-status / heartbeat ─▶ 서버 ─▶ PC   (rtc 는 §2-5)
```
- **휴대폰은 영상만 보내고 분석하지 않는다.** 손·휴대폰·책·다른 화면 분석과 책상 스캔은 모두 응시자 PC 가 받은 휴대폰 영상으로 한다 (`proctor/phoneAnalysis.ts`, `check/deskScan.ts`). 그래서 휴대폰의 이벤트·점검 사진·점검 결과(`violation`·`scan-frame`·`check-report`)는 이 WebSocket 으로 오가지 않는다. 휴대폰 이벤트는 PC 가 자기 아웃박스에서 §1-7 로 `source=PHONE_CAM` 으로 저장한다.
- ~~사전 테스트(`/practice`)~~ — **2026-12-02 없앴다**(프론트 `81c194f`). 릴레이의 `hello-pc` `practice` 필드와 `practice-` 키는 더 쓰지 않는다.
- **짝 코드는 초대 토큰과 다른 값**이다 (QR 에 초대 토큰을 넣지 않는다). 대상자당 하나, 재접속해도 같은 값
- 휴대폰 페이지 주소: `{프론트 주소}/proctor/phone?p={pairCode}` (카메라 때문에 HTTPS 필요)
- 같은 짝 코드로 폰이 새로 붙으면 예전 폰 연결은 끊는다

### 2-2. 클라이언트 → 서버
| type | 보내는 쪽 | 내용 | 서버 처리 |
|---|---|---|---|
| `hello-pc` | PC | `{ invite, practice? }` | 토큰 확인. 틀리면 `error` 후 종료. `practice` 면 확인·저장 없이 짝만 맺음 |
| `hello-phone` | 폰 | `{ pairCode }` | 짝 확인. 틀리면 `error` 후 종료 |
| `phone-alert` | 폰 | `{ violation: { id, kind, type, message, startedAt, ts, durationMs, detail? } }` (시각은 epoch ms). 폰이 직접 아는 알림(감독 화면을 벗어남)만 | **저장하지 않고** 사진 없이 PC 로 전달. PC 가 자기 아웃박스에 넣어 §1-7 로 저장 |
| `phone-status` | 폰 | `{ status: { sending, bytesSent, relay? } }` 1초마다. `sending`: 책상 스캔을 마치고 영상만 보내는 중. `relay`: 폰 쪽 릴레이 재연결 횟수·마지막 닫힘·타이머 최대 지연(끊김 진단용) | `sending` 이 켜진 뒤부터 응답 없음을 감시. 마지막 수신 시각 갱신, PC 로 전달 |
| `heartbeat` | 폰 | `{}` 1초마다. 웹 워커가 메인 스레드와 무관하게 보낸다 | 수신만으로 마지막 수신 시각을 갱신 (메인 스레드가 추론·인코딩으로 바빠도 연결이 살아 있음을 알림) |
| `rtc` | PC·폰 | `{ signal }` — §2-5 | 형식 검사 후 **반대편으로 그대로 전달** (영상은 서버를 지나지 않음) |

### 2-3. 서버 → 클라이언트
| type | 받는 쪽 | 내용 |
|---|---|---|
| `paired` | PC | `{ pairCode, phoneUrl }` |
| `phone-joined` | 폰 | `{}` |
| `peer` | PC | `{ phone: "connected" \| "disconnected" \| "stale" }` |
| `violation` | PC | **서버가 직접 만든** 이벤트(휴대폰 연결 끊김·응답 없음). 서버가 이미 저장했으니 PC 는 보여 주기만 한다 |
| `phone-alert` | PC | 폰이 보낸 알림 (사진 없이). PC 가 저장한다 |
| `phone-status` | PC | 폰이 보낸 그대로 |
| `rtc` | PC·폰 | 상대가 보낸 `{ signal }` 그대로 |
| `error` | 둘 다 | `{ message }` |

### 2-4. 서버가 직접 만드는 이벤트
- 폰 연결이 끊김 → `PHONE_DISCONNECTED`
- 폰이 영상을 보내는 중(`sending=true`)인데 **15초** 동안 아무 메시지가 없음 → `peer: stale` + `PHONE_DISCONNECTED` (`PHONE_STALE_MS`, 개발 릴레이 `server/phoneStale.ts`). 처음에는 6초였으나, 아이폰 CPU 추론이 메인 스레드를 8~20초 잡아 연결이 멀쩡한데도 stale 이 반복돼 15초로 늘렸다. 실제 화면 꺼짐·앱 전환은 휴대폰 알림(`phone_hidden`)이 즉시 알린다
- 둘 다 응시자가 시작한 뒤에만 저장한다 (시작 전 점검 중 끊김은 기록 안 함)
- 사전 테스트 짝은 저장하지 않는다. 릴레이 진단 로그는 서버 PC 의 `%TEMP%\pair-relay.log` 에 남는다 (연결 번호·닫힘 코드·신호 간격)

### 2-5. 휴대폰 영상 (WebRTC 시그널링)
폰이 영상을 보내는 쪽(offer), PC 가 받는 쪽(answer)이다. 같은 와이파이가 아니어도 된다 (STUN, 막힌 망은 TURN).
```
PC  ── peer {phone:"connected"} 를 받으면 ── rtc {signal:{kind:"request"}} ─▶ 폰
폰  ── rtc {signal:{kind:"offer", sdp}} ────────────────────────────────▶ PC
PC  ── rtc {signal:{kind:"answer", sdp}} ───────────────────────────────▶ 폰
양쪽 ── rtc {signal:{kind:"candidate", candidate:{candidate,sdpMid,sdpMLineIndex,usernameFragment}}} ─▶ 상대
```
- `signal.kind` 는 `request | quality | torch | offer | answer | candidate` 만 허용한다. sdp 는 최대 32,000자, candidate 문자열은 최대 2,000자. 그 밖의 값은 버린다
  - `quality { mode: 'watch' | 'scan' }` (PC → 폰): 송신 화질 전환. 평소(`watch`)는 최대 1.2Mbps·15fps, 책상 스캔 동안(`scan`)만 최대 3.5Mbps 로 올려 작은 물체를 보이게 하고, 끝나면 되돌린다
  - `torch { on }` (PC → 폰): 조명이 어두울 때 휴대폰 손전등 요청 (안드로이드 크롬만 지원)
- 서버는 `rtc` 를 해석하지 않고 반대편(PC↔폰)으로만 넘긴다. 상대가 없으면 버린다
- 휴대폰은 책상 스캔부터 시험 중 감독까지 **전면 카메라(`user`)를 그대로** 쓴다(전·후면 전환 없음. 2026-12-02 프론트 `997353d`·`86fbd02` 기준; 후면으로 되돌렸다가 같은 날 다시 전면으로 두었다). PC 는 연결이 `failed` 가 되면 2초 뒤 `request` 를 다시 보낸다 (최대 3회)
- ICE 서버: 프론트 환경변수 `VITE_TURN_URL`(쉼표로 여러 개), `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`. 기본은 공개 STUN 만 쓴다. 학교·회사 망까지 지원하려면 TURN 이 필요하다
- 다른 네트워크의 폰이 붙으려면 `phoneUrl` 이 공인 HTTPS 주소여야 한다. 개발 릴레이는 `PAIR_PUBLIC_ORIGIN` 환경변수로 지정한다

> 개발용 릴레이: pAIr-front `frontend/server/proctorRelay.ts` (Vite 개발 서버 플러그인). 위 규칙을 구현했고, **서버가 만드는 이벤트(`PHONE_DISCONNECTED`)만** 백엔드 1-7 로 저장한다. 운영 릴레이(Spring WebSocket `/ws/proctor`)는 휴대폰 프레임 중계(§7-1)와 감독관 영상 시그널링(§6-11, 2026-11-24)을 구현했다. `pAIr-front/scripts/dev-all.mjs` 가 터널·백엔드·프론트를 함께 띄운다.

---

## 3. 기업 콘솔 API (콘솔 화면이 `frontend/src/consoleApi.ts` 로 부른다)

**인증·회사 분리.** 모든 콘솔 API 는 로그인한 사용자(`CurrentUser`)를 받는다. 지금은 목업 로그인이 헤더로 보낸다:
`X-Pair-User-Id`, `X-Pair-Role`(MANAGER·PROCTOR·ADMIN), `X-Pair-Company-Id`(기업 회원만). 백엔드 `pair.auth.mode=header`(개발용).
팀원 1 이 Spring Security 를 붙이면 `CurrentUserResolver` 구현만 바꾸고 API 는 그대로 둔다.

| 상황 | 응답 |
|---|---|
| 로그인 정보 없음·형식 틀림 | 401 |
| 역할이 안 됨 (감독관이 회차 관리·결과, 응시자가 콘솔) | 403 |
| 다른 회사 회차 | 404 (있는지도 알리지 않음) |

MANAGER: 자기 회사 회차 관리·대상자·결과·감독. PROCTOR: 자기 회사 회차 보기·이벤트·사진·판정. ADMIN: 모든 회사, 회차를 만들 때 `companyId` 를 넣는다. 기업 회원이 보낸 `companyId` 는 무시하고 로그인한 회사로 저장한다.


| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/console/sessions` | 내 회사 회차 목록 + 인원 집계·미확인 이벤트 수(`unreviewedEvents`). 관리자는 `?companyId=` 로 좁히고 없으면 전체 (취소한 회차는 `phase=CANCELED`, `canceledAt`) |
| POST | `/api/console/sessions` | 회차 생성 `{companyId, title, startsAt, endsAt, proctoring, taskIds[]}` |
| GET·PUT | `/api/console/sessions/{id}` | 상세 · 수정(시작 전만, 시간·과제·이름이 바뀌면 대상자에게 변경 안내 메일) |
| POST | `/api/console/sessions/{id}/rescue` | 종료된 회차에서 채점 단계에 가지 못한 응시(풀이 중·후속 질문 단계)를 다시 채점으로 넘김. 관리자·매니저만, 종료된 회차만. `{pending, failed}` 를 돌려줌. 이미 채점 단계인 응시는 건드리지 않아 여러 번 불러도 안전. 채점에 AI 호출 비용이 듦 |
| POST | `/api/console/sessions/{id}/cancel` | 취소(시작 전만). **지우지 않고** `canceled_at` 을 남기고 대상자에게 취소 안내 메일 |
| POST | `/api/console/sessions/{id}/participants` | 대상자 추가 `{participants:[{name,email}]}` → `{added, rejected:[{line,name,email,reason}]}` |
| POST | `/api/console/sessions/{id}/participants/csv?dryRun=` | 대상자 파일(**.csv 또는 .xlsx**, 2MB, 최대 1,000명) 업로드. 첫 행 `이름,이메일`. CSV 는 UTF-8(BOM 가능)·MS949 모두 읽음. `dryRun=true` 면 저장 없이 미리 보기(`added` = 등록될 인원). 저장하면 원본을 `participant-csv/{회차}/{업로드 ms}.csv` 에 보관(`participants_csv_key`). 틀린 행 하나 때문에 전체를 거절하지 않음 |
| GET | `/api/console/sessions/participants-template.csv` | 대상자 CSV 양식 내려받기 |
| GET | `/api/console/sessions/participants-template.xlsx` | 꾸민 엑셀 양식 (기본 양식) |
| DELETE | `/api/console/sessions/{id}/participants/{pid}` | 명단에서 빼기 (시작 전 회차, 입장 전 대상자만) |
| POST | `/api/console/sessions/{id}/participants/{pid}/invite` | 초대 메일 다시 보내기 (**새 토큰 발급, 이전 링크 무효**) |
| GET | `/api/console/sessions/{id}/events` | 회차 전체 감독 이벤트 (시간순, `participantId` 포함). 콘솔이 대상자마다 따로 부르지 않게 |
| GET | `/api/console/sessions/{id}/participants/{pid}/events` | 대상자 한 명의 감독 이벤트 (판정 포함) |
| PUT | `/api/console/sessions/{id}/events/{eid}/review` | 담당자 판정 `{review: "OK"\|"SUSPECT"\|null, note}`. `null` 이면 판정을 지움. 판정자(`reviewedBy`)는 로그인한 사람. **카메라 이벤트(`PC_CAM`·`PHONE_CAM`)만 판정한다(2026-11-24).** 브라우저(`BROWSER`)·화면 공유(`SCREEN`) 이벤트는 400("판정하지 않고 기록만 봅니다"). 이들은 응시자에게 경고만 보이고 콘솔에는 이력(시각)만 남는다 |
| GET | `/api/console/sessions/{id}/events/{eid}/snapshot` | 사진 (image/jpeg, no-store) |
| GET | `/api/console/sessions/{id}/results` | 순위·분포·역량별 평균·상하위 비교·감독 합계·지표 |
| GET | `/api/console/sessions/{id}/env-check-failures` | **점검 미통과 입장자** 목록(2026-11-24). 입장했고(`enteredAt`) 동의와 함께 저장된 점검 결과(`pc.items`·`phone.items`)에 `status=fail` 항목이 있는 응시자만: `[{participantId, name, email, enteredAt, checkedAt, failed:[{id,label,detail}], noticeSent}]`. `channel` 은 `WEBCAM`(점검 JSON 의 `pc` 항목)·`PHONE`(`phone` 항목)으로 실패 항목이 어느 채널인지 알려 준다(2026-12-02, 백엔드 `871fd37`, `Channel` enum 한 곳에서 대응; 프론트 `e1748cc` 가 항목 앞에 표시하고 `channel` 이 없는 옛 서버는 표시 없이 나온다). `noticeSent` 는 안내 메시지를 한 번이라도 보냈는지. 입장하지 않았거나 실패가 없거나 점검 JSON 모양이 달라 읽을 수 없으면 제외한다(오류 없이 빈 목록). 감독관도 볼 수 있다 |
| GET | `/api/console/sessions/{id}/participants/{pid}/env-check` | 환경 점검 결과 `{source: LIVE\|SAVED, updatedAt, result}`. 진행 상태(`env_check_progress`)와 저장된 결과 중 **더 최근 것**, 둘 다 없으면 204. 감독관도 볼 수 있다 |
| POST | `/api/console/sessions/{id}/participants/{pid}/notices` | 응시자에게 안내 메시지 `{message}`(최대 500자, 일방향). 시험 전·중에만, **취소·종료된 회차는 400**. 감독관도 보낼 수 있다 |
| GET | `/api/console/sessions/{id}/participants/{pid}/notices` | 보낸 안내와 읽음 여부 `[{id, message, sentAt, readAt}]` |
| GET | `/api/console/sessions/{id}/results.csv` | CSV (UTF-8 BOM, 수식 주입 방지) |
| GET | `/api/console/sessions/{id}/results.xlsx` | 엑셀 결과 (관리자·매니저) |

### 3-1. 관리자 과제 콘솔

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/console/tasks` | 관리자: 모든 과제와 상태·용도. 매니저: 공개(OPEN)한 실전(LIVE) 과제만 (회차 만들 때 고르는 목록) |
| GET | `/api/console/tasks/{taskId}` | 과제 정의 + 상태 (관리자) |
| POST | `/api/console/tasks/{taskId}/publish` · `/hide` | 공개(HIDDEN → OPEN) · 숨기기 (관리자). 처음 공개한 시각(`publishedAt`)은 남는다 |
| PATCH | `/api/console/tasks/{taskId}/usage` | 검수 전(HIDDEN) 원본 과제의 용도(SELF/LIVE) 바꾸기. 공개한 과제·실전 복사본은 409 |
| GET | `/api/console/tasks/{taskId}/files` · `/questions` | 검수용: 모든 파일(숨은 파일 포함), 문항과 정답·근거 (관리자) |
| GET | `/api/console/tasks/{taskId}/materials` · `/materials/file` · `/materials/pages` | 검수용 PDF 자료 목록·원본·페이지 텍스트 (관리자) |

회차에는 **OPEN + LIVE 과제만** 걸 수 있다 (만들기·수정 모두 400). 과제 정의와 공개 상태는 DB(`tasks.status`, `tasks.usage`)에 있다. 이전에 쓰던 `task_publications` 표와 파일 기반 과제는 없어졌다. 이 API 의 구현은 `com.pair.taskconsole` 패키지다.

---

## 4. 서버 쪽 필수 동작

| 동작 | 규칙 |
|---|---|
| 동시 시작 | 시작 가능 여부는 서버 시각으로만. 프론트 시계는 믿지 않는다 |
| 자동 제출 | 2초 주기 스케줄러가 `ends_at ≤ 지금` 이고 안 닫힌 회차를 찾아, 시작했고 미제출인 응시자를 전원 제출(`submit_kind=AUTO`). 회차마다 트랜잭션 분리, 두 번 돌아도 안전. 서버가 여러 대면 ShedLock 필요 |
| 종료 시 마무리 | 직접 제출해 후속 질문 단계에 있던 응시도 포함해, 시작한 응시자의 응시를 끝까지 넘긴다: 풀이 중이면 제출하고, 후속 질문 단계면 **빈 답으로 마무리해 채점 큐에 올린다**(안 하면 채점이 시작되지 않음). 이미 채점 단계인 응시는 건드리지 않는다 |
| 마무리 실패 재시도 | 채점으로 못 넘긴 응시가 있으면 회차를 닫지 않고 2초, 4초, 8초, 16초(최대 30초) 간격으로 다시 시도한다. 5번 실패하면 포기하고 닫으며 오류 로그를 남긴다. 재시도 상태는 서버 메모리에만 있다. 포기한 응시는 콘솔의 `rescue` 로 다시 넘긴다 |
| 지연 지표 | `closed_at - ends_at` 을 결과 API `metrics.autoSubmitLagMs` 로 |
| 사진 삭제 | 1시간 주기로 **회차 종료 7일**이 지난 감독 사진을 삭제 (환경 점검 사진은 V27 에서 없앴다) (`pair.exam.snapshot-retention-days`). **2026-11-23: 코드 기본값(`ExamProperties`)·`application.yml` 모두 30 → 7 로 바꿨다.** S3 수명 주기 규칙으로 대신해도 된다 (그때도 `snapshot_deleted_at`·`deleted_at` 은 남길 것). 삭제 기준은 연장 횟수를 반영한 값이고 증거 구간 사진도 함께 지운다 (§7-3) |
| 연결 유예 | 시작한 응시자의 시험 화면이 10초마다 `heartbeat`(§1-9)를 보낸다. 90초 넘게 끊겼다 돌아오면 `CONNECTION_LOST`, 마지막 신호 뒤 5분 안에 못 돌아오면 링크 만료와 `LINK_EXPIRED`. 30초 주기 점검이 돌아오지 않는 응시자도 만료시킨다 (이미 다 제출한 응시자는 제외) |
| 초대 메일 | 대상자 등록·다시 보내기 트랜잭션 **커밋 뒤** 비동기 발송. 토큰 원문은 메모리 이벤트로만 메일러에 넘긴다. 결과는 `invite_status` (PENDING/SENT/FAILED). 결과 기록은 두 컬럼만 바꾸는 UPDATE 로 한다 (그 사이 응시자가 시작한 기록을 덮어쓰지 않게). **입장 안내(2026-12-03):** 초대·일정 변경·하루 전 메일에 "시험 시작 30분 전까지 입장" 안내와 입장 가능 시각(시작 − 30분, 한국 시간)을 넣는다. 감독 없음(`proctoring=false`) / 감독·서버 추론 끔 / 감독·서버 추론(`proctoring && server_vision`: 감독 동의, 웹캠·휴대폰 보조 캠 연결, 환경 점검, 준비물) 세 가지 문구. 입장 API 는 시작 전이면 언제든 열려 있어 30분은 안내일 뿐 강제하지 않는다 |
| 하루 전 알림 | 5분 주기로 시작 24시간 안에 든 회차의 대상자에게 1번 (`reminded_at`). 초대 메일을 받은(SENT) 사람만, 시작 24시간 안에 초대된 사람은 건너뜀. 토큰 원문이 없으므로 링크 대신 "초대 메일의 링크" 안내 |
| 변경·취소 안내 | 수정·취소 트랜잭션 커밋 뒤 대상자 전원에게 비동기 발송 |
| 로그 | 초대 토큰이 경로에 들어가므로 접근 로그에서 가린다. 메일 주소도 로그에 남기지 않는다 |
| 브라우저 이벤트 | 감독 회차의 응시 화면은 탭·창 이탈, 마우스 이탈, 전체 화면 해제, **외부 붙여넣기(PASTE)** 를 1-7 로 함께 보낸다 (`source=BROWSER`, 사진 없음). 붙여넣기는 시험 화면 안에서 복사한 글이면 세지 않고, 20자 미만도 무시하며, 글 내용 대신 글자 수·줄 수·위치만 보낸다 |

## 5. 테이블

pAIr-back `backend/src/main/resources/db/migration/` 의 `V1__erd_schema.sql`(ERD 기준 전체), `V2__erd_changes.sql`(초대 상태·`closed_at`·사진 크기·`received_at`), `V11__connection_grace.sql`(연결 유예), `V14__env_scan_photos.sql`(환경 점검 사진, 이후 `V27__drop_env_scan_photos.sql` 로 제거) 참고:
`exam_sessions`, `exam_session_tasks`(+`task_usage`), `exam_participants`(+`last_seen_at`, `link_expired_at`), `proctor_consents`, `proctor_events`(+판정), `proctor_event_types`(코드표, `CONNECTION_LOST`·`LINK_EXPIRED` 포함), `env_check_progress`(`V19__env_check_notices.sql`), `proctor_notices`

> 2026-11-23 추가(§7-4): `proctor_event_frames`(V24, 증거 구간 사진)·`snapshot_retention_extensions`(V23, 보관 연장 이력). 이 절의 표에는 아직 넣지 않았다.
>
> 예전의 `participant_attempts`·`task_publications` 는 없어졌다. 응시(attempts)와 과제가 DB 로 옮겨져 `attempts.participant_id` 로 대상자와 응시를 잇는다. 시작·제출 시각은 응시에서 계산한다(`ParticipantProgress`).

---

## 6. 제안(미구현): 영상 이벤트 서버 재확인

> **상태: 제안 (2026-11-21 확인).** 백엔드는 아직 구현하지 않았다. `server_check` 컬럼·재확인 큐·콘솔 응답 필드 모두 없다. 프론트(콘솔 배지, `proctor/core/serverCheck.ts`)는 필드가 없어도 정상 동작하므로 백엔드가 준비되는 대로 켜면 된다. 근거: [실전시험-감독.md](../docs/intent/실전시험-감독.md) (4단계).

### 6-1. 배경과 확정 사항
- 분석은 응시자 PC가 한다(웹캠·휴대폰 영상 모두). 영상 속 이벤트(PC_CAM·PHONE_CAM)는 PC가 감지하면 **사진 1장**을 §1-7 로 보낸다. 서버는 그 사진을 모델로 한 번 더 확인해 결과를 이벤트에 붙인다.
- 서버가 사진에서 못 찾은 이벤트는 **버리지 않고 "서버 미확인(UNCONFIRMED)"으로 기록**한다 (사용자 확정). 콘솔은 미확인을 숨기지 않고 우선 표시한다.
- 목표 규모: 한 회차 300명 이상. 서버는 영상을 받지 않고 이벤트 사진만 받는다.

### 6-2. 현재 상태 (pAIr-back 확인 결과)
| 항목 | 지금 | 근거 |
|---|---|---|
| 이벤트 저장 | `POST /api/entry/{token}/proctor-events` 가 동기로 이벤트 저장 + 사진 업로드(`SnapshotStorage.put`) 후 `201` | `ExamEntryController`, `ProctorService.record` |
| 사진 규칙 | 카메라 이벤트만(브라우저 이벤트에 붙이면 400), JPEG 검증 | `SnapshotValidator`, `record` |
| `source` | 요청의 `source` 는 받기만 하고, 저장·응답의 출처는 **`type` 이 정한다** (`Type.source()`). `Source` 열거형은 `BROWSER·PC_CAM·PHONE_CAM` 뿐 | `ProctorEvent.Type/Source` |
| 서버 확인 필드 | 없음 (엔티티·DTO·콘솔 응답 모두) | `ProctorEvent`, `ExamDtos.ProctorEventView` |
| 재확인 처리·큐 | 없음 | — |
| 화면 공유 | 2026-11-24 구현: `SCREEN` 출처·세 유형(V25), 사진 없음 (§1-7) | pAIr-front `frontend/src/proctor/screen/screenContract.ts` |
| 분석 중단 감지 | 없음 (`PHONE_DISCONNECTED` 는 릴레이의 휴대폰 연결 감시) | §2-4 |

### 6-3. 제안 1: 서버 확인 상태 필드
`proctor_events` 에 컬럼 추가 (다음 Flyway 번호):

| 컬럼 | 타입 | 규칙 |
|---|---|---|
| `server_check` | `varchar(12) NULL` | `PENDING` · `CONFIRMED` · `UNCONFIRMED`. 재확인 대상이 아니면 **NULL** |
| `server_checked_at` | `timestamp NULL` | 재확인이 끝난 시각 (PENDING 일 때 NULL) |
| `server_check_detail` | `json NULL` | (선택) 모델이 본 것 `{ "model": "...", "found": ["person","cell phone"], "score": 0.82 }`. 오탐 분석용 |

- **재확인 대상**: `source` 가 `PC_CAM`·`PHONE_CAM` 이고, 사진이 붙어 있고, `type` 이 `PHONE_DISCONNECTED` 가 아닌 이벤트. 사진이 없거나 대상이 아니면 `NULL` 로 둔다 (PENDING 으로 두면 영원히 "확인 중"으로 보인다).
- **상태 전이**: 저장 시 `PENDING` → 비동기 재확인이 끝나면 `CONFIRMED`(모델이 같은 이벤트를 찾음) 또는 `UNCONFIRMED`(못 찾음). 한 번 정해지면 바뀌지 않는다. 같은 이벤트를 두 번 처리해도 결과가 같게(멱등) 한다.
- **재확인 실패(모델 오류·시간 초과·사진 삭제)**: 재시도 N회 뒤에도 안 되면 `UNCONFIRMED` + `server_check_detail.error` 로 마감한다. 사람이 봐야 한다는 뜻이라 안전한 쪽이다. 영원히 `PENDING` 으로 남기지 않는다 (예: 10분 넘은 PENDING 을 스케줄러가 `UNCONFIRMED` 로 마감).
- **`serverCheck` 는 판정이 아니다.** 담당자 판정(`review`)과 별개이며 자동 탈락 근거로 쓰지 않는다. `UNCONFIRMED` 는 "서버가 못 봤으니 사람이 확인하라"는 우선순위 표시다.

### 6-4. 제안 2: 비동기 재확인 (300명 동시 처리)
- `POST /proctor-events` 는 **지금처럼 저장하고 바로 `201`** 을 준다. 모델 호출을 이 요청 안에서 하지 않는다 (응시자 PC의 아웃박스가 이벤트를 하나씩 순서대로 보내므로, 응답이 느리면 뒤 이벤트가 밀린다).
- 저장 트랜잭션이 **커밋된 뒤** 재확인 작업을 큐에 넣는다 (`@TransactionalEventListener(AFTER_COMMIT)` 또는 outbox 테이블). 작업에는 `eventId` 만 담고, 사진은 `SnapshotStorage` 에서 읽는다.
- 워커는 결과를 `UPDATE ... SET server_check=?, server_checked_at=? WHERE id=? AND server_check='PENDING'` 로 쓴다 (멱등, 다른 컬럼을 덮어쓰지 않음. 그 사이 담당자 판정이 저장돼도 안전).
- 규모 가늠(가정, 측정 필요): 300명 × 이벤트 분당 1~3건이면 초당 5~15건, 몰릴 때(시험 시작 직후 등)는 몇 배. 모델 1건이 0.2~1초라면 워커 동시 처리 10~20개로 충분하다. 큐가 밀려도 `PENDING` 으로 보일 뿐 이벤트는 잃지 않는다.
- 사진 크기: 지금 프론트는 가로 320px JPEG(약 15~25KB)다. 서버 모델이 작은 물체(휴대폰·책)를 못 찾으면 해상도를 올려야 할 수 있다 (요청 최대 200KB). 모델 선택 뒤 같이 정한다.

### 6-5. 제안 3: 콘솔 응답 필드
`GET /api/console/sessions/{id}/events`, `.../participants/{pid}/events`, `PUT .../events/{eventId}/review` 의 `ProctorEventView` 에 두 필드를 **추가**한다 (기존 필드는 그대로). `server_check_detail` 은 노출하지 않거나 관리자에게만 보인다.

```json
{
  "id": 12, "participantId": 7, "type": "PHONE", "source": "PHONE_CAM",
  "startedAt": "2026-12-01T06:12:03.120Z", "durationMs": 2100, "confidence": 0.91,
  "detail": "{\"hands\":2,\"objects\":\"cell phone\"}",
  "snapshot": "ok", "snapshotBytes": 14203,
  "review": null, "reviewNote": null, "reviewedBy": null, "reviewedAt": null,
  "serverCheck": "UNCONFIRMED",
  "serverCheckedAt": "2026-12-01T06:12:05.480Z"
}
```
- 프론트 타입: `ProctorEventView.serverCheck?: 'PENDING'|'CONFIRMED'|'UNCONFIRMED'|null`, `serverCheckedAt?: string|null`. 필드가 없거나 `null` 이면 배지를 보여 주지 않는다. 모르는 값이 오면 배지 없이 무시한다.
- 콘솔은 폴링(`pollMs`)으로 목록을 다시 불러오므로 `PENDING → 확정` 은 다음 조회에 반영된다. 별도 푸시는 필요 없다.
- `POST /proctor-events` 응답도 같은 `ProctorEventView` 라 저장 직후엔 `PENDING`(대상이 아니면 `null`)이다. **요청 형식은 바꾸지 않는다.**

### 6-6. 제안 4: 화면 공유 사진 (`source=SCREEN`)
- `ProctorEvent.Source` 에 `SCREEN` 추가, `Type` 에 `SCREEN_STOPPED`(화면 공유 중단)·`SCREEN_PARTIAL`(전체 화면이 아닌 창·탭만 공유)을 `Source.SCREEN` 으로 추가. `type` 컬럼이 `varchar(20)` 이라 길이는 맞는다 (`SCREEN_STOPPED` 14자). `proctor_event_types` 코드표 행도 추가한다.
- 응시자 화면이 보내는 요청으로 받는다 (서버가 직접 만드는 유형이 아님). 사진은 선택이다 (중단 이벤트는 순간 화면이 없을 수 있다).
- **흐림 처리 위치**: 지금 프론트가 사진을 **보내기 전에 흐리게** 만든다 (`captureBlurred`).

| | 클라이언트에서 흐림 (현재) | 서버에서 흐림 |
|---|---|---|
| 개인정보 | 원본이 네트워크·서버에 한 번도 안 나간다 (가장 안전) | 원본이 서버를 거친다 |
| 변조 | 응시자가 흐림을 건너뛰고 글자가 읽히는 사진을 보낼 수 있다 | 서버가 강제할 수 있다 |
| 비용 | 서버 부하 없음 | 이미지 처리 부하 |

  **권고**: 클라이언트 흐림 유지(개인정보 최소화) + 서버는 형식·크기만 검사. 서버가 흐림 정도를 검증할 수 있으면(예: 고주파 성분 검사) 덧붙이되 필수는 아니다. 화면 사진은 **재확인(§6-3) 대상에서 제외**한다 (화면 내용 분석은 범위 밖).
- **결정(2026-11-24)**: 화면 공유 이벤트는 사진을 붙이지 않는다. 백엔드는 `SCREEN` 출처와 유형을 받는다(§1-7, V25). 위 "흐림 처리 위치" 논의는 사진을 다시 붙이기로 할 때만 필요하다.

### 6-7. 제안 5: 분석 중단 감지
응시자가 분석을 끄거나 막는 것을 탐지하기 위한 제안이다 (완전한 방어는 아님. 계획 문서 위험 (e)).
- PC가 "분석 동작 중" 신호를 주기적으로 보낸다. 새 API 보다 기존 `heartbeat`(10초, §1) 를 확장하는 쪽을 권고한다: 요청 본문에 선택 필드 `{ "analysis": { "pc": true, "phone": true } }` (감시 중인데 해당 채널 분석 루프가 도는지).
- 서버는 응시 중인 참가자의 신호가 일정 시간(예: 30초) 없거나 `false` 가 이어지면 이벤트를 남긴다. 새 `Type` 예: `ANALYSIS_STOPPED`(서버가 직접 만드는 유형이라 `CONNECTION_LOST` 처럼 요청으로는 받지 않음). 복구되면 기록을 닫는다.
- 프론트 구현은 이 계약이 정해진 뒤 한다 (지금은 보내지 않음).

### 6-8. 재확인 모델·인프라 선택지
| | 자체 큐 워커 (별도 서비스에서 ONNX/PyTorch 등) | 클라우드 비전 API (예: AWS Rekognition, Google Vision) |
|---|---|---|
| 정확도 | 모델을 고르고 튜닝할 수 있다. 책·휴대폰 같은 항목을 직접 맞춤 | 일반 물체·사람 탐지는 좋지만 시선·고개·자세 같은 항목은 직접 지원이 제한적이라 이벤트별로 확인 가능 범위가 다르다 |
| 비용 | 사진이 적어(초당 수~십수 건) CPU 로도 가능. 인스턴스 고정비 | 호출당 과금. 규모가 작으면 가장 싸다. 300명 한 회차 기준으로 가늠 필요 |
| 운영 부담 | 모델 배포·버전·스케일링을 우리가 맡는다 | 운영 거의 없음 |
| 개인정보 | 사진이 우리 인프라 안에만 머문다 | 응시자 얼굴 사진이 외부 서비스로 나간다 → 동의서·처리방침·리전 확인 필요 |
| 지연·안정성 | 우리가 통제 | 외부 장애·요율 제한 영향. 재시도·백오프 필요 |
| 시작 속도 | 느림 (모델 준비) | 빠름 (API 연동) |

- **권고(합의 필요)**: 1차는 **자체 큐 워커**로 응시자 PC와 다른 모델·설정을 써서 "사진 속 사람 수·휴대폰·책·화면"만 재확인한다 (대상이 이 종류로 제한되고, 얼굴 사진이 외부로 나가지 않는다). 시선·고개·자세 이벤트는 **서버 재확인 대상에서 제외**(NULL)하고 사람이 사진으로 보는 쪽이 현실적이다. 클라우드 API 는 정확도 비교용으로 병행 평가할 가치가 있다. 어느 쪽이든 재확인 모듈은 인터페이스(예: `ServerRechecker`) 뒤에 두면 바꿀 수 있다.
- **합의가 필요한 결정**: ① 재확인 대상 이벤트 종류 ② 모델·인프라 ③ 재시도 횟수·PENDING 마감 시간 ④ 사진 해상도 ⑤ 콘솔에서 `UNCONFIRMED` 를 정렬·집계하는 방식 (프론트는 우선 표시).

### 6-9. 프론트가 이미 한 것
- 타입·배지·우선순위 순수 함수: pAIr-front `frontend/src/proctor/core/serverCheck.ts` (테스트 `tests/proctor/serverCheck.test.ts`). 감독관 콘솔(`ProctorPanel`)이 영상 이벤트(PC_CAM·PHONE_CAM)에만 "서버 확인 중 / 서버 확인됨 / 서버 미확인" 배지를 붙이고 머리글에 "서버 미확인 N건"을 보여 준다. 브라우저·화면 공유 이벤트와 연결 끊김에는 붙이지 않는다.
- 전송: 응시자 PC가 영상 이벤트마다 사진을 §1-7 `snapshot` 으로 붙여 보낸다. 사진이 안 붙는 경우는 ① 휴대폰 화면 이탈(`PHONE_DISCONNECTED`, 사진이 의미 없음) ② 영상 프레임이 아직 없을 때 ③ 브라우저 저장소가 가득 차 저장 복사본에서 사진을 뺀 경우(서버가 거절·재시도 중 새로고침하면 사진 손실)다. 이런 이벤트는 §6-3 대로 `NULL` 로 둔다.

### 6-10. 구현 뒤 확인할 것
1. `POST /proctor-events` 가 여전히 즉시 `201` 이고 응시자 PC 아웃박스가 밀리지 않는가 (재확인 지연이 요청에 섞이지 않았는가).
2. 사진 있는 PC_CAM·PHONE_CAM 이벤트가 `PENDING` → `CONFIRMED`/`UNCONFIRMED` 로 바뀌고, 사진 없는 이벤트·브라우저 이벤트는 `null` 인가.
3. 모델이 죽거나 시간이 넘어도 `PENDING` 이 남지 않고 `UNCONFIRMED` 로 마감되는가.
4. 같은 이벤트를 두 번 처리해도 상태가 안 바뀌는가 (멱등).
5. 콘솔 응답에 `serverCheck`·`serverCheckedAt` 이 와서 배지가 보이고, 필드를 뺀 응답에서도 화면이 정상인가.
6. 300명 동시 부하(이벤트 폭주)에서 큐 적체·워커 처리 속도·비용 측정.
7. 정확도: 실제 휴대폰·책·두 사람 사진으로 `CONFIRMED`/`UNCONFIRMED` 비율과 오탐·미탐 확인.

### 6-11. 감독관 실시간 영상 시그널링 (5단계) — 구현했으나 사용 안 함
> **2026-11-24 저녁 결정: 실시간 영상 보기는 스위치로 껐다 (웹캠·화면 공유·휴대폰 3채널 모두 사용 안 함).** 응시자가 휴대폰 핫스팟이면 영상 연결(ICE)이 실패하는 경우가 확인됐고(STUN 만 있고 TURN 없음), 이벤트 기록과 사진 증거로 감독하기로 했다. 코드·서버 시그널링은 지우지 않았다. 프론트 `proctor/features.ts` 의 `LIVE_VIEW_ENABLED`(기본 `false`, `VITE_LIVE_VIEW_ENABLED=true` 로 켬)가 꺼져 있으면 콘솔 감독 패널에 "영상 보기"(`LiveWatch`)가 나오지 않는다. 백엔드는 `pair.exam.live-view-enabled`(기본 `false`, 환경변수 `PAIR_LIVE_VIEW_ENABLED=true`)가 꺼져 있으면 `watch` 에 `watch-state` `error` + "실시간 영상 보기는 지금 사용하지 않습니다…" 로 거절한다. PC 화면 공유도 사용하지 않는다. 아래 내용은 스위치를 켰을 때의 동작이다. 의도: [실전시험-감독.md](../docs/intent/실전시험-감독.md)
> **상태(2026-11-24): 운영 백엔드(Spring `/ws/proctor`)에도 구현했다. 아래 "운영 백엔드 구현(2026-11-24)" 참고. 개발 릴레이는 그대로 남아 있다.** 이전 상태: 프론트·개발 릴레이 구현 완료, 운영 백엔드 제안. 프론트(응시자 송신 `proctor/relay/viewerSender.ts`, 감독관 시청 `proctor/watch/`·`pages/console/LiveWatch.tsx`)와 개발 릴레이 임시 구현은 끝났다 (`tests/proctor/viewer.test.ts`, `watchRelay.test.ts`). 운영 백엔드는 같은 메시지를 Spring WebSocket(`/ws/proctor`)으로 구현하면 된다. 근거: [실전시험-감독.md](../docs/intent/실전시험-감독.md).

**원칙 (사용자 확정)**: 감독관이 그 응시자를 **열었을 때만** 휴대폰·웹캠·화면 공유 영상을 보낸다(상시 전송 없음). 감독관은 한 명씩만 본다. WebRTC P2P 로 충분하고 SFU 는 쓰지 않는다. **영상은 서버를 지나지 않고 저장하지 않는다** (서버는 시그널링만 넘긴다). 감독관이 안 보고 있어도 이벤트 감지·기록은 응시자 PC 가 계속한다.

**영상 경로**: 응시자 PC 가 감독관에게 직접 보낸다. 휴대폰 영상도 PC 가 이미 받은 스트림을 **그대로 다시 보낸다**(휴대폰이 감독관에게 직접 보내지 않는다 → 휴대폰 부하·전력 증가 없음, 휴대폰 연결 방식 변경 없음). 응시자 PC 는 감독관 1명 × 3채널 = 최대 3개 연결을 만들고, 채널별 상한 500kbps(화면은 400kbps, 4fps)로 묶는다.

| 방향 | type | 내용 | 서버 처리 |
|---|---|---|---|
| 감독관 → 서버 | `watch` | `{ sessionId, participantId }` | **권한 확인**, 그 응시자의 감독관 정원 확인, 응시자 PC 에 `viewer-request` ×3 |
| 감독관 → 서버 | `unwatch` | `{}` (연결이 끊겨도 같다) | 응시자 PC 에 `viewer-gone` |
| 서버 → 감독관 | `watch-state` | `{ state: "watching"\|"offline"\|"denied"\|"full"\|"error", message? }` | `offline`: 응시자 PC 가 연결돼 있지 않음 (다시 붙으면 `watching`) |
| 서버 → 응시자 PC | `viewer-request` | `{ viewer, channel: "phone"\|"webcam"\|"screen" }` | PC 는 그 채널의 영상 offer 를 보낸다 |
| 서버 → 응시자 PC | `viewer-gone` | `{ viewer }` | PC 는 그 감독관 전송을 모두 닫는다 |
| 감독관·PC 양쪽 | `view-rtc` | `{ channel, signal, viewer? }` signal: `offer`·`answer`·`candidate`·`request`(다시 보내 달라)·`unavailable`(그 채널은 보낼 영상 없음) | 형식 검사 후 **반대편으로 그대로 전달**. 감독관 → PC 는 서버가 `viewer` 를 붙이고, PC → 감독관은 PC 가 붙인 `viewer` 로 찾아 넘긴다 |

- `viewer` 는 서버가 감독관 연결마다 정하는 식별자(예: 연결 번호). 감독관 연결 하나는 한 응시자만 본다 (`watch` 를 다시 보내면 이전 대상을 닫는다).
- 응시자 PC 가 끊기면 서버는 보고 있던 감독관에게 `watch-state: offline` 을 보내고, PC 가 다시 붙으면 `watching` 과 `viewer-request` 를 다시 보낸다. 응시자 PC 는 릴레이가 끊기면 감독관 전송을 모두 닫는다.
- 신호 허용 값: `kind` 는 위 5개뿐, sdp 32,000자·candidate 2,000자 이하(§2-5와 같다). 감독관 경로로는 휴대폰 제어(`torch`·`quality`)가 통하지 않는다.
- **동시 시청 상한**: 응시자 1명당 `MAX_VIEWERS_PER_PARTICIPANT = 2` (프론트 `src/proctor/relay/watchRoom.ts` 한곳, 운영 백엔드도 같은 값으로 정원 초과 시 `watch-state: full`). 상한을 둔 이유는 응시자 PC 가 감독관마다 영상을 따로 인코딩하기 때문이다.

**백엔드가 해야 할 것 (권한)**
- `watch` 는 로그인한 감독관·매니저·관리자만, **자기 회사 회차의** 응시자만 열 수 있다 (콘솔 API 와 같은 규칙: 다른 회사 회차는 `denied`, 있는지도 알리지 않는다). WebSocket 연결의 로그인 정보(쿠키·Bearer 토큰)로 확인한다.
- 회차 `proctoring=true` 이고 진행 중(`LIVE`)이며 응시자가 입장했고 제출 전일 때만 연다.
- `sessionId + participantId` ↔ 응시자 PC 연결(입장 토큰)은 서버가 DB 로 안다. 콘솔은 입장 토큰을 모른다.
- 감독관이 열고 닫은 사실(누가, 누구를, 언제부터 언제까지)을 감사용으로 남기는 것을 권장한다 (영상은 저장하지 않지만 열람 기록은 남긴다).
- 응시자에게는 감독관이 보고 있다는 사실을 알린다 (프론트가 화면 공유 동의 문구에 안내를 넣었다. 보고 있는 감독관 수는 응시자 PC 가 안다).

**운영 백엔드 구현(2026-11-24, 서버 1대·TURN 없음 기준)** — 의도: [../docs/intent/실전시험-감독.md](../docs/intent/실전시험-감독.md)
- 위 표의 메시지를 `ProctorRelayService` 가 그대로 처리한다. 감독관은 `hello` 없이 `watch` 로 붙는다(첫 `watch` 가 hello 를 대신하고 그 연결은 감독관 연결이 된다).
- **로그인 확인**: 브라우저 WebSocket 은 연결할 때 헤더를 못 붙이므로 프론트가 `watch` 의 `auth` 에 로그인 헤더(`Authorization: Bearer …`)를 실어 보낸다. 서버는 REST 와 같은 규칙으로 확인한다(`WebSocketUserResolver`: 기본 bearer 는 액세스 토큰 검증, 개발용 `pair.auth.mode=header` 는 `X-Pair-*`). 허용한 키(`authorization`, `x-pair-*`)만 읽고 값은 4,096자 이하 문자열만 받는다. 토큰은 로그에 남기지 않는다.
- **권한·회차 상태**(`ViewerAccessService`): 로그인 없음·응시자 계정·다른 회사 회차·없는 응시자·다른 회차 번호 → `denied`. 감독을 안 쓰는 회차·취소·종료·제출한 응시자 → `error`(한국어 사유). 시작 전·아직 입장 전 → `offline`(프론트가 5초마다 다시 열어 본다). 진행 중이고 입장했고 제출 전이면 열린다.
- **응시자 PC 찾기**: PC 가 `hello-pc` 로 붙을 때 입장 토큰으로 (회차, 대상자) 를 알아 짝에 붙여 둔다(`RelayAuthService.identify`). 감독관은 (회차, 대상자) 로 찾는다. 연습(사전 테스트) 짝에는 응시자 번호가 없어 열 수 없다. PC 가 한 번도 붙지 않았으면 `offline`.
- **정원**: 응시자 1명당 동시에 `MAX_VIEWERS_PER_PARTICIPANT = 2`(프론트 `watchRoom.ts` 와 같은 값). 넘으면 `watch-state: full`, 한 명이 나가면 다시 들어올 수 있다.
- **전달 규칙**: `view-rtc` 는 형식을 검사한 뒤 알려진 필드만 새로 만들어 넘긴다(`ViewSignalService`). 감독관은 `answer`·`candidate`·`request`, 응시자 PC 는 `offer`·`candidate`·`unavailable` 만 보낼 수 있다(그 밖의 종류·모르는 채널은 버린다). sdp 32,000자·candidate 2,000자 이하. 응시자 PC 가 보낸 신호는 `viewer` 번호의 감독관에게만 가고, 그 짝을 보는 감독관이 아니면 아무에게도 가지 않는다(다른 응시자로 새지 않는다).
- **PC 재접속**: PC 가 끊기면 보고 있던 감독관에게 `offline`, 다시 붙으면 `watching` 과 `viewer-request` ×3 을 다시 보낸다. 감독관이 닫거나 끊기면 PC 에 `viewer-gone`.
- **상한(임시값, 실측 전)**: PC·감독관 연결의 텍스트 메시지 40,000바이트(sdp 때문에 컨테이너 기본 8KB 에서 키운다, 그 밖의 연결은 4,096바이트), 연결 하나당 시그널링 초당 60개(넘는 것은 버리고 초당 300개 넘게 초과하면 연결을 끊음), 감독관 연결의 `watch` 최소 간격 500ms(권한 확인이 DB 를 읽는다).
- **열람 기록**: 열고 닫을 때 서버 로그에 감독관 번호·회차·응시자·시청 번호·시청 시간(초)을 남긴다. DB 테이블은 만들지 않았다(감사용 저장이 필요해지면 추가). 영상은 서버를 지나지 않고 저장하지 않는다.
- **한계**: 짝·시청 정보는 서버 메모리에만 있다(서버 1대 기준, 여러 대면 공용 전달 통로가 필요). TURN 이 없어 직접 연결이 안 되는 네트워크에서는 채널이 `failed` 가 되고 콘솔에 "영상 연결 안 됨"으로 표시한다. 개발 PC 두 대로 연결을 확인했다(2026-11-24, 개발 서버 `PAIR_RELAY=backend`): 같은 와이파이(`host`↔`host`)와, 터널로 다른 인터넷에 둔 경우 모두 TURN 없이 공개 STUN 의 `srflx`↔`srflx` 로 화면 공유 영상이 연결됐다. 응시자를 휴대폰 핫스팟에 둔 반대 방향도 연결됐다(사용자 확인). 두 가지 조합의 결과라 회사·학교 방화벽·일부 통신사 망은 미확인이고, 웹캠 채널과 정원·재접속·권한 거절 시나리오도 아직 확인하지 않았다.

**개발 릴레이의 임시 방식 (운영에서 쓰지 말 것)**: 개발 릴레이(`frontend/server/proctorRelay.ts`)는 감독관이 `watch` 에 실어 보낸 로그인 헤더(`X-Pair-*`, `Authorization`)로 백엔드 `GET /api/console/sessions/{id}` 를 불러 권한을 확인하고(401·403·404 → `denied`), 응답의 참가자 이메일·회차 이름이 같은 응시자 PC 연결을 그 응시자로 본다. 운영 백엔드는 이 우회가 필요 없다. 로그인 헤더를 메시지에 싣는 것도 개발 전용이다.

**구현 뒤 확인할 것**
1. 다른 회사 감독관·응시자 본인·로그인 없음이 `watch` 하면 `denied` 이고 응시자 PC 에 `viewer-request` 가 가지 않는가.
2. 감독관이 `unwatch` 하거나 연결이 끊기면(탭 닫기·네트워크 끊김) 응시자 PC 에 `viewer-gone` 이 가서 전송이 멈추는가.
3. 응시자 1명에 3번째 감독관이 `full` 을 받는가, 한 명이 나가면 다시 들어올 수 있는가.
4. 응시자 PC 재접속 시 감독관이 `offline` → `watching` 으로 돌아오는가.
5. 300명 회차에서 `view-rtc` 가 응시자 PC·감독관 사이에만 가고 다른 응시자에게 새지 않는가 (감독관 연결의 대상 고정 확인).
6. 서버·DB 어디에도 영상이 남지 않는가 (TURN 을 쓰면 중계만 하고 저장하지 않는다).
7. 열람 기록을 남기는 경우 열기·닫기 시각이 맞는가.

---

## 7. 이벤트 증거 구간 · 보관 연장 (구현됨) · 휴대폰 프레임 중계 (구현됐으나 사용 안 함)

> **정책 (2026-11-24):** §7-1 휴대폰 프레임 중계는 구현돼 있으나 **사용 안 함**이다. §7-2 증거 구간은 **웹캠 사진만** 쓴다(휴대폰 12장은 오지 않는다). §7-3 보관·연장은 그대로 쓴다.

> **상태 (2026-11-23):** 백엔드는 `develop` 에 들어갔고(V23·V24 마이그레이션, 운영 WebSocket 릴레이, 증거 구간·보관 연장 API), 프론트는 `main` 에 들어갔다. **실제 휴대폰·실제 카메라로 끝까지 확인한 것은 아직 없다**(자동 테스트·Playwright 시나리오만). 서버 상한 값은 **임시값(실측 전)** 이다. 의도(확정): [../docs/intent/실전시험-감독.md](../docs/intent/실전시험-감독.md), 실측 근거: [Worker_분리_설계.md](../기술검증%20및%20개선/상혁/Worker_분리_설계.md) 13·13-1장. 이 절은 백엔드 계약 변경 메모(`백엔드_API_계약_변경.md`)와 코드 기준이고, 처음 초안과 이름이 다른 곳은 아래에 표시했다.

```
응시자 휴대폰 ─(JPEG 프레임, binary)→ 서버(중계, 분석·저장 안 함) ─→ 응시자 PC(브라우저, 웹캠·휴대폰 분석 Worker 둘)
                                                                   └─(이벤트 + 앞뒤 구간 사진)→ 서버/파일 저장소 ─→ 감독관·매니저 콘솔(보기·확정/기각·보관 연장)
```

**하지 않는 것**: 연속 녹화, 영상 스트리밍(WebRTC)으로 휴대폰 보내기, 서버 추론, 휴대폰 분석, 새 알림 시스템(메일·푸시), 무제한 연장.

### 7-1. 휴대폰 JPEG 프레임 중계 (운영 WebSocket `/ws/proctor`) — 사용 안 함
- **연결**: PC → `{"type":"hello-pc","invite":"<입장토큰>"[,"practice":true]}` / 서버 → `{"type":"paired","pairCode","phoneUrl"}` + `{"type":"peer","phone":"connected|disconnected|stale"}`. `phoneUrl` = `pair.exam.entry-base-url` + `/proctor/phone?p=<pairCode>`. 입장 토큰이 틀리거나 감독을 안 쓰는 회차·종료 30분 후면 `{"type":"error"}` 후 닫는다. 연습(`practice`)은 키(`practice-` + 소문자 hex 42자)를 확인 없이 붙이고 기록하지 않는다.
- 휴대폰 → `{"type":"hello-phone","pairCode"}` / 서버 → `{"type":"phone-joined"}`.
- **프레임**: 휴대폰 → **binary JPEG**(최대 100KB, JPEG 시작 바이트 검사). 서버는 **최신 한 장만** PC 로 binary 로 넘기고, 느린 PC 면 이전 프레임을 버린다(대기열 없음). 장당 약 13~15KB 가 되도록 휴대폰이 기종별로 화질을 자동 조절하고(실측: 같은 설정에서 아이폰이 갤럭시의 1.6~1.8배), 변화가 없으면 건너뛰며(평균 변화량 약 0.04), 숨은 탭에서는 생존 신호를 멈춘다.
- **생존 신호·무신호**: 휴대폰 → `{"type":"heartbeat"}` 5초마다, `{"type":"phone-status","status":{...}}` (숫자·참거짓·64자 이하 문자열 필드만 PC 로 전달). **15초 무신호면 PC 에 `peer: stale`**.
- **서버 상한(임시값, `RelayLimits`, 실측 전; 정하는 방법은 §7-5)**: 전체 연결 1000, 휴대폰 300, 짝 1000, 연습 짝 100, 휴대폰 1대 초당 5프레임(넘는 프레임 폐기, 1초에 50개 넘으면 연결 끊음), 연결 후 10초 안에 hello 없으면 닫음, 소켓당 hello 1회, 연습 짝은 비면 60초 뒤 삭제. 거절 시 `{"type":"error","message":"지금은 연결이 많아…"}`. 짝은 서버 메모리에만 있고(서버 1대 기준), PC·휴대폰 둘 다 10분 없으면 짝을 지운다.
- **개발 릴레이(Vite `proctorRelay.ts`)와 다른 점**: 운영 중계에는 휴대폰↔PC 사이 WebRTC 시그널링(`rtc`)과 `phone-alert` 전달, 서버가 직접 PHONE_DISCONNECTED 이벤트를 저장하는 동작이 없다(감독관 영상용 `watch`·`view-rtc` 는 2026-11-24 에 운영에도 구현, §6-11). 휴대폰 끊김·stale 이벤트는 PC 가 `peer` 메시지를 받아 자기 이벤트 보관함(아웃박스)으로 올린다.
- **TURN 불필요**: 프레임이 WebSocket 으로 가므로 [휴대폰_보조캠_사용중단.md](../기술검증%20및%20개선/상혁/휴대폰_보조캠_사용중단.md) 의 TURN 조건이 사라진다. 대신 운영 릴레이(Spring WebSocket, `spring-boot-starter-websocket`)가 필수다.
- **화질 신호 결정(2026-11-23, 구현 필요)**: PC → 서버 → 휴대폰으로 `{"type":"quality","mode":"watch"|"scan"}` 를 전달한다. 서버는 PC 에서 온 이 메시지만 `mode` 두 값 검사 후 그대로 휴대폰에 넘긴다(그 밖의 값·휴대폰 쪽에서 온 것은 버림). 연결 직후 기본은 `watch`(낮은 화질), PC 가 책상 스캔을 시작할 때 `scan`, 끝나면 `watch`. 휴대폰은 받은 다음 프레임부터 적용한다. 운영 중계 `ProctorRelayService` 에 구현되어 있다(2026-11-24 코드 확인: PC 발 `quality` 만 받아 `watch`·`scan` 검사 뒤 휴대폰에 전달, 새로 붙은 휴대폰에는 현재 모드를 보낸다).
- **미구현**: 입장 토큰 재검증(연결 시점 1회만), 짝 코드 일회성.
- 규모 가늠(**실측 기반 추정**, 480×360·화질 0.5·2fps·휴대폰 1대): 갤럭시 약 0.21Mbps(시간당 약 97MB), 아이폰 약 0.35Mbps(약 158MB). 100대 동시 2시간 약 19~32GB(건너뛰기 없음, 한 방향)가 서버를 지나므로 대역폭·무료 한도는 **미정**.
- **응시자 PC 쪽(프론트 `main`)**: 휴대폰 분석(손·물체·밝기)을 웹캠 분석 Worker 와 **별도의 Worker** 로 돌리고 실패 시 메인으로 폴백한다. 환경 점검 성능 자가 측정에 휴대폰 분석 비용을 넣어 느린 PC 는 두 분석 간격을 함께 늘린다.

### 7-2. 이벤트 증거 구간 업로드·조회
- **무엇을 저장하나**: 이벤트 하나에 대해 **앞 8초 / 뒤 4초(시간 기준, 이벤트당 웹캠 최대 12장(휴대폰을 켜면 합계 24장))** 의 사진. 응시자 PC 가 웹캠 프레임을 **로컬 링 버퍼**에 두었다가 이벤트 후 **약 5초 뒤** 올린다(연속 업로드 없음). 파일은 파일 저장소(키 `exam-clips/{회차}/{이벤트}/{사진}.jpg`, S3·로컬 공통)에, DB 는 키·크기·시각만 둔다. **대상자당 증거가 붙은 이벤트는 최대 100건**.
- **업로드**: `POST /api/entry/{token}/proctor-events/{clientId}/clip`. 요청 `{frames:[{source:"PC_CAM", offsetMs:-8000..4000, image:"data:image/jpeg;base64,..."}]}` (1~12장, **웹캠(`PC_CAM`) 사진만** — 2026-11-24 부터 `PHONE_CAM` 은 400. 이미 저장된 예전 휴대폰 사진은 콘솔에서 "이전 기록"으로 계속 보인다). 응답 201, 본문 없음. 같은 (이벤트, source, offsetMs)는 한 장만 저장하고 재전송은 건너뛴다(멱등). 이벤트는 먼저 `proctor-events`(§1-7)로 `clientId` 와 함께 저장돼 있어야 한다(없으면 404). 카메라 이벤트만, 회차 종료 30분 뒤까지. (초안은 `/evidence`·`{eventId}` 였으나 구현은 `/clip`·`{clientId}`)
- **조회(콘솔)**

  | 메서드 | 경로 | 설명 |
  |---|---|---|
  | GET | `/api/console/sessions/{id}/events/{eventId}/clip` | `{eventId, status, availableAt, frames:[{id, source, offsetMs, sizeBytes, deleted}], startedAtMs, boxes, faces, shoulders}` 시간순. `status` = READY/PENDING/EXPIRED/NONE. **2026-12-02 추가**: `boxes`(물체 박스 `{recvMs,x0,y0,x1,y1,score}`, 좌표 0~1 비율, 최대 16), `faces`(얼굴 박스·`yaw`·`pitch`·`leftEar`·`rightEar`, 최대 48), `shoulders`(`{recvMs,cx,cy,width}`, 최대 16). `recvMs` 는 `startedAtMs + frames[].offsetMs` 와 같은 시계. 사진이 없거나 READY 가 아니면 빈 배열 |
  | GET | `/api/console/sessions/{id}/events/{eventId}/clip/{frameId}/image` | 사진(image/jpeg). 삭제됐으면 409 계열 오류 |
  | GET | `/api/console/sessions/{id}/clips` | `{ "이벤트번호": 장수 }` — 타임라인에서 증거 구간이 있는 이벤트를 표시하는 용도 |

  확정/기각은 **기존 판정 API**(`PUT .../events/{eventId}/review`, `OK`·`SUSPECT`)를 쓴다.
- **완료된 회차에서도 볼 수 있다**: 콘솔 이벤트 조회·판정·사진·구간 API 는 회차 종료 여부를 검사하지 않고 회사 권한(`ConsoleAccess.requireSession`)만 본다. 보관 기간이 지난 사진은 삭제 오류. 프론트 콘솔은 증거 구간 타임라인·삭제 예정 표시·연장 버튼을 추가했고(Playwright 시나리오 있음), 제출 전 응시자도 이벤트가 있으면 열 수 있다.
- 권한: 감독관(PROCTOR)·매니저(MANAGER)·관리자(ADMIN), 자기 회사 회차만(다른 회사는 404).
- **구간 규칙 결정(2026-11-23, 구현됨 — `EvidenceClipService`, 2026-11-24 확인)**: ① **합계 24장 = 채널별 최대 12장**(PC 웹캠 12 + 휴대폰 12. 지금은 웹캠 12장만 쓴다) ② 채널당 **1초 간격**(앞 8초 + 뒤 4초 = 12장이라 정확히 맞는다; 한쪽 채널만 있으면 그 채널만 12장) ③ 요청 본문 **최대 2MB**, 사진 한 장 **최대 100KB**(휴대폰 중계 한도와 같음) ④ 대상자당 증거가 붙은 이벤트 100건(이미 구현)은 §1-7 의 감독 사진 300장 규칙과 **따로 센다**(대표 사진 1장 + 증거 구간은 별개 한도). 최악의 경우 대상자 1명 약 100건 × 24장 × 20KB ≈ 48MB. 서버는 합계 24장, 채널별 12장, 같은 채널 1초 간격, 요청 본문(base64 문자 수 합) 2MB, 사진 한 장 100KB 를 검사한다.

### 7-3. 보관 기간 · 연장
- **기본**: 감독 사진·증거 구간 사진은 **회차 종료 7일 뒤 삭제**한다(`pair.exam.snapshot-retention-days` 코드 기본값·`application.yml` 모두 **7**로 바꿈). 연장 단위는 **회차 단위**다: 연장하면 그 회차의 감독 사진과 증거 구간 사진의 삭제 시각이 함께 늦춰진다.
- **삭제 예정 시각** = 회차 종료 + 7일 + 연장 횟수 × 7일. `exam_sessions` 에 컬럼을 두지 않고 연장 이력 테이블에서 계산한다(초안은 `evidence_delete_after` 컬럼). 삭제 배치(`purgeExpiredSnapshots`, 1시간 주기)가 연장을 반영하고 감독 사진과 증거 구간 사진을 함께 지운다.
- **연장 가능 시점**: 삭제 예정 **2일 전부터**(그 전은 400 "삭제 예정 2일 전부터…"). 감독관·매니저·관리자가 **7일씩, 최대 2번**(총 21일). 삭제 예정이 지났거나 3번째면 400. 이미 삭제된 사진은 되살릴 수 없다. 누가·언제·얼마나 연장했는지 이력을 남긴다.

  | 메서드 | 경로 | 설명 |
  |---|---|---|
  | GET | `/api/console/sessions/{sessionId}/retention` | `{expiresAt, extensionsUsed, maxExtensions(2), extensionDays(7), canExtend, history:[{seq, extendedBy, extendedAt, days, expiresBefore, expiresAfter}]}` |
  | POST | `/api/console/sessions/{sessionId}/retention/extend` | 7일 연장. 응답은 위와 같은 객체. 조건 위반은 400 + 한국어 `message` |

- 알림은 **콘솔 표시만**(메일·푸시 없음).
- **동의 문구(적용됨, `CONSENT_VERSION='v2'`)**: 사진은 시험 종료 7일 뒤 삭제하며, 기업 담당자는 삭제 2일 전부터 7일씩 최대 2번 보관을 연장할 수 있어 최대 21일까지 보관될 수 있다는 내용(프론트 `Entry.tsx`).
- **연장 대상 결정(2026-11-23, 구현됨 — `SnapshotRetentionService.extend`, 2026-11-24 확인)**: **종료(완료)된 회차만** 연장할 수 있다. 미시작·진행 중·취소된 회차는 400 "종료된 회차만 보관을 연장할 수 있습니다."(취소 회차는 사진이 거의 없고 진행 중은 아직 삭제 예정이 없다). 서버가 연장 요청 때 검사한다.

### 7-4. 테이블 (Flyway 적용됨)
- `proctor_event_frames` (V24): `frame_id`, `session_id`, `event_id`, `source`(PC_CAM/PHONE_CAM), `offset_ms`(-8000~4000), `storage_key`, `size_bytes`, `created_at`, `deleted_at`. UNIQUE(`event_id`, `source`, `offset_ms`). (초안 이름은 `proctor_evidence_frames`)
- `snapshot_retention_extensions` (V23): `extension_id`, `session_id`, `seq`(1~), `extended_by`(users), `extended_at`, `days`, `expires_before`, `expires_after`. UNIQUE(`session_id`, `seq`)로 최대 횟수를 지킨다. (초안 이름은 `retention_extensions`)
- 열 설명은 [테이블_정의서.md](../설계/erd/테이블_정의서.md) 의 같은 절. ERD 그림은 아직 갱신하지 않았다.

### 7-5. 아직 확인하지 못한 것 (실기기·운영 확인)과 정하는 방법
1. 실제 휴대폰(갤럭시·아이폰)에서 장당 크기가 13~15KB 에 맞는가, 변화 없는 구간에서 5초 생존 신호만 가는가, 서버가 오래된 프레임을 버리는가.
2. 코어가 적은 PC 에서 웹캠·휴대폰 Worker 둘이 동시에 돌 때 화면 끊김과 분석 속도(`tools/lowspec-bench` 에 휴대폰 Worker 를 추가해 두었으나 결과는 이 문서에 없다). **통과 기준(제안)**: 코어 1·2·4 제한에서 메인 스레드 막힘 5% 이하, 화면 30fps 이상, 두 분석 각각 초당 2회 이상. 못 미치면 분석 간격 자동 증가(구현됨)와 환경 점검 경고로 처리하고 입장은 막지 않는다.
3. **서버 상한 값 정하는 방법(결정)**: 임시값은 그대로 두고, 가짜 휴대폰 N대(프레임 15KB, 2fps)를 서버 1대에 붙이는 부하 시험으로 "서버 CPU 70% 이하, 중계 지연 p95 1초 이하, 프레임 폐기율 5% 이하"를 지키는 최대 N 을 찾은 뒤 그 **70%** 를 상한으로 한다. 시험 전에는 임시값 유지, 시험 결과는 이 절에 기록한다.
4. 앞 8초·뒤 4초 구간이 실제 시험에서 시간 기준으로 맞게 올라가고 재전송해도 중복되지 않는가(서버는 멱등으로 만들었다).
5. 운영 환경(S3, 서버 여러 대)에서 삭제 배치가 연장된 값을 따르는가. 짝이 서버 메모리라 서버가 여러 대면 같은 서버로 가야 한다.


---

## 8. 서버 추론 모드 (2026-11-25 설계 확정, 2026-11-30 구현·실기기 통과) — 스위치가 켜진 회차에서만

> **상태(2026-11-30):** 백엔드(`develop`)·프론트(`main`) 구현 병합을 진행 중이고, 로컬 백엔드 ↔ RunPod 연결과 테스트 회차 실기기(PC 웹캠 + 휴대폰) 응시를 통과했다. 모델 정확도(오탐·미탐, 규칙 기준값)는 확정하지 않았다. 아래 "ADMIN 만" 표기는 11-30 에 **매니저**로 바뀌었다(§8-5·§8-9). 의도: [서버-추론-감독.md](../docs/intent/서버-추론-감독.md), 전체 설계·계약 원문: [서버_추론_감독_설계.md](../설계/서버_추론_감독_설계.md) §3(프로토콜)·§6(저장). 이 절은 **프론트 ↔ 백엔드·콘솔이 쓰는 부분의 요약**이다. 필드·상태 코드가 다르면 설계 문서 §3·§6 이 기준이다.
> **적용 조건(셋 다 참):** 백엔드 `PAIR_SERVER_VISION_ENABLED=true` · 회차 `exam_sessions.server_vision=true`(회차를 만들고 고치는 매니저가 정함, 시작 전만 변경) · 회차 `proctoring=true`. 하나라도 거짓이면 §1~§7 의 지금 동작(PC 브라우저 분석, 7일 보관)이 **그대로**이고 이 절의 경로는 닫혀 있다. 기존 필드는 **추가만** 했고 제거·이름 변경은 없다.
> §0 의 개인정보 원칙("영상은 서버로 보내지 않는다", "사진 7일")은 **서버 추론이 꺼진 회차**의 규칙이다. 서버 추론 회차는 아래와 동의 문구 v3 가 적용된다.

### 8-1. 응시 화면 → 백엔드 (WebSocket `/ws/vision`)
- hello(`role: webcam|phone`) → `ready`(`mode: check|exam`, `rate`) 이후 JPEG(binary, 4바이트 `seq` + JPEG, 최대 100KB)를 보낸다. 휴대폰은 `paired` 로 받은 짝 코드로 연결. 서버는 `rate`(`fps`·`maxEdge`·`quality`)로 보낼 간격·크기를 지시한다(임시값: 웹캠 1fps·400px·0.55, 휴대폰 1fps·512px).
- 서버 → PC: `status`(`vision: up|down`, `phone: connected|disconnected|stale`), `peer`, `mode`, `check`(입장 점검 판정: `keyboard`·`mouse`·`leftHand`·`rightHand`·`desk` 불리언 + `hints` 코드 + `holdMs` + `passed`. **사진·영상 없음**).
- 닫기 코드: 4400 형식 · 4401 인증 · **4403** `VISION_DISABLED`(스위치 꺼짐)/`CONSENT_REQUIRED`(동의 v3 아님) · 4409 `REPLACED` · 4429 `RATE_LIMITED` · 4500 `INTERNAL`. 오류 형식은 설계 §3-1.
- 기존 `/ws/proctor`(§2·§7-1)는 그대로 남고 스위치 꺼진 회차가 쓴다.

### 8-2. 기존 응시자 API 의 추가 필드
| API | 변화 |
|---|---|
| `GET /api/entry/{invite}` (§1-2) | 응답에 `serverVision: boolean`(요구 여부) · `serverVisionReady: boolean`(추론 서버 준비 여부, 2026-12-03) · `consentVersionRequired: "v2"\|"v3"` 추가. 프론트는 이것으로 모드를 정한다 |
| `POST …/consent`·`enter`·`start` (§1-3~1-5) | 서버 추론 회차인데 추론 서버가 준비되지 않았으면 503 `VISION_SERVER_NOT_READY` (2026-12-03) |
| `POST …/consent` (§1-3) | 서버 추론 회차는 `consentVersion` 이 `v3` 가 아니면 400 `CONSENT_VERSION_MISMATCH` |
| `POST …/proctor-events` (§1-7) | 서버 추론 회차는 **카메라 유형을 받지 않는다**(400 `SERVER_VISION_ONLY`; 추론 서버가 만든다). **서버 추론을 끈 회차도 카메라 유형을 받지 않는다**(400 `BROWSER_ONLY`; 2026-12-02 — 끈 회차는 카메라·모델 분석 없이 브라우저 이벤트만 기록). 브라우저·화면 공유 유형은 그대로 |
| `POST …/proctor-events/{clientId}/clip` (§7-2) | 서버 추론 회차는 400 `SERVER_VISION_ONLY`(백엔드가 상시 저장분에서 승격) |
| `POST …/env-progress`·`consent` (§1-3·§1-10) | 입장 점검 JSON 에 `phone_keyboard` `phone_mouse` `phone_hand_left` `phone_hand_right` `phone_desk` 항목(`pass`/`fail`)을 넣는다. API 모양은 그대로 |

### 8-3. 새 이벤트 유형 (`proctor_event_types`, 설계 §7·§8·§10)
| type | source | 뜻 | 심각도(**제안**, D-7) |
|---|---|---|---|
| `HANDS_OUT` | PHONE_CAM | 두 손이 키보드·마우스 영역 밖에 7초 이상(끊김 3초 허용) | MEDIUM |
| `HAND_OUT_ONE` | PHONE_CAM | 한 손만 영역 밖에 10초 이상(다른 손은 영역 위) | LOW |
| `PHONE_MOVED` | PHONE_CAM | 휴대폰 거치대 위치가 기준에서 벗어남 | LOW |
| `TABLET` | PHONE_CAM | 태블릿 감지 | HIGH |
| `NOTE` | PHONE_CAM | 메모지·책 등 필기물 감지 | MEDIUM |
| `SMARTWATCH` | PHONE_CAM | 스마트워치 감지 | MEDIUM |
| `SUPERVISION_PAUSED` | **SERVER**(새 source) | AI 감독이 중단된 구간(추론 서버 장애 등). 백엔드가 만들고 `durationMs` 로 구간 길이를 갱신. `detail.reason`: `VISION_DOWN`·`NO_STATE`·`NO_CAPACITY` | LOW |

- 카메라 규칙(`NO_FACE` 등 기존 PC_CAM 유형)도 서버 추론 회차에서는 추론 서버가 만든다. 웹캠 이벤트는 `NO_FACE` `MULTI_FACE` `HEAD_TURN` `HEAD_DOWN` `TORSO_SHIFT` `TORSO_TURN` 6종이고 **`GAZE_AWAY` 는 서버 추론이 만들지 않는다**(2026-11-26 결정, 유형은 코드표에 남음). 손 3개 이상(`MANY_HANDS`)은 이벤트 유형으로 추가하지 않기로 확정(지표·로그만). 기존 `HAND_MISSING`·`PHONE`·`EXTRA_SCREEN`·`BOOK` 은 서버 추론에서 만들어지지 않는다(예전 기록은 계속 보임).
- `SUPERVISION_PAUSED` 는 판정 대상이 아니다: `PUT …/review` → 400 "판정하지 않고 기록만 봅니다"(§3). `snapshotMissing` 은 `null`.
- 추론 서버가 만든 이벤트(`clientId` 가 `v` + 16진수 32자)는 사진을 브라우저가 올리지 않으므로 `snapshotMissing` 을 채우지 않는다(2026-12-02, `UPLOAD_FAILED` 는 브라우저 이벤트에만 붙는다).
- 모르는 유형을 콘솔이 오류 없이 표시해야 한다(롤백 안전): 새 유형을 쓰기 **전에** 프론트·백엔드 방어 코드를 먼저 배포.

### 8-4. 추론 서버 → 백엔드 이벤트 콜백 (내부 API, 응시자·콘솔 인증 없음)
`POST /internal/vision/events` · 헤더 `X-Vision-Key-Id`·`X-Vision-Timestamp`(epoch 초, ±60초)·`X-Vision-Signature`(= hex HMAC-SHA256(비밀, `timestamp + "." + 본문`)). 본문 필드 `clientId`(결정적, 33자)·`sessionKey`·`type`·`source`·`startedAtMs`·`durationMs`·`confidence`·`detail`·`final`·`rulesVersion`. **사진은 붙이지 않는다.**

| 응답 | 뜻 · 재시도 |
|---|---|
| 201 `{id, duplicate:false}` / 200 `{id, duplicate:true, updated}` | 저장 / 같은 `clientId` 중복(새 `durationMs` 가 더 크면 갱신) |
| 400 `INVALID_EVENT` · 404 `UNKNOWN_SESSION_KEY` · 409 `SESSION_NOT_ACTIVE` · 413 · 422 `LIMIT_REACHED` | **재시도 안 함** |
| 401 `MISSING_SIGNATURE` · 403 `BAD_SIGNATURE`/`STALE_TIMESTAMP`/`UNKNOWN_KEY_ID` | 서명·시각 문제 |
| 429·5xx·연결 오류 | 1·2·4·8·16·30초 뒤 재시도(최대 10분), 같은 `clientId` |

**추론 서버 주소 등록 (2026-11-30 추가):** `POST /internal/vision/register` · 헤더와 서명은 위 이벤트 콜백과 같다(같은 비밀). 본문 `{"url": "https://<pod id>-<port>.proxy.runpod.net"}`.
- 백엔드 `PAIR_VISION_INFERENCE_REGISTRATION=true` 일 때만 열린다. 꺼져 있으면 404 `REGISTRATION_DISABLED`.
- 200 `{url, changed}`: 백엔드가 이 주소를 `PAIR_VISION_INFERENCE_URL` 보다 우선해 쓴다. 주소는 백엔드 메모리에만 있고, 추론 서버가 60초마다 다시 보낸다(백엔드 재시작 뒤 최대 60초 동안 추론 서버 "준비 안 됨"). 180초 동안 다시 오지 않으면 등록이 만료되어 설정값(`PAIR_VISION_INFERENCE_URL`, 비었으면 "준비 안 됨")으로 돌아간다.
- 400 `INVALID_URL`(RunPod 프록시 주소 형태가 아님) · 400 `INVALID_REGISTRATION`(본문을 못 읽음). 서명 오류는 위 표와 같다.
- 목적: RunPod Pod 를 새로 만들어 프록시 주소가 바뀌어도 백엔드 설정·재배포 없이 이어진다. 운영 nginx 는 `/internal/vision/events`·`/internal/vision/register` 두 경로만 백엔드로 넘긴다.

필드 규칙·추론 서버 REST(`/v1/sessions/{key}/start|mode|end`, `/healthz`, `/readyz`, `/metrics`, `/v1/admin/drain`)·`/v1/stream` 은 설계 §3-2~§3-5.

### 8-5. 콘솔 API 변화
| 메서드 | 경로 | 변화 |
|---|---|---|
| GET | `/api/console/sessions/{id}/events/{eventId}/clip` (§7-2) | 응답에 `status`(`READY`·`PENDING`·`EXPIRED`·`NONE`)·`availableAt` 추가. `PENDING` 이면 `frames:[]`(뒤 4초·마지막 묶음 저장 전, 조회하면 시각이 되면 그 자리에서 승격). 프레임 `source` 에 `PHONE_CAM` 이 나올 수 있다(D-23 확정: 휴대폰 사진 사후 열람). 사진 본문 `…/clip/{frameId}/image` 는 그대로 |
| GET·POST | `/api/console/sessions/{id}/retention`(+`/extend`) (§7-3) | 응답에 `baseDays`(서버 추론 3, 아니면 7)·`extendableFromDaysBefore`(서버 추론 1, 아니면 2 — 확정) 추가. `extensionDays`·`maxExtensions` 도 회차에 따라 다르다(서버 추론 3·2, 아니면 7·2 — 확정). **프론트는 상수를 쓰지 말고 응답 값을 쓴다.** 서버 추론 회차의 연장은 3일씩 |
| PUT | `/api/console/sessions/{id}` (§3) | 요청에 `serverVision`(선택) 추가. **회차를 고치는 매니저가 정하며(2026-11-30, 이전엔 ADMIN 만) 시작 전만**(시작 뒤에 보내면 400). 회차 생성은 계속 매니저만 |
| GET | `/api/console/sessions/{id}/participants/{pid}/stream?eventId=&channel=webcam\|phone&from=&limit=` | **새.** 감독 중단 이벤트 구간 안의 상시 저장 사진 목록 `{eventId, channel, from, to, frames:[{t, n}], next}`. `limit` 기본 120·최대 300. 구간 밖이면 403 `OUT_OF_ALLOWED_RANGE`, 보관 기간 지나면 410 `EXPIRED` |
| GET | `/api/console/sessions/{id}/participants/{pid}/stream/frame?eventId=&channel=&t=` | **새.** 사진 한 장(image/jpeg, no-store) |

- 두 새 API 는 감독관·매니저·관리자, 자기 회사 회차만(다른 회사 404). 열람마다 `proctor_stream_access_logs` 에 기록한다. 서버 추론이 아닌 회차는 404.
- 감독관은 상시 저장분 전체를 열람하지 못한다. 열람 범위는 이벤트 구간(`/clip`)과 감독 중단 구간(`/stream`)뿐이다.

### 8-6. 보관 기간 (서버 추론 회차)
| 대상 | 보관 | 연장 |
|---|---|---|
| 상시 저장분(웹캠·휴대폰 초당 1장, `exam-stream/…` 10초 묶음) | 시험 종료 후 **3일** | 없음(**가정**) |
| 이벤트 구간 사진·이벤트 대표 사진 | 시험 종료 후 **3일** | **3일 단위**, 최대 2번, 삭제 1일 전부터(확정 2026-11-26) |
| (서버 추론이 꺼진 회차, §7-3) | 7일 | 7일씩 최대 2번, 삭제 2일 전부터 — **변경 없음** |

삭제 배치(§4 "사진 삭제")는 서버 추론 회차의 기본일수·연장일수를 회차 플래그로 정하고 상시 저장 묶음도 함께 지운다.

### 8-7. 테이블
`exam_sessions.server_vision`, `exam_participants.vision_key`, `proctor_stream_packs`, `proctor_stream_access_logs`, `proctor_event_types` 새 행·`source=SERVER`. 열 설명은 [테이블_정의서.md](../설계/erd/테이블_정의서.md) §6 "서버 추론 감독".

### 8-9. 2026-11-30 변경과 확인
- **동의 저장 순서(§1-3)**: 서버 추론 회차는 동의 단계에서 `consent`(`v3`)를 **먼저** 저장하고 그 뒤에 `/ws/vision` 을 연다. 전에는 점검 뒤에 저장해 처음 입장이 4403 `CONSENT_REQUIRED` 로 막혔다.
- **휴대폰 점검 미통과(§1-3·§3 `env-check-failures`)**: 통과하지 못해도 저장하고 대기실에 입장할 수 있다. 서버가 점검 중 마지막 휴대폰 사진을 점검 사진 `PHONE_SETUP`(마이그레이션 V39)으로 남기고, 기업 감독관이 콘솔 '점검 미통과'에서 본다. 휴대폰이 아예 연결되지 않으면 입장할 수 없다.
- **권한**: `serverVision` 설정은 관리자 전용에서 회차를 만들고 고치는 매니저로 바뀌었다(§8-5).
- **확인**: 프록시 경유 `/healthz`·`/readyz`·WebSocket, 서명 콜백(틀린 서명 403·맞는 서명 통과), 테스트 회차 실기기 입장·QR·서버 연결 점검·사진 처리를 사용자가 통과 확인했다. **모델 정확도(오탐·미탐, 규칙 기준값)는 확정하지 않았다.** 설계 §18.
