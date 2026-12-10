# ERD

백엔드 Flyway 마이그레이션(`pAIr-back/backend/src/main/resources/db/migration`, V1~V64)의 외래키 기준입니다. 테이블이 70개 안팎이라 영역별로 나눠 그렸고, 컬럼은 생략하고 관계만 표시했습니다. 실선 끝의 `o{`는 "0개 이상", `|o`는 "0 또는 1"입니다.

| 영역 | 테이블 |
| --- | --- |
| [회사와 계정](#회사와-계정) | companies, users, 문의, 초대, 알림, 동의 |
| [크레딧](#크레딧) | credit_purchases, credit_ledger |
| [과제](#과제) | tasks, 파일, 문서 청크, 문항 |
| [응시](#응시) | attempts, 채팅, 체크포인트, 답안 |
| [채점](#채점) | rubric, prompt_versions, scorings, 판정 |
| [실전 시험과 감독](#실전-시험과-감독) | exam_sessions, 참가자, 감독 이벤트 |
| [랭킹과 기타](#랭킹과-기타) | 레이팅, 별, 신고, 에이전트 |

## 회사와 계정

```mermaid
erDiagram
  companies ||--o{ users : ""
  companies ||--o{ company_inquiries : ""
  users ||--o{ company_inquiries : "handled_by"
  company_inquiries ||--o{ company_inquiry_members : ""
  companies ||--o{ company_invites : ""
  users ||--o{ company_invites : "invited_by"
  companies ||--o{ company_account_events : ""
  users ||--o{ company_account_events : "actor/target"
  users ||--o{ auth_refresh_sessions : ""
  users ||--o{ notifications : ""
  users ||--o{ user_consents : ""
```

## 크레딧

```mermaid
erDiagram
  users ||--o{ credit_purchases : ""
  users ||--o{ credit_ledger : ""
  credit_purchases ||--o| credit_ledger : ""
  attempts ||--o{ credit_ledger : ""
  chat_turns ||--o| credit_ledger : ""
```

## 과제

```mermaid
erDiagram
  users ||--o{ tasks : "created_by"
  tasks ||--o{ tasks : "parent / base"
  tasks ||--o{ task_files : ""
  task_files ||--o{ document_pages : ""
  document_pages ||--o{ document_chunks : ""
  task_files ||--o{ document_chunks : ""
  tasks ||--o{ task_questions : ""
  task_questions ||--o{ question_choices : ""
  task_questions ||--o{ short_answer_keys : ""
  task_questions ||--o{ question_sources : ""
  task_files ||--o{ question_sources : ""
```

## 응시

```mermaid
erDiagram
  users ||--o{ attempts : ""
  tasks ||--o{ attempts : ""
  exam_participants ||--o{ attempts : "실전만"
  attempts ||--o{ attempt_files : ""
  attempts ||--o{ chat_turns : ""
  attempts ||--o{ attempt_events : ""
  attempts ||--o| attempt_reports : ""
  chat_turns ||--o{ chat_attachments : ""
  task_files ||--o{ chat_attachments : ""
  attempts ||--o{ checkpoints : ""
  checkpoints ||--o{ checkpoint_files : ""
  checkpoints ||--o{ checkpoints : "forked_from"
  attempts ||--o{ choice_answers : ""
  attempts ||--o{ text_answers : ""
  task_questions ||--o{ choice_answers : ""
  task_questions ||--o{ text_answers : ""
  question_choices ||--o{ choice_answers : ""
```

## 채점

```mermaid
erDiagram
  rubric_items ||--o{ rubric_checks : ""
  prompt_versions ||--o{ prompt_versions : "parent"
  prompt_versions ||--o{ prompt_check_hints : ""
  rubric_checks ||--o{ prompt_check_hints : ""
  attempts ||--o{ scorings : ""
  prompt_versions ||--o{ scorings : ""
  scorings ||--o{ scoring_batches : ""
  attempts ||--o{ scoring_batches : ""
  scorings ||--o{ judge_calls : ""
  scorings ||--o{ check_results : ""
  rubric_checks ||--o{ check_results : ""
  check_results ||--o{ judge_verdicts : ""
  judge_calls ||--o{ judge_verdicts : ""
  judge_verdicts ||--o{ verdict_evidences : ""
  scorings ||--o{ question_results : ""
  task_questions ||--o{ question_results : ""
```

## 실전 시험과 감독

```mermaid
erDiagram
  companies ||--o{ exam_sessions : ""
  users ||--o{ exam_sessions : "created_by"
  exam_sessions ||--o{ exam_session_tasks : ""
  tasks ||--o{ exam_session_tasks : ""
  exam_sessions ||--o{ exam_participants : ""
  exam_sessions ||--o| vision_server_requests : ""
  exam_sessions ||--o{ snapshot_retention_extensions : ""
  users ||--o{ snapshot_retention_extensions : "extended_by"
  exam_participants ||--o| proctor_consents : ""
  exam_participants ||--o| env_check_progress : ""
  exam_participants ||--o{ env_check_photos : ""
  exam_participants ||--o{ proctor_notices : ""
  exam_participants ||--o{ proctor_events : ""
  proctor_event_types ||--o{ proctor_events : "type"
  users ||--o{ proctor_events : "reviewed_by"
  proctor_events ||--o{ proctor_event_frames : ""
  exam_sessions ||--o{ proctor_event_frames : ""
  exam_sessions ||--o{ proctor_stream_packs : ""
  exam_participants ||--o{ proctor_stream_packs : ""
  exam_sessions ||--o{ proctor_stream_access_logs : ""
  exam_participants ||--o{ proctor_stream_access_logs : ""
  proctor_events ||--o{ proctor_stream_access_logs : ""
```

## 랭킹과 기타

```mermaid
erDiagram
  tasks ||--o| task_ratings : ""
  users ||--o| user_ratings : ""
  users ||--o{ season_results : ""
  users ||--o{ rating_events : ""
  tasks ||--o{ rating_events : ""
  attempts ||--o{ rating_events : ""
  users ||--o{ task_stars : ""
  tasks ||--o{ task_stars : ""
  attempts ||--o{ task_stars : ""
  users ||--o{ task_issue_reports : ""
  tasks ||--o{ task_issue_reports : ""
  agent_runs ||--o{ agent_steps : ""
```

## 관계선이 없는 테이블

외래키 없이 단독으로 쓰이는 테이블입니다.

| 테이블 | 용도 |
| --- | --- |
| `tier_cutoffs` | 티어 경계 점수 |
| `shedlock` | 스케줄러 분산 락 |
| `email_verifications` | 이메일 인증 코드 |
| `exam_audit_logs` | 실전 시험 설정 변경 기록(`session_id`, `participant_id`는 값만 저장) |
| `attempt_report_history` | 리포트 이력(`attempt_id`는 값만 저장) |
| `task_gen_jobs`, `task_gen_calls` | 과제 생성 작업과 호출 기록(`job_id`는 문자열) |
