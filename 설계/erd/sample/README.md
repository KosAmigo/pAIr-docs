# ERD 샘플 데이터와 검증

**한 줄 요약:** 이 폴더는 ERD를 살펴볼 수 있는 예시 CSV와 적재·검증 스크립트를 담는다.

## 구성

- `make_sample.py`는 예시 데이터를 `csv/`에 만든다.
- `embed.py`는 자료 조각의 벡터를 만든다.
- `load.sh`는 CSV를 외부 Docker DB `pair-erd-pg`에 넣는다.
- `verify.sql`은 샘플 데이터의 관계와 채점 결과를 조회하고, 일부 잘못된 입력이 제약에 막히는지 확인한다.
- `make_xlsx.py`는 CSV를 엑셀로 만든다.

## 실행

저장소 루트에서 샘플을 생성하고, 임베딩을 준비한 뒤, `pair-erd-pg` 데이터베이스에 적재한다.

```bash
python 설계/erd/sample/make_sample.py
python 설계/erd/sample/embed.py
bash 설계/erd/sample/load.sh

docker exec -i pair-erd-pg psql -U pair -d pair < 설계/erd/sample/verify.sql
```

`load.sh`는 기존 표의 데이터를 지우고 샘플을 적재하므로 전용 샘플 DB에서만 실행한다. DB 구조의 기준은 현재 백엔드 Flyway 마이그레이션과 [테이블 정의서](../테이블_정의서.md)다. 이 샘플은 운영 데이터나 전체 마이그레이션 검증을 대체하지 않는다.
