# G2ROW 작업본

팩앤롤 AX 브랜드 **G2ROW** 사업 사이트의 소스 원본입니다.
한태진 대표 초안(`../20261130_한태진자료/`, 2026-11-30 인수인계 패키지)을 복사해
유지보수·보안을 고려한 구조로 다시 나눈 것입니다. 원본 패키지는 참고용으로만 두고 수정하지 않습니다.

## 빌드

```bash
python tools/build.py                              # 운영용 → dist/ (웹서버에 올라가는 유일한 폴더)
python tools/build.py --base g2row-site --preview  # 미리보기용 (하위 경로 + 검색엔진 차단)
```

- Python 3.10 이상, 외부 라이브러리 없음
- 결과는 OS와 상관없이 LF·UTF-8 로 만들어집니다
- 페이지 폴더 위치와 페이지 meta 의 `path` 가 다르거나, 치환되지 않은 `{{...}}` 가 남으면 빌드가 멈춥니다

## 미리보기 (GitHub Pages)

`main` 에 push 하면 `.github/workflows/pages.yml` 이 미리보기 빌드를 만들어 GitHub Pages 에 게시합니다.

- 주소: `https://<계정>.github.io/g2row-site/`
- 모든 페이지 `noindex`, `robots.txt` 전체 차단 — 검색엔진에는 나오지 않지만 **주소를 아는 사람은 누구나 볼 수 있습니다**
- 상담 신청·AI 상담 접수는 서버가 없어 동작하지 않습니다 (화면·메뉴·계산기·탭·안내서 PDF 는 동작)
- 이 저장소에는 화면 원본만 있습니다. `backend/`·`deploy/`·`docs/`·`tests/` 는 작업 PC 에만 둡니다

## 폴더 지도

```
G2ROW_작업본/
├── config/                  ★ 자주 바꾸는 값은 여기서만 고친다
│   ├── site.json            회사·연락 정보 (대표·사업자번호·주소·전화·이메일·운영시간·카카오/유튜브)
│   ├── menu.json            메뉴 목록 → PC 메뉴·모바일 메뉴·푸터 링크 자동 생성, 상담 버튼 문구
│   └── public.js            화면 동작 설정 (안내서 PDF·홍보 영상·AI 상담 주소·추천 장비). 비밀값 금지
├── frontend/                화면 원본 — 웹에 직접 올라가지 않음
│   ├── layout/
│   │   ├── base.html          뼈대 (<head>·본문 자리·스크립트) + {{include:...}} 자리
│   │   ├── header.html        로고 · 메뉴 자리 · 상담 버튼 (메뉴 항목은 menu.json)
│   │   ├── footer.html        푸터 배치 · 묶음 제목 (링크는 menu.json, 회사 정보는 site.json)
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
│   └── assets/
│       ├── css/
│       │   ├── site.css         ★ 목차 — @import 순서대로 합쳐 한 파일로 배포 (새 파일은 여기 추가)
│       │   ├── base/            글꼴 · 디자인 변수(tokens.css: 색·간격) · 초기화 · 페이드 · 유틸
│       │   ├── layout/          상단바 · 섹션 · 페이지 머리말 · 2단 배치 · 푸터
│       │   ├── components/      버튼 · 카드 · 표 · 가격 · FAQ · 계산기 · 폼 · 탭 · 써니 · 안내서 모달 …
│       │   ├── pages/           특정 페이지 전용 (home-hero.css)
│       │   └── responsive.css   화면 폭별 덮어쓰기 — 항상 맨 마지막
│       ├── js/
│       │   ├── site.js          바깥 틀 (// @modules 자리에 아래가 들어감)
│       │   ├── core.js          공통 도구: CFG · $ · $$ · won · reduce
│       │   └── modules/         01-header-scroll … 12-brochure (기능 하나 = 파일 하나)
│       └── img · fonts · docs(안내서 PDF)
├── backend/                 상담 접수·AI 상담 API (FastAPI)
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

3. 메뉴에 노출하려면 `config/menu.json` 의 `items` 에 한 줄 추가한다 (순서 = 메뉴 순서)

## 회사 정보·메뉴 바꾸기

| 바꿀 것 | 고칠 곳 |
|---|---|
| 대표·사업자번호·주소·전화·이메일·보호책임자 | `config/site.json` → `company` |
| 운영 시간 | `config/site.json` → `hours` |
| 카카오톡 채널·유튜브 | `config/site.json` → `channels` (`https://` 주소만, 채우면 '준비 중'이 링크로 바뀜) |
| 메뉴 추가·삭제·순서·이름 | `config/menu.json` → `items` |
| 상단 상담 버튼 문구·주소 | `config/menu.json` → `cta` |

HTML 안에서 쓰는 자리표시:

| 자리표시 | 뜻 |
|---|---|
| `{{site.hours}}` | 값을 넣는다 (비어 있으면 빌드 중단) |
| `{{site.company.ceo\|기입 예정}}` | 값, 비어 있으면 `기입 예정` |
| `{{site.channels.kakao@채널 열기\|준비 중}}` | 값이 있으면 `채널 열기` 링크, 비어 있으면 `준비 중` |
| `{{menu.cta.label}}` | 상담 버튼 문구 |
| `{{gen.nav_header}}` 등 | 빌드가 menu.json 으로 만드는 HTML (header.html·footer.html 에만 있음) |

## 스타일·스크립트 고치기

| 하고 싶은 것 | 고칠 곳 |
|---|---|
| 사이트 전체 색·간격·글꼴 | `frontend/assets/css/base/tokens.css` (변수만 바꾸면 전체 반영) |
| 특정 부품 모양 (예: FAQ) | `frontend/assets/css/components/faq.css` |
| 모바일에서만 다르게 | `frontend/assets/css/responsive.css` |
| 새 CSS 파일 추가 | 파일을 만들고 `css/site.css` 목차에 `@import` 한 줄 추가 (빠지면 빌드가 알려 줌) |
| 특정 기능 동작 (예: 계산기) | `frontend/assets/js/modules/05-calc.js` |
| 새 기능 추가 | `js/modules/13-이름.js` 를 만든다 (이름 순서대로 자동 포함) |
| 여러 기능이 함께 쓰는 도구 | `frontend/assets/js/core.js` |

빌드 결과는 지금처럼 CSS 1개·JS 1개라 방문자 쪽 요청 수는 늘지 않습니다.

## 보안 규칙

- 비밀값(DB 비밀번호·IP 솔트·API 키·관리자 비밀번호)은 **코드·이 폴더에 두지 않는다**. 서버의 `.env` 에만 둔다
- 작업 폴더가 클라우드 동기화 경로에 있다면 `.env`, DB 덤프(`*.sql`) 같은 파일을 그 안에 만들지 않는다
- `config/public.js` 는 방문자 브라우저로 그대로 내려간다 — 공개돼도 되는 값만 넣는다
- 웹서버에는 `dist/` 만 올린다
- 페이지에 `<script>…</script>`·`style="…"`·`onclick=` 를 직접 쓰지 않는다 — 운영 서버의 CSP(보안 정책)가 막는다.
  스크립트는 `frontend/assets/js/site.js`, 스타일은 `frontend/assets/css/site.css` 에 클래스로 쓴다
- 유튜브 외의 외부 서비스(지도·분석 도구·외부 이미지 등)를 붙이면 `deploy/nginx/g2row-security-headers.conf` 의 CSP 에 그 주소를 추가해야 한다 (PC 작업본에만 있음)
