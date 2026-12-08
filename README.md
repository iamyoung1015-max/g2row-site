# G2ROW 작업본 (12/08 기준)

팩앤롤 AX 브랜드 **G2ROW** 사업 사이트(운영 도메인 `g2row.kr`)의 소스 원본입니다.
한태진 팀장의 12/08 전달본(`../20261208_한태진자료/`, 완성 HTML 65쪽)을 복사한 뒤,
유지보수하기 쉽게 **공통 틀 · 페이지 · 설정 · 스타일 · 스크립트**로 나눴습니다.
전달본 원본은 참고용으로만 두고 수정하지 않습니다.

> **이 공개 저장소(g2row-site)에는 화면 원본(config · src · tools)만 있습니다.** 아래 폴더 지도의 `backend/` · `deploy/` · `docs/` 는
> 작업 PC 저장소(`G2ROW_작업본_1208`)에만 둡니다. `main` 에 push 하면 GitHub Pages 미리보기가 갱신됩니다(검색엔진 차단 · 상담 접수는 동작하지 않음).

> 구조를 나눈 직후의 빌드 결과는 12/08 원본과 **바이트 단위로 같습니다**
> (HTML 65쪽 · CSS · JS · 이미지 모두 동일, 도메인을 바꾼 `robots.txt` · `sitemap.xml` 만 다름).

## 빌드 · 미리보기

```bash
python tools/build.py                              # 운영용 → dist/  (서버에 올리는 유일한 폴더)
python tools/build.py --base g2row-site --preview  # GitHub Pages 미리보기용 (하위 경로 + 검색엔진 차단)

cd dist && python -m http.server 8000              # 브라우저에서 http://localhost:8000
```

- Python 3.10 이상, 외부 라이브러리 없음. 결과는 OS와 상관없이 LF · UTF-8
- `index.html` 을 더블클릭(`file://`)하면 CSS·링크가 깨집니다. 반드시 위처럼 웹서버로 여세요
- 로컬에서는 상담 접수 · 써니 대화(`/api/*`)가 동작하지 않습니다(백엔드·DB는 서버에만 있음). 화면 작업에는 지장 없습니다
- 빌드는 문제가 있으면 **멈추고 이유를 알려 줍니다**: 주소와 맞지 않는 파일 이름, 같은 주소 두 번, 없는 메뉴 key,
  목차에 빠진 CSS 파일, 치환되지 않은 `{{...}}`, 인라인 script·style 등

## 무엇을 어디서 고치나

| 바꾸고 싶은 것 | 고칠 파일 |
| --- | --- |
| 회사 정보 (대표·사업자번호·주소·전화·운영시간·개인정보 책임자), 카카오/유튜브 주소, 도메인 | `config/site.json` |
| 상단 메뉴 · 드롭다운 · 모바일 메뉴 · 상단 버튼 · 푸터 링크 | `config/menu.json` |
| 안내서 PDF · 홍보 영상 · AI 상담 주소 · 추천 장비 제휴 링크 | `config/public.js` (공개 파일 — 비밀값 금지) |
| 페이지 본문 · 제목 · 검색 설명 | `src/pages/<메뉴>/<이름>.html` (아래 「페이지 파일」) |
| 옮긴 주소 (옛 주소 → 새 주소) | `config/redirects.json` |
| 모든 페이지 공통 머리(`<head>`) · 헤더 · 푸터 · 써니 대화창 · 안내서 모달 | `src/layout/` |
| 색 · 간격 · 글자 크기 | `src/assets/css/base/tokens.css` |
| 이미지 · 글꼴 · PDF · 영상 | `src/assets/img` · `fonts` · `docs` · `video` |

## 폴더 지도

```
G2ROW_작업본_1208/
├── config/                 ★ 자주 바꾸는 값은 여기서만
│   ├── site.json             회사 정보 · 도메인(site.url) · 채널 주소
│   ├── menu.json             메뉴 5칸 + 하위 메뉴 → PC 메뉴 · 모바일 메뉴 · 푸터 링크 자동 생성
│   ├── public.js             화면 동작 설정 (window.G2ROW_CONFIG)
│   └── redirects.json        옮긴 주소 → 안내 페이지 + nginx 301 자동 생성
├── src/                    화면 원본 — 웹에 직접 올라가지 않음
│   ├── layout/
│   │   ├── base.html           뼈대: <head> · 본문 자리 · 스크립트 + {{include:...}} 자리
│   │   ├── header.html         로고 · 메뉴 자리({{gen.nav_desktop}} / {{gen.nav_mobile}}) · 상단 버튼
│   │   ├── nav-chevron.svg     메뉴 옆 ∨ 아이콘
│   │   ├── footer.html         푸터 배치 · 회사 정보 자리({{site.…}})
│   │   ├── sunny.html          우측 하단 버튼(TOP · 도입문의 · AI 상담) + 써니 대화창
│   │   ├── brochure-modal.html 안내서 받기 모달
│   │   └── moved.html          옮긴 주소 안내 페이지 본문 (redirects.json 항목마다)
│   ├── pages/              페이지 원본 — 상단 메뉴별 폴더 1단계 (주소는 meta path)
│   │   ├── home.html  contact.html  privacy.html  sunny-office.html
│   │   ├── education/   (교육)        index · basic · advanced · industry-food … 16개
│   │   ├── solutions/   (솔루션)      index · erp · mes … · industry-food · industry-food-experience … 23개
│   │   ├── gear/        (장비)        index · server · pc · laptop · tablet-mobile · pda · network · server-setup
│   │   ├── services/    (서비스)      consulting · development · maintenance
│   │   └── cases/       (AX 후기·사례) index(사례·후기) · ax-cases(AX 사례집)
│   └── assets/
│       ├── css/
│       │   ├── site.css          ★ 목차 — @import 순서대로 합쳐 한 파일로 배포. 새 파일은 여기에 추가
│       │   ├── base/             글꼴 · 디자인 변수(tokens) · 초기화 · 페이드 · 유틸
│       │   ├── layout/           상단바 · 섹션 · 2단 · 푸터 · 반응형
│       │   ├── components/       버튼 · 카드 · 표 · 폼 · 탭 · 써니 · 안내서 등 부품
│       │   ├── pages/            홈 히어로 · 써니 오피스 · 랜딩/교육 · 잡지형 지면 · 업종 솔루션
│       │   ├── overrides/        12-07 개편 때 앞 규칙을 덮어쓴 층 (순서를 바꾸면 화면이 달라짐)
│       │   └── exp.css           업종별 체험 화면 전용 (체험 페이지에만 붙음)
│       ├── js/
│       │   ├── site.js           바깥 틀 — `// @modules` 자리에 아래 파일이 차례로 들어감
│       │   ├── core.js           공용 도구 (CFG · $ · $$ · won)
│       │   ├── modules/          기능별 01~17 (번호 = 실행 순서)
│       │   └── exp.js            업종별 체험 화면 전용
│       ├── img/  fonts/  docs/  video/
├── tools/build.py          src + config → dist
├── dist/                   빌드 결과 (Git 제외) — 서버에는 이 폴더만 올린다
├── backend/                상담 접수 · 써니 API (FastAPI). 서버 담당자에게 넘기는 참고용
│   ├── schema.sql            leads 테이블 구조
│   └── .env.example          환경변수 이름·예시 (실제 값은 서버 .env 에만)
├── deploy/                 서버 설정 — ★ 반영 방법·순서는 deploy/README.md
│   ├── nginx/                사이트 · 보안 헤더(CSP) · API 프록시 · 301(자동 생성)
│   └── provision.sh          새 서버 1회 준비용
└── docs/인수인계/          한태진 팀장 12/08 문서 (구성·제작의도 · 써니 설계 · 서버 운영 README)
```

## 페이지 파일

상단 메뉴 폴더 안에 **주소를 따른 이름**으로 둡니다. 실제 주소는 파일 맨 위 meta 의 `path` 가 정합니다.

| 주소 | 파일 |
| --- | --- |
| `/` | `pages/home.html` |
| `/education/` · `/education/basic/` | `pages/education/index.html` · `education/basic.html` |
| `/solutions/industry-food/experience/` | `pages/solutions/industry-food-experience.html` |
| `/consulting/` (주소에 서비스 폴더가 없는 경우) | `pages/services/consulting.html` |

- 폴더 이름으로 시작하는 주소는 나머지를 `-` 로 이은 이름, 나머지가 없으면 `index.html`. 그 밖은 주소 전체를 `-` 로 이은 이름
- 이름이 주소와 맞지 않으면 빌드가 멈추고 맞는 이름을 알려 줍니다
- 새 페이지: 비슷한 페이지 파일을 복사 → meta 의 `path` · `title` · `desc` · `nav` 를 고치고 → 이름을 주소에 맞추기
- VS Code 에서 `Ctrl+P` 를 누르고 `gear pc` 처럼 치면 파일을 바로 열 수 있습니다

### 페이지 meta

각 페이지 파일 맨 위에 JSON 으로 적습니다. 그 아래가 `<main>` 안에 들어갈 본문입니다.

```html
<!--meta
{
  "path": "/gear/pc/",                 사이트 주소 (파일 이름이 이 주소를 따라야 함)
  "title": "PC·워크스테이션 — … | G2ROW", <title> · og:title
  "desc": "사무용 175만 …",            검색 설명 · og:description
  "nav": "hardware",                   현재 메뉴 강조 (menu.json nav 의 key)
  "bodyclass": "page-gear",            <body class> (선택)
  "noindex": true,                     검색 제외 (선택)
  "extra": "exp"                       체험 화면 전용 CSS·JS 붙이기 (선택)
}
-->
<section class="page-head">…
```

- `title` · `desc` 는 HTML 에 그대로 들어갑니다. `&` 는 `&amp;`, `"` 는 `&quot;` 로 적으세요
- 본문에서 회사 정보는 `{{site.company.phone}}` 처럼 쓰면 `site.json` 값으로 바뀝니다 (홈 전화 · 개인정보 책임자에 적용됨)

## 수정 후 확인

- 화면을 바꾸지 않는 정리(구조 · 이름 변경 등)를 했다면, 빌드 결과를 정리 전과 비교해 차이가 없어야 합니다
  ```bash
  git stash && python tools/build.py && mv dist ../dist-before && git stash pop
  python tools/build.py && diff -rq ../dist-before dist
  ```
- 12/08 원본과 비교: `diff -rq ../20261208_한태진자료/app/frontend/dist dist`
  (보안 단계부터는 인라인 코드를 옮긴 22쪽과 CSS·JS 해시 이름이 다른 것이 정상)

## 주의

- **GitHub 공개 미리보기에는 화면 원본만** 올립니다. `backend/` · `docs/` 는 공개 저장소에 넣지 않습니다
  (미리보기 주소는 검색엔진에는 안 나오지만 주소를 아는 사람은 누구나 봅니다)
- `.env` · DB 백업 · 로그는 이 폴더에 두지 않습니다. 서버에만 있습니다
- 운영 서버는 CSP(`script-src 'self'` · `style-src 'self'`)를 씁니다. 페이지에 **인라인 `<script>` · `style=""` · `onclick=""` ·
  `javascript:` 를 쓰면 빌드가 멈춥니다** — JS 는 `src/assets/js/modules/`, 스타일은 CSS 클래스로.
  페이지에 데이터를 넣어야 하면 `<script type="application/json" id="…">` 로 넣고 JS 에서 읽습니다 (체험 페이지 참고)
- 외부 서비스(지도 · 분석 도구 · 채팅 위젯 등)를 붙이려면 `deploy/nginx/g2row-security-headers.conf` 의 CSP 에 출처를 추가해야 합니다
- 페이지 주소를 바꾸면 옛 주소를 `config/redirects.json` 에 추가하세요. 옛 주소에 안내 페이지(자동 이동 · 검색 제외)와
  `deploy/nginx/g2row-redirects.conf`(301)가 자동으로 만들어집니다 — 공유된 링크와 검색 기록이 끊기지 않게

## 진행 상황

- [x] 구조 개편 (화면 변경 없음 · 12/08 원본과 바이트 일치)
- [x] **보안** (12-08): 백엔드 IP 판별 · 상태 응답 축소 · CORS `.env` · 솔트 검사 · 써니 접수 우회 차단 · 접수 한도 /
      인라인 코드 57곳 제거(화면 동일 확인) · CSP 포함 nginx 설정 · 빌드 단계 CSP 검사 → **서버 반영은 `deploy/README.md` 순서대로**
- [ ] **SEO**: canonical · og:url · 전체 주소 og:image(`site.url`) / 구조화 데이터(회사 · 경로 · 교육 과정) /
      네이버 · 구글 사이트 확인 코드 / sitemap lastmod / webp 사용 · 큰 이미지 압축
- [ ] **다듬기**: 디자인 · 문구 · 메뉴
