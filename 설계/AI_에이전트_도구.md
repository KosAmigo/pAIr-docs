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

## 3. 도구 묶음 (합친 뒤)

| 묶음 | 도구 | 쓰는 에이전트 |
| --- | --- | --- |
| 자료 읽기 | list_files, read_file(줄 번호, 범위), search_text, csv_query | 일관성, 수정, 판정 갈림(비개발 자료) |
| 응시 기록 | read_transcript, search_transcript, read_events, read_code_facts, read_follow_up, list_files, read_file, diff_file, read_run_result | 판정 갈림, 리포트 근거 질문 |
| 계산 | calc(정확한 사칙연산, CSV 칸 읽기) | 수정(정답 다시 계산), 일관성 |
| 과제 읽기 | read_task(설명, 요구사항, 문항, 정답 키 읽기 전용) | 수정 |
| 응시 흉내 | read_file(첨부 한도), edit_file, compile, run_cases, run_public_tests | 풀이 |
| 고치기 | 4절 | 수정 |

## 4. 수정 에이전트 도구

| 도구 | 하는 일 | 막는 것 |
| --- | --- | --- |
| 자료 읽기, 과제 읽기, 계산 | 읽기 | - |
| edit_text(대상, 바꿀 글, 새 글) | 바꿀 글이 정확히 한 곳일 때만 바꿈 | 대상은 문서 본문, 요구사항, 문항 문구만. 정답 키, 숨은 사례, 정답 코드, CSV 숫자는 거부 |
| set_question_sources(문항, 파일들) | 문항별 근거 파일 표시 고침 | 과제에 없는 파일 거부 |
| run_checks() | 생성기 자동 검사(답 노출, 정답 키, 일관성, 분량, 형식)를 고친 사본에 돌려 결과를 돌려줌 | - |
| submit_fix(판정, 고친 것, 이유) | 끝 | 판정이 "고쳐서 공개"인데 마지막 run_checks가 실패면 거부 |

- 되돌리기는 도구로 두지 않는다. 에이전트는 사본만 고치고, 코드가 submit_fix 뒤 검사 통과를 확인해야 원본에 반영한다. 실패하거나 예산을 넘기면 원본은 그대로다.
- run_checks는 생성 중에만 쓰던 검사를 저장된 과제에도 돌릴 수 있게 꺼내는 것이 핵심 작업이다. 이 도구는 18차 과제 재검사에도 쓴다.

## 5. 순서

1. 러너 고침(P1, P2, P3) + 도구 계약 테스트(P8). 작고, 판정 갈림 기록이 계속 쌓이므로 먼저.
2. 도구 묶음 합치기(P5, P6, P7).
3. 일관성 검수 도구 사용 개선(P4): 일관성 에이전트 결정 항목과 같이 평가.
4. 수정 에이전트(4절): 19차 검토 뒤. 18차 검토 지적을 평가 세트로.
