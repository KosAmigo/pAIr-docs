# AI 에이전트와 도구 정리 (12-10)

에이전트는 모두 같은 틀(`AgentRunnerService`)로 돈다. 정의는 `resources/agent/*.md`, 실행 기록은 `agent_runs`, `agent_steps`. 아래 수치는 운영 DB 기록(12-10까지).

## 1. 에이전트 목록

| 종류 | 정의 | 쓰는 곳 | 모델 | 상태 | 도구 | 실행 수 |
| --- | --- | --- | --- | --- | --- | --- |
| AI 단독 풀이 | solo-solver-dev | 개발 과제 생성: 응시자처럼 풀어 함정 확인 | luna | 켜짐 | read_file, edit_file, compile, run_cases, run_public_tests | 119 |
| AI 단독 풀이 | solo-solver-biz | 비개발 과제 생성: 같은 일 | luna | 켜짐 | read_file | 95 |
| 일관성 검수 | review-consistency | 개발 과제 생성: 자료끼리 모순 | Sonnet | 기록만 | list_files, read_file, search_text, csv_query | 13 |
| 판정 갈림 조사 | judge-split | 채점: 판정이 갈린 기준 다시 보기 | Sonnet | 비개발 기록만, 개발 끔 | read_transcript 외 9개 | 293 |
| 수정 (새로) | - | 생성 뒤: 판정, 정해진 칸 고침 | - | 설계 | 4절 | - |
| 리포트 근거 질문 (계획) | - | 리포트: 근거 묻고 답하기 | - | 채점 계획 2단계 | 응시 기록 묶음 | - |

- 종류로는 지금 3개(풀이, 일관성, 판정 갈림), 수정을 더하면 4개, 리포트까지 5개.
- grade-judge(11-30 실험, 25회), attempt-reader-test(시험용)는 운영에서 안 쓴다.

## 2. 실행 기록에서 찾은 문제

| 번호 | 문제 | 근거 | 고칠 곳 |
| --- | --- | --- | --- |
| P1 | judge-split이 판정 제출 형식을 자주 틀림: `evidence`를 배열 대신 글자로 보냄 | submit_verdict 422회 중 오류 129회(31%). 틀릴 때마다 한 단계와 토큰이 더 듦 | 러너 공용: 스키마가 배열, 객체인 칸에 JSON 글자가 오면 풀어서 다시 검사. 회사가 지원하면 엄격한 도구 입력(strict) 켜기 |
| P2 | 없는 도구를 부름(`source`, `quote`, `x`) | 5회. 증거 칸 이름을 도구로 착각, P1과 같은 뿌리 | P1과 같이 |
| P3 | 한 단계에 판정 제출을 두 번 하면 두 번째가 "없는 도구" 오류 | 5회 | 러너 버그: 두 번째 제출은 "이미 냄"으로 처리 |
| P4 | review-consistency가 검색을 안 하고 파일을 통째로 읽음 | 실행당 read_file 11회, search_text 0.3회, csv_query 0회. 적중 33%와 관련 의심 | 시스템 글에 "숫자 찾기는 search_text, csv_query 먼저" 절차, 도구 설명 보강. 일관성 에이전트 결정 때 같이 |
| P5 | 같은 일을 하는 도구가 여러 벌 | 파일 읽기 3벌(검수, 판정 갈림, 풀이), 대화 읽기 2벌(판정 갈림, 응시 기록), CSV 조회 2벌(`csv_query`, `query_csv`) | 공용 묶음으로 합침(3절). 풀이의 read_file은 응시 화면 첨부 한도를 흉내 내므로 따로 둠 |
| P6 | 운영에서 안 쓰는 도구 묶음 | `CalcToolService`(calc, query_csv), `TaskToolService`(get_answer_key 등), `AttemptToolService`는 실험, 시험 에이전트만 씀 | calc, 과제 읽기는 수정 에이전트가 씀. 나머지는 응시 기록 묶음으로 합침 |
| P7 | 정의 파일만 봐서는 무슨 도구를 쓰는지 모름 | 운영 4개 모두 정의에 `tools: []`, 도구는 실행 때 코드가 넘김 | 정의에 `toolsets: [material]`처럼 묶음 이름을 적고, 러너가 실행 때 넘긴 도구와 맞는지 확인 |
| P8 | 도구 계약을 한 번에 검사하는 테스트가 없음 | - | 모든 도구: 설명 있음, 입력 스키마가 엄격한 JSON Schema, 오류는 예외가 아니라 모델에게 돌려줄 글 |

### 12-10 구현 결과 (develop 머지 990fb17b, 8521364f)

| 번호 | 한 것 | 설계와 다른 점 |
| --- | --- | --- |
| P1, P2 | `AgentSchemaService.unwrap`: 스키마가 배열, 객체인 칸에 `[`나 `{`로 시작하는 JSON 글자가 오면 풀어서 다시 검사(판정 제출과 일반 도구 입력). 풀어도 안 맞으면 오류 | strict는 못 켬: Spring AI 1.1.8 Anthropic 도구에 strict 필드가 없고, OpenAI 쪽은 우리 REST 호출이 `strict:false`(켜려면 모든 속성 required로 스키마를 고쳐야 함). `$: unknown property 'quote'` 같은 칸 이름 오류(평평하게 보냄)는 안 푼다 |
| P3 | 한 단계의 두 번째 이후 판정 제출은 "Already submitted"로 처리 | - |
| P1~P3 (12-11 고침) | 12-11 고침: 판정 제출 도구에 Anthropic strict를 켬(`ModelClient.strictMarked`가 스키마 조건을 검사하고 `AnthropicEffortInterceptor`가 `strict:true`를 넣음, 베타 헤더 없음, 조건 못 맞추면 일반 도구). 한 턴에 판정을 여러 번 내면 틀린 것은 건너뛰고 처음 받아들여지는 것으로 끝냄 | OpenAI 쪽은 그대로. 운영 효과는 judge-split 형식 오류율(12-11 측정 17.8%)로 다시 확인 |
| judgeHint | 판정 갈림 입력에 `판정 기준: ...`을 일반 판정과 같은 형태로 넣음 | - |
| P5 | 파일 읽기(판정 갈림, 최종 파일), 대화 범위 고르기, CSV 조회(`query_csv`는 `csv_query`와 같은 `CsvQueryService`로 계산) 공용화. 도구 이름과 설명은 그대로 | 검수의 파일 읽기는 같은 `numberedLines`를 이미 쓰고 오류 글이 달라 그대로 둠. 대화 읽기는 출력 모양이 달라 범위 고르기와 빈 결과 글만 공용 |
| P6 | 쓰는 곳을 클래스 설명에 표시(지우지 않음) | - |
| P7 | 정의의 `toolsets`(material, record, calc, task, practice). 실행 때 넘긴 묶음이 정의에 없으면 러너가 거부 | 정의가 쓸 수 있는 묶음의 위쪽 한계로 확인(개발 판정 갈림은 record만 넘김) |
| P8 | `AgentToolContractTest` | - |
| 5절 계산 | 판정 갈림 비개발에 search_text, csv_query, calc, 일관성 검수에 calc. 시스템 글에 "숫자는 직접 세지 말고 도구로" | 두 에이전트의 calc는 이미 가진 자료로 계산(taskCode 없음) |

## 3. 도구 묶음 (합친 뒤)

| 묶음 | 도구 | 쓰는 에이전트 |
| --- | --- | --- |
| 자료 읽기 | list_files, read_file(줄 번호, 범위), search_text, csv_query | 일관성, 수정, 판정 갈림(비개발) |
| 응시 기록 | read_transcript, search_transcript, read_events, read_code_facts, read_follow_up, list_files, read_file, diff_file, read_run_result | 판정 갈림, 리포트 근거 질문 |
| 계산 | calc(정확한 사칙연산, CSV 칸 읽기) | 수정(정답 다시 계산), 일관성, 판정 갈림(비개발) |
| 채점 결과 | read_scores(기준별 판정, 점수, 근거 인용) | 리포트 근거 질문 |
| 과제 읽기 | read_task(설명, 요구사항, 문항, 정답 키 읽기 전용) | 수정 |
| 응시 흉내 | read_file(첨부 한도), edit_file, compile, run_cases, run_public_tests | 풀이 |
| 고치기 | 4절 | 수정 |

## 4. 수정 에이전트 도구

| 도구 | 하는 일 | 막는 것 |
| --- | --- | --- |
| 자료 읽기, 과제 읽기, 계산 | 읽기 | - |
| read_findings | 생성 기록의 경고와 검사 결과, 검토 노트를 읽음 | - |
| show_changes | 원본 대비 지금까지 바꾼 곳 | - |
| edit_text(대상, 바꿀 글, 새 글) | 바꿀 글이 정확히 한 곳일 때만 바꿈. 개발 과제는 세 언어판에 같이 적용 | 대상은 문서 본문, 요구사항, 문항 문구만. 정답 키, 숨은 사례, 정답 코드, CSV 숫자는 거부 |
| set_question_sources(문항, 파일들) | 문항별 근거 파일 표시 고침 | 과제에 없는 파일 거부 |
| run_checks() | 생성기 자동 검사(답 노출, 정답 키, 일관성, 분량, 형식)를 고친 사본에 돌려 결과를 돌려줌 | - |
| submit_fix(판정, 고친 것, 이유) | 끝 | 판정이 "고쳐서 공개"인데 마지막 run_checks가 실패면 거부 |

- 되돌리기는 도구로 두지 않는다. 에이전트는 사본만 고치고, 코드가 submit_fix 뒤 검사 통과를 확인해야 원본에 반영한다. 실패하거나 예산을 넘기면 원본은 그대로다.
- run_checks는 생성 중에만 쓰던 검사를 저장된 과제에도 돌릴 수 있게 꺼내는 것이 핵심 작업이다. 이 도구는 18차 과제 재검사에도 쓴다.

### 워크플로 구현 (12-10, develop 머지 b2113cab)

- 만든 것: `taskgen` 아래 `TaskFixWorkflowService`(지적 → 코드로 고침 / 그 문서만 다시 쓰기 / 못 고침 → 사본 검사 → 판정), `TaskFixCheckService`(run_checks), `TaskFixEvalService`(평가 세트 실행), `TaskFixController`. 새 도메인으로 안 뺀 이유: 재사용하는 생성기 수선, 검사 함수(`DocDateFixService`, `DocShapeFixService`, `BizCheckService` 등)가 패키지 안 전용이라 같은 `taskgen/service`에 둬야 복사 없이 부른다.
- 건식 실행만: 사본(메모리)에서 고치고 판정(고쳐서 공개 후보, 공개 안 함), 문서별 diff, 검사 전후 결과, 비용을 돌려준다. 원본 반영과 DB 쓰기는 없다. 못 고치는 지적(정답 키, 숨은 사례, 정답 코드, CSV 숫자, 함정 설계, 새 사실)이 하나라도 있으면 바로 공개 안 함. 다시 쓰기는 숫자가 바뀌면 거절하고, 횟수(기본 3)와 비용(기본 0.5달러) 예산을 넘으면 멈춘다. 개발 과제는 같은 경로의 모든 언어판에 같은 수정을 한 번의 호출로 적용한다.
- 유료 AI 검사(답 노출, 정답 키, 일관성)는 `TaskFixPaidCheckService` 자리만 있고 기본 꺼짐(구현 없음).
- 입구: `POST /api/admin/task-fix/dry-run`, `/eval`. `pair.task-fix.enabled=true`일 때만 열린다(기본 꺼짐). 다시 쓰기 모델은 `pair.task-fix.model`(기본 claude-sonnet-5-5), 과제 사본 폴더는 `pair.task-fix.snapshot-dir`(`{과제 코드}.json`), 평가 세트 폴더는 `pair.task-fix.eval-dir`.
- 평가 세트: `pAIr-back/backend/src/test/resources/taskfix/eval-18.json`(18차 지적 25개: 비개발 15, 개발 10). 방법별로 코드 8, 다시 쓰기 11, 못 고침 6. 단위 테스트(`TaskFixWorkflowServiceTest`)는 가짜 다시 쓰기로 돈다.
- 다음 단계(유료 평가): 운영 DB에서 18차 과제 11개의 사본(문서 쪽 글, 설명, 요구사항, 문항 근거)을 `snapshot-dir`로 내보내는 도구가 먼저 필요하다(지금은 사본을 만드는 코드가 없음). 그다음 20차 배치가 끝난 뒤 `/eval`을 돌려 코드로 풀린 수, 다시 쓰기로 풀린 수, 못 푼 수를 잰다. 못 푸는 것이 많을 때만 4절의 에이전트로 간다.

### 에이전트 구현과 평가 (12-10, develop 머지 33c6e524, 2d438a1e)

- 만든 것: 정의 `resources/agent/task-fix.md`(Sonnet, effort medium), 도구 묶음 `task-fix`(`TaskFixToolService`, `taskgen/service`: 워크플로 부품이 패키지 안 전용이라) + `calc`, 실행 `TaskFixAgentService`. 입구는 dry-run과 eval의 `mode: workflow | agent`(기본 workflow, DB 쓰기 없음).
- 도구: 읽기 list_docs, read_doc, search, read_findings, calc. 고치기 edit_text(정확히 한 곳, 세 언어판 동시), add_heading, rewrite_section(안전망 통과), fix_dates, fix_shape(설계에 없던 것, 분량 실패 대응), set_question_sources. 확인 run_checks, show_changes. 끝내기 submit_fix.
- 러너에 `withVerdictGate`: 공개 후보인데 마지막 run_checks 실패, 그 뒤 글이 바뀜, 못 고치는 지적이 있으면 거절. 제출 뒤 코드가 검사와 안전망(숫자, 날짜, 머리 정보, 소제목, 라벨)을 다시 돌려 확정. 날짜는 숫자 비교에서 빠지므로 따로 비교(`BizNumbersService.dates`).
- 예산: 단계 40, 과제당 $0.6(토큰 상한으로 근사), 다시 쓰기 6번 $0.25. `pair.task-fix.agent.*`.
- 18차 25개 결과(2회): 고쳐짐 워크플로 11, 에이전트 16, 15. 공개 후보 과제 워크플로 1, 에이전트 2, 3. 비용 워크플로 $0.21, 에이전트 $0.61, $0.50(과제당 평균 약 $0.05). 이름과 숫자 훼손 없음, 단 지적 없는 문서의 날짜가 fix_dates로 최대 두 달 움직임(다음에 고칠 것 1순위). 개발 과제는 NONE 지적 때문에 어느 방식으로도 공개 후보 없음. 자세한 표: `side-session-notes/과제수정_에이전트_평가.md`.

## 5. 빠진 도구 점검

에이전트마다 판정에 필요한 정보를 도구나 입력으로 받는지 봤다. 근거는 실행 기록의 판정 이유와 코드.

| 에이전트 | 빠진 것 | 근거 | 고칠 것 |
| --- | --- | --- | --- |
| 판정 갈림 | 계산(csv_query, calc) | 비개발 판정 이유에 "AI가 10월 1,420,000원으로 틀린 답" 같은 수치 판단이 많은데 자료 계산 도구가 없어 머리로 셈 | 비개발이면 자료 읽기 묶음의 csv_query, search_text와 calc를 더 줌 |
| 판정 갈림 | 기준 세부 설명(judgeHint) | `SplitCaseDto.hint`를 만들지만 입력에 넣는 곳이 없음. 일반 판정 모델은 받음 | 입력에 넣음(도구 아님). 판정 갈림 기록 비교 전에 먼저 |
| 일관성 검수 | calc | 문서끼리 합계, 비율을 맞춰 보는 C1을 머리로 셈 | calc 더함 |
| AI 단독 풀이 | 없음 | 응시자가 가진 것(파일 열기, 실행)만 주는 것이 목적 | 그대로 |
| 수정 (새로) | 고칠 거리 읽기 | 4절에 없음. 생성 기록의 경고, 검사 실패, 검토 지적을 봐야 무엇을 고칠지 앎 | read_findings(생성 `_gen/report.json`의 경고와 검사 결과, 검토 노트가 있으면 그것) |
| 수정 (새로) | 고친 것 보기 | 4절에 없음. 여러 번 고치면 지금까지 바꾼 것을 다시 볼 길이 없음 | show_changes(원본 대비 바뀐 곳) |
| 수정 (새로) | 언어판 맞추기 | 개발 과제는 요구사항, 설명이 세 언어판에 있음 | edit_text가 개발 과제면 세 언어판에 같이 적용, 어긋나면 거부. 문서를 고치면 PDF 다시 만들기는 코드가 반영 때 함 |
| 리포트 근거 질문 (계획) | 채점 결과 읽기 | 응시 기록 묶음만으로는 어떤 기준이 왜 그렇게 판정됐는지 모름 | read_scores(기준별 판정, 점수, 근거 인용), 과제 읽기 |

## 6. 구조 점검 (Spring AI 공식 안내 대비)

- 기준: Spring AI "Building Effective Agents"(Anthropic 글을 따름). 정해진 순서로 되는 일은 워크플로(코드가 순서를 정함), 단계를 미리 알 수 없는 일만 에이전트. 가장 단순한 것부터.
- 버전: 우리는 Spring AI 1.1.8. 2.0부터 도구 반복이 `ToolCallingAdvisor`로 바뀌고 직접 돌리기(`toolCallingAdvisorAutoRegister(false)` + `ToolCallingManager`)를 공식 지원. 단계 수 상한, 단계별 토큰 기록은 문서에 없음. 그래서 우리 러너(상한, 단계 기록, 판정 스키마 검사)는 2.0에서도 직접 돌리기 방식 그대로가 맞다.
- 2.0 올리기 판단(12-10): 안 올림. 2.0은 Spring Boot 4, Spring Framework 7, Jackson 3이 필요하다. 우리는 Boot 3.5.8이고 코드 전체가 Jackson 2(`com.fasterxml`)라 백엔드 전체, 팀 전체 이전이 된다. 얻는 것은 추론 강도, thinking 정식 옵션(지금 끼워 넣기로 됨), 공식 Anthropic SDK, 도구 반복 advisor(우리 러너로 이미 됨)뿐이고 배치는 2.0에도 없다. 1.1은 아직 패치가 나온다(1.1.8). 다시 볼 때: 팀이 Boot 4로 옮길 때, 또는 1.1로 보낼 수 없는 모델 기능이 꼭 필요할 때(그때도 먼저 배치처럼 직접 호출로 우회 검토).

| 쓰는 곳 | 지금 | 맞나 | 이유 |
| --- | --- | --- | --- |
| 과제 생성 전체 | 워크플로(단계 이어 붙이기 + 검사 후 다시 쓰기) | 맞음 | 순서가 정해져 있음. 검사 후 다시 쓰기가 Spring의 evaluator-optimizer |
| AI 단독 풀이 | 에이전트 | 맞음 | 응시자처럼 어떤 파일을 열고 언제 돌릴지 스스로 정해야 함 |
| 일관성 검수 | 에이전트 | 의심 | 실행당 파일을 거의 다 읽음(11회). 자료가 한 번에 들어가는 크기라 "자료 전부 넣은 한 번 호출"과 차이가 없을 수 있음. 결정 때 둘을 비교 |
| 판정 갈림 조사 | 에이전트 | 대체로 맞음 | 기록이 길고 골라 읽어야 함. 다만 실행당 도구 3.4회, 대부분 대화 전체 읽기라 "기록 전부 넣은 한 번 호출"과 비교 필요 |
| 수정 (새로) | 에이전트로 설계 | 워크플로 먼저 | 고칠 거리 종류가 정해져 있음(날짜, 소제목, 나열 문장, 근거 표시). "지적 → 그 문서만 다시 쓰는 호출 → 검사"가 더 싸고 예측 가능. 에이전트는 남는 경우에만 |
| 리포트 근거 질문 | 계획 | 맞음 | 사용자가 무엇을 물을지 모름 |

## 7. 순서

1. 러너 고침(P1, P2, P3) + 도구 계약 테스트(P8) + 판정 갈림 입력에 기준 세부 설명 넣기(5절). 작고, 판정 갈림 기록이 계속 쌓이므로 먼저.
2. 도구 묶음 합치기(P5, P6, P7) + 판정 갈림 비개발과 일관성 검수에 계산 도구(5절).
3. 일관성 검수 도구 사용 개선(P4): 일관성 에이전트 결정 항목과 같이 평가.
4. 수정: 19차 검토 뒤. 먼저 워크플로(지적 → 그 문서만 다시 쓰기 → 검사)로 만들고, 18차 검토 지적을 평가 세트로 잰다. 워크플로가 못 고치는 것이 많을 때만 4절의 에이전트로.
5. 일관성 검수, 판정 갈림: 켤지 정할 때 "자료 전부 넣은 한 번 호출"과 같이 비교.