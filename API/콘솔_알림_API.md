# 콘솔 알림 API

콘솔 상단바 종 모양 알림(앱 안 알림)이 쓰는 API다. 로그인한 사용자가 **본인 알림만** 보고 읽는다. 관리자·매니저·감독관이 모두 같은 경로를 쓴다.

> 구현: pAIr-back `domain/notification`(`NotificationController`, `NotificationService`), 표 `notifications`(마이그레이션 V58), 2026-12-03.
> 프런트: `ConsoleShell` 상단바의 `NotificationBell`, 30초마다 목록을 다시 읽는다.

## 호출

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/api/notifications` | 최근 알림 20개(최신순)와 전체 안 읽은 수 |
| POST | `/api/notifications/{id}/read` | 한 건 읽음. 이미 읽었어도 204. 204 본문 없음 |
| POST | `/api/notifications/read-all` | 내 안 읽은 알림 모두 읽음. 204 본문 없음 |

오류: 로그인 없음 401. `{id}` 가 없거나 **다른 사람의 알림이면 404** `NOTIFICATION_NOT_FOUND`(존재 여부를 알리지 않으려고 같은 응답).

## 응답 (GET)

```json
{
  "unreadCount": 3,
  "items": [
    {
      "id": 41, "type": "VISION_SERVER_READY",
      "title": "AI 감독 서버 준비 완료",
      "body": "'백엔드 실전' 회차의 AI 카메라 감독 서버가 준비되었습니다. 응시자는 시작 30분 전부터 입장할 수 있습니다.",
      "link": "/console/sessions/10",
      "createdAt": "2026-12-03T04:05:00Z", "readAt": null
    }
  ]
}
```

- `unreadCount` 는 목록 20개에 안 담긴 것까지 센 전체 안 읽은 수다.
- `link` 는 앱 안 경로(없을 수 있음). 프런트는 `/` 로 시작하는 경로만 이동한다.
- `type` 은 종류 구분용이다. 지금은 `VISION_SERVER_READY` 하나.

## 알림이 만들어지는 때: 추론 서버 준비

추론 서버가 준비됨(READY)이 되어 회차 생성자에게 준비 메일을 보내는 두 경로가 앱 알림도 만든다. 메일과 따로 처리해서, 알림 생성이 실패해도 메일 발송과 스케줄러는 멈추지 않는다(로그만 남김).

| 경로 | 받는 사람 | 중복 |
| --- | --- | --- |
| 스케줄러 자동 발송(`VisionServerRequestSchedulerService`) | 회차 회사의 매니저·감독관 전원 + 회차 생성자(중복 제거, 탈퇴자 제외) | 회차당 사용자별 한 번(`dedupe_key = vision-ready:{sessionId}`). 같은 요청에 자동 발송이 두 번 돌거나 메일 실패 뒤 다시 시도해도 새로 만들지 않는다 |
| 관리자 `POST /api/admin/vision-server/requests/{sessionId}/notify` | 위와 같음 | 키 없이 매번 새 알림(다시 알리기) |

내용: 제목 "AI 감독 서버 준비 완료", 본문 "'{회차 제목}' 회차의 AI 카메라 감독 서버가 준비되었습니다. 응시자는 시작 30분 전부터 입장할 수 있습니다.", 링크 `/console/sessions/{id}`.

## 표 `notifications`

| 열 | 설명 |
| --- | --- |
| `notification_id` | PK |
| `user_id` | 받는 사람(`users.user_id`, 탈퇴로 지워지면 함께 삭제) |
| `type`, `title`, `body`, `link` | 종류, 제목(100자), 본문(500자), 이동 경로(200자, 선택) |
| `dedupe_key` | 비어 있지 않으면 `(user_id, dedupe_key)` 유일(부분 유일 인덱스). 비어 있으면 매번 새로 만든다 |
| `created_at`, `read_at` | 만든 시각, 읽은 시각(비어 있으면 안 읽음) |
