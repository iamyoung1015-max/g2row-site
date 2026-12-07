# G2ROW 작업본

팩앤롤 AX 브랜드 **G2ROW** 사업 사이트의 소스 원본입니다.
한태진 대표 초안(`../20261130_한태진자료/`, 2026-11-30 인수인계 패키지)을 복사해
유지보수·보안을 고려한 구조로 다시 나눈 것입니다. 원본 패키지는 참고용으로만 두고 수정하지 않습니다.

## 빌드

```bash
python tools/build.py      # → dist/ (웹서버에 올라가는 유일한 폴더)
```

- Python 3.10 이상, 외부 라이브러리 없음
- 결과는 OS와 상관없이 LF·UTF-8 로 만들어집니다
- 페이지 폴더 위치와 페이지 meta 의 `path` 가 다르거나, 치환되지 않은 `{{...}}` 가 남으면 빌드가 멈춥니다

## 폴더 지도

```
G2ROW_작업본/
├── config/
│   └── public.js            공개 설정 (안내서 PDF·유튜브·AI 상담 주소·추천 장비). 비밀값 금지
├── frontend/                화면 원본 — 웹에 직접 올라가지 않음
│   ├── layout/
│   │   ├── base.html          뼈대 (<head>·본문 자리·스크립트) + {{include:...}} 자리
│   │   ├── header.html        로고 · PC 메뉴 · 모바일 메뉴 · 상담 버튼
│   │   ├── footer.html        회사 정보 · 바로가기 · 라이선스 표기
│   │   ├── sunny.html         AI 상담(써니) 버튼과 대화창
│   │   └── brochure-modal.html  안내서 받기 모달
│   ├── components/          여러 페이지가 {{> 이름}} 으로 끼워 쓰는 조각
│   │   ├── calc.html          옵션·금액 계산기
│   │   └── lead-form.html     상담 신청 폼
│   ├── pages/               메뉴 구조 = 폴더 구조 (각 폴더의 index.html)
│   │   ├── home/              /
│   │   ├── education/         /education/
│   │   │   ├── basic/         /education/basic/
│   │   │   └── advanced/      /education/advanced/
│   │   ├── consulting/        /consulting/
│   │   ├── build/             /build/
│   │   ├── maintenance/       /maintenance/
│   │   ├── cases/             /cases/
│   │   ├── solutions/         /solutions/  (#hardware = 장비)
│   │   ├── contact/           /contact/
│   │   └── privacy/           /privacy/
│   └── assets/              css/site.css · js/site.js · img · fonts · docs(안내서 PDF)
├── backend/                 FastAPI 상담 접수·써니 상담 API (서버 내부 127.0.0.1:8180)
│   ├── app/                   main · config · db · sunny · funnel_sync
│   ├── requirements.txt
│   └── schema.sql             DB 구조 (실데이터 없음)
├── tests/                   Playwright 검증 스크립트 8종 (관리자 계정은 환경변수 AI_HUB_ADMIN_ID/PW)
├── tools/
│   └── build.py             빌드 스크립트
├── deploy/                  서버 준비 스크립트(provision.sh) · 서버 안내문
├── docs/
│   ├── 기획/                  기획 정본 · 써니 시나리오/퍼널 연동
│   ├── 인수인계/              인수인계 설명서 · 원본 패키지 README
│   ├── 체크리스트/            출시 전 보완 체크리스트 80개 (xlsx 는 '요약_대시보드' 부터)
│   └── 작업로그.md            이 작업본에서 바뀐 내용
├── .env.example             환경변수 키 목록 (값 없음)
└── dist/                    빌드 결과 (git 제외, 직접 수정 금지)
```

## 페이지 추가하기

1. `frontend/pages/<폴더>/index.html` 을 만든다 (주소 = 폴더 경로)
2. 첫 줄에 meta 를 쓴다 — `path` 는 폴더 경로와 같아야 한다

   ```html
   <!--meta {
     "path": "/새폴더/",
     "nav": "메뉴키",
     "title": "제목 | G2ROW",
     "desc": "검색 결과 설명"
   }-->
   ```

3. 메뉴에 노출하려면 `frontend/layout/header.html`(PC·모바일 두 곳)과 `footer.html` 에 링크를 추가한다
   (2단계에서 `config/menu.json` 한 곳으로 모을 예정)

## 보안 규칙

- 비밀값(DB 비밀번호·IP 솔트·API 키·관리자 비밀번호)은 **코드·이 폴더에 두지 않는다**. 서버의 `.env` 에만 둔다
- 이 폴더는 ALDrive 동기화 경로에 있으므로 `.env`, DB 덤프(`*.sql`) 같은 파일을 여기 만들지 않는다
- `config/public.js` 는 방문자 브라우저로 그대로 내려간다 — 공개돼도 되는 값만 넣는다
- 웹서버에는 `dist/` 만 올린다
