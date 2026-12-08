#!/usr/bin/env python3
"""G2ROW 사업 사이트 빌드 — src/ + config/ → dist/

- src/layout/base.html 의 {{include:이름}} 자리에 src/layout/이름.html 을 넣는다.
- src/pages/<메뉴 폴더>/<이름>.html 하나가 페이지 하나다. 주소는 파일 맨 위 <!--meta {...} --> 의 path 가 정하고,
  파일 이름은 주소를 따라야 한다(다르면 빌드 중단). meta 에는 제목·설명·현재 메뉴 등도 적는다 (README 「페이지 meta」).
- config/redirects.json 의 옮긴 주소마다 안내 페이지(src/layout/moved.html)와 nginx 301 규칙을 만든다.
- 페이지 안의 {{> 이름}} 자리에 src/components/이름.html 을 넣는다.
- 메뉴(config/menu.json) → PC 메뉴 · 모바일 메뉴 · 푸터 링크를 만든다.
- 회사 정보(config/site.json) → {{site.키}} 자리를 채운다.
- CSS 는 css/site.css(목차)의 @import 순서대로, JS 는 js/site.js 틀에 core.js + modules/*.js 를 넣어
  각각 한 파일로 묶고, 파일 이름에 내용 해시를 붙인다(캐시를 오래 잡아도 안전).
- 결과는 OS 와 상관없이 LF · UTF-8.

사용: python tools/build.py                                운영용 → dist/
      python tools/build.py --base g2row-site --preview     GitHub Pages 미리보기용 (하위 경로 + 검색엔진 차단)
"""
from __future__ import annotations

import argparse
import hashlib
import html as html_lib
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
LAYOUT = SRC / "layout"
PAGES = SRC / "pages"
COMPONENTS = SRC / "components"
ASSETS = SRC / "assets"
CSS_DIR = ASSETS / "css"
JS_DIR = ASSETS / "js"
CONFIG = ROOT / "config"
DIST = ROOT / "dist"

COPY_DIRS = ("img", "fonts", "docs", "video")  # 그대로 복사하는 자산 폴더
EXTRA_BUNDLES = {"exp"}        # 페이지 meta "extra" 로 붙이는 전용 CSS·JS (css/exp.css · js/exp.js)

BASE = ""        # --base
PREVIEW = False  # --preview


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def write(p: Path, text: str) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8", newline="\n")


def fail(msg: str) -> None:
    raise SystemExit("빌드 중단: " + msg)


esc = lambda s: html_lib.escape(s, quote=True)


# ---------------------------------------------------------------- 페이지 파일
META_RE = re.compile(r"<!--meta\n(\{.*?\})\n-->\n", re.S)


def parse_page(text: str, where: Path) -> tuple[dict, str]:
    """<!--meta {json} --> 와 본문을 나눈다. 본문 끝의 줄바꿈 1개는 파일 끝 표시라 뺀다."""
    m = META_RE.match(text)
    if not m:
        fail(f"페이지 맨 위에 <!--meta {{..}} --> 가 없습니다: {where}")
    try:
        meta = json.loads(m.group(1))
    except json.JSONDecodeError as e:
        fail(f"meta JSON 오류 ({where}): {e}")
    body = text[m.end():]
    if body.endswith("\n"):
        body = body[:-1]
    for k in ("path", "title", "desc"):
        if not meta.get(k):
            fail(f"meta 에 {k} 가 없습니다: {where}")
    return meta, body


PATH_RE = re.compile(r"/(?:[a-z0-9\-]+/)*")  # 사이트 안 주소 형식: "/" · "/gear/pc/"


def name_ok(page_file: Path, url_path: str) -> tuple[bool, str]:
    """파일 이름이 주소와 맞는지. 주소는 meta path 가 정하고, 파일 이름은 찾기 쉽게 주소를 따른다.

    - "/"                         → home.html
    - 폴더 이름으로 시작하는 주소   → 나머지 부분을 - 로 이은 이름, 나머지가 없으면 index.html
        education/basic.html = /education/basic/ · solutions/industry-food-experience.html = /solutions/industry-food/experience/
    - 그 밖                         → 주소 전체를 - 로 이은 이름   (services/consulting.html = /consulting/)
    """
    segs = [s for s in url_path.strip("/").split("/") if s]
    folder = page_file.parent.relative_to(PAGES).as_posix()
    folder = "" if folder == "." else folder
    if not segs:
        want = {"home"}
    else:
        want = {"-".join(segs)}
        if folder and segs[0] == folder:
            want.add("-".join(segs[1:]) or "index")
    return page_file.stem in want, " 또는 ".join(sorted(f"{w}.html" for w in want))


def load_pages() -> list[tuple[str, dict, str]]:
    """(위치 표시, meta, 본문) 목록 — src/pages/**/*.html + config/redirects.json 의 이전 안내 페이지."""
    out = []
    for page_file in sorted(PAGES.rglob("*.html")):
        where = page_file.relative_to(ROOT).as_posix()
        meta, body = parse_page(read(page_file), page_file)
        if not PATH_RE.fullmatch(meta["path"]):
            fail(f'meta path 는 "/주소/" 형식(영문 소문자·숫자·-)이어야 합니다: {meta["path"]} ({where})')
        ok, want = name_ok(page_file, meta["path"])
        if not ok:
            fail(f"파일 이름이 주소와 맞지 않습니다: {where} (path {meta['path']}) → {want} 로 바꾸세요")
        if meta.get("moved_to"):
            fail(f"옮긴 주소는 페이지 대신 config/redirects.json 에 적습니다 ({where})")
        out.append((where, meta, body))

    moved_tpl = read(LAYOUT / "moved.html")
    redirects = json.loads(read(CONFIG / "redirects.json")).get("items", [])
    for r in redirects:
        where = f"config/redirects.json ({r.get('from')})"
        for k in ("from", "to", "label"):
            if not r.get(k):
                fail(f"{k} 가 없습니다: {where}")
        for k in ("from", "to"):
            # nginx 설정 파일(g2row-redirects.conf)에 그대로 들어가므로 사이트 안 주소 형식만 허용한다
            if not PATH_RE.fullmatch(r[k]) or r[k] == "/":
                fail(f'{k} 는 "/주소/" 형식(영문 소문자·숫자·-)이어야 합니다: {r[k]} ({where})')
        label = r["label"]
        meta = {
            "path": r["from"],
            "title": f"{esc(label)} — 새 주소로 옮겼습니다 | G2ROW",
            "desc": f"{esc(label)} 안내는 새 주소({r['to']})로 옮겼습니다. 새 주소로 자동 이동합니다.",
            "noindex": True,
            "moved_to": r["to"],
        }
        if r.get("nav"):
            meta["nav"] = r["nav"]
        body = moved_tpl.replace("{{LABEL}}", esc(label)).replace("{{TO}}", r["to"])
        if body.endswith("\n"):
            body = body[:-1]
        out.append((where, meta, body))
    return out


def load_layout() -> str:
    base = read(LAYOUT / "base.html")

    def sub(m: re.Match) -> str:
        f = LAYOUT / f"{m.group(1)}.html"
        if not f.exists():
            fail(f"없는 layout 조각: {f.name}")
        return read(f)

    return re.sub(r"\{\{include:([a-z0-9\-_]+)\}\}", sub, base)


# ---------------------------------------------------------------- config (site.json · menu.json)
TOKEN = re.compile(r"\{\{((?:site|menu)\.[^{}|@]+)(?:@([^{}|]*))?(?:\|([^{}]*))?\}\}")
GEN_TOKEN = re.compile(r"\{\{gen\.([^{}]+)\}\}")


def flatten(d: dict, prefix: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for k, v in d.items():
        if k.startswith("_"):
            continue  # "_설명" 같은 주석 키
        key = f"{prefix}.{k}"
        if isinstance(v, dict):
            out.update(flatten(v, key))
        elif isinstance(v, (str, int, float)):
            out[key] = str(v)
    return out


def load_config() -> tuple[dict, dict[str, str], dict[str, str]]:
    site = json.loads(read(CONFIG / "site.json"))
    menu = json.loads(read(CONFIG / "menu.json"))
    values = {**flatten(site, "site"), **flatten({"cta": menu["cta"]}, "menu")}

    for k, v in values.items():
        if k.startswith("site.channels.") and v and not v.startswith("https://"):
            fail(f"site.json {k} 는 https:// 로 시작해야 합니다: {v}")
    url = site.get("site", {}).get("url", "")
    if url and (not re.fullmatch(r"https?://[A-Za-z0-9.\-:]+", url)):
        fail(f'site.json site.url 은 "https://도메인" 형식(끝에 / 없이)이어야 합니다: {url}')

    chev = read(LAYOUT / "nav-chevron.svg").strip()
    desktop, mobile, keys, mids = [], [], set(), set()
    for g in menu["nav"]:
        for f in ("key", "label", "href", "mobile_id", "items"):
            if not g.get(f):
                fail(f"menu.json nav 항목에 {f} 가 없습니다: {g.get('label', g)}")
        if g["key"] in keys or g["mobile_id"] in mids:
            fail(f"menu.json nav 의 key / mobile_id 가 겹칩니다: {g['key']}")
        keys.add(g["key"])
        mids.add(g["mobile_id"])
        lis, links = [], []
        for it in g["items"]:
            inner = esc(it["label"])
            if it.get("desc"):
                inner = f"<b>{inner}</b><span>{esc(it['desc'])}</span>"
            lis.append(f'          <li><a href="{esc(it["href"])}">{inner}</a></li>\n')
            links.append(f'          <a href="{esc(it["href"])}">{esc(it.get("mobile_label", it["label"]))}</a>\n')
        label = esc(g["label"])
        desktop.append(
            '      <div class="nav__item">\n'
            f'        <a class="nav__link" data-nav="{esc(g["key"])}" href="{esc(g["href"])}">{label}{chev}</a>\n'
            f'        <ul class="nav__menu" aria-label="{label} 하위 메뉴">\n'
            + "".join(lis)
            + "        </ul>\n"
            "      </div>\n"
        )
        mid = esc(g["mobile_id"])
        mobile.append(
            '      <div class="mobile-menu__group">\n'
            f'        <button class="mobile-menu__toggle" type="button" aria-expanded="false" aria-controls="{mid}">{label}{chev}</button>\n'
            f'        <div class="mobile-menu__sub" id="{mid}" hidden>\n'
            + "".join(links)
            + "        </div>\n"
            "      </div>\n"
        )
    gen = {"nav_desktop": "\n".join(desktop), "nav_mobile": "\n".join(mobile)}

    for grp in menu.get("footer", []):
        lines = []
        for ln in grp["links"]:
            if ln.get("type") == "brochure":
                lines.append(f'          <button class="footer__trigger" type="button" data-brochure-open>{esc(ln["label"])}</button>')
            else:
                lines.append(f'          <a href="{esc(ln["href"])}">{esc(ln["label"])}</a>')
        gen[f"footer_links.{grp['title']}"] = "\n".join(lines)
    return site, values, gen


def apply_config(html: str, values: dict[str, str], gen: dict[str, str], where: str) -> str:
    def sub_gen(m: re.Match) -> str:
        if m.group(1) not in gen:
            fail(f"없는 생성 항목 {{{{gen.{m.group(1)}}}}} ({where}) — menu.json footer 의 title 을 확인하세요")
        return gen[m.group(1)]

    def sub_val(m: re.Match) -> str:
        key, link_text, fallback = m.group(1), m.group(2), m.group(3)
        if key not in values:
            fail(f"config 에 없는 값 {{{{{key}}}}} ({where})")
        v = values[key]
        if not v:
            if fallback is None:
                fail(f"{key} 값이 비어 있고 대체문구도 없습니다 ({where})")
            return fallback  # 템플릿 작성자가 쓴 HTML
        v = esc(v)
        if link_text is not None:
            return f'<a href="{v}" target="_blank" rel="noopener">{link_text}</a>'
        return v

    html = GEN_TOKEN.sub(sub_gen, html)
    return TOKEN.sub(sub_val, html)


# ---------------------------------------------------------------- 하위 경로(--base)
TOP_DIRS: list[str] = []  # 페이지 주소의 첫 부분들 (build() 에서 채움)


def top_dirs() -> list[str]:
    return ["assets", "api"] + TOP_DIRS


def with_base_html(html: str) -> str:
    if not BASE:
        return html
    # 속성 이름과 상관없이 "/" 로 시작하는 값(사이트 안 주소)에 BASE 를 붙인다
    #   href · src · poster · content(og:image) · data-ax-full(사례집 확대 이미지) 등
    html = re.sub(r'(\s[a-zA-Z][a-zA-Z0-9:_-]*=")/(?!/)', lambda m: m.group(1) + BASE + "/", html)
    # srcset 은 "주소 1x, 주소 2x" 처럼 여러 개라 두 번째부터도 붙인다 (첫 번째는 위에서 처리)
    return re.sub(
        r'(\ssrcset=")([^"]*)"',
        lambda m: m.group(1) + re.sub(r"(,\s*)/(?!/)", lambda n: n.group(1) + BASE + "/", m.group(2)) + '"',
        html,
    )


def with_base_text(text: str) -> str:
    """JS·CSS 문자열 안의 "/assets/…" · "/api/…" · "/contact/…" 같은 사이트 내부 경로 앞에 BASE 를 붙인다."""
    if not BASE:
        return text
    names = "|".join(map(re.escape, top_dirs()))
    return re.sub(r"""(?<=["'(])/(?=(?:""" + names + r""")[/?"')#])""", BASE + "/", text)


# ---------------------------------------------------------------- CSS · JS 묶기
def bundle_css() -> str:
    """css/site.css(목차)의 @import 를 파일 내용으로 바꿔 한 파일로. 목차의 주석·빈 줄은 결과에 넣지 않는다."""
    out, seen = [], set()
    for no, line in enumerate(read(CSS_DIR / "site.css").splitlines(), 1):
        s = line.strip()
        if not s or (s.startswith("/*") and s.endswith("*/")):
            continue
        if s.startswith("@charset"):
            out.append(line + "\n")
            continue
        m = re.fullmatch(r'@import\s+"([^"]+)";', s)
        if not m:
            fail(f"css/site.css {no}행: 목차에는 @import 만 쓸 수 있습니다 → {s}")
        f = (CSS_DIR / m.group(1)).resolve()
        if CSS_DIR.resolve() not in f.parents or not f.is_file():
            fail(f"css/site.css {no}행: 파일이 없습니다 → {m.group(1)}")
        if f in seen:
            fail(f"css/site.css {no}행: 같은 파일을 두 번 불러옵니다 → {m.group(1)}")
        seen.add(f)
        out.append(read(f))
    standalone = {(CSS_DIR / f"{n}.css").resolve() for n in EXTRA_BUNDLES} | {(CSS_DIR / "site.css").resolve()}
    unused = {p.resolve() for p in CSS_DIR.rglob("*.css")} - seen - standalone
    if unused:
        fail("css/site.css 목차에 없는 CSS 파일: " + ", ".join(sorted(p.relative_to(CSS_DIR).as_posix() for p in unused)))
    return "".join(out)


def bundle_js() -> str:
    """js/site.js(바깥 틀)의 `// @modules` 줄 자리에 core.js → modules/*.js(이름순).

    모든 모듈은 한 함수 안에서 차례로 실행된다. 파일 이름 앞 번호 = 실행 순서.
    """
    wrapper = read(JS_DIR / "site.js")
    marker = "// @modules\n"
    if wrapper.count(marker) != 1:
        fail("js/site.js 에 '// @modules' 줄이 한 번 있어야 합니다")
    parts = [read(JS_DIR / "core.js")] + [read(p) for p in sorted((JS_DIR / "modules").glob("*.js"))]
    return wrapper.replace(marker, "".join(parts))


def hashed(text: str, sub: str, stem: str, ext: str) -> str:
    data = text.encode("utf-8")
    name = f"{stem}.{hashlib.sha256(data).hexdigest()[:10]}.{ext}"
    write(DIST / "assets" / sub / name, text)
    return f"/assets/{sub}/{name}"


def copy_assets() -> dict[str, str]:
    for sub in COPY_DIRS:
        if (ASSETS / sub).exists():
            shutil.copytree(ASSETS / sub, DIST / "assets" / sub)
    urls = {
        "CSS": hashed(with_base_text(bundle_css()), "css", "site", "css"),
        "JS": hashed(with_base_text(bundle_js()), "js", "site", "js"),
        "CONFIG_JS": hashed(with_base_text(read(CONFIG / "public.js")), "js", "config", "js"),
    }
    for n in sorted(EXTRA_BUNDLES):
        urls[f"{n}.css"] = hashed(with_base_text(read(CSS_DIR / f"{n}.css")), "css", n, "css")
        urls[f"{n}.js"] = hashed(with_base_text(read(JS_DIR / f"{n}.js")), "js", n, "js")
    return urls


# ---------------------------------------------------------------- 보안 검사 (CSP)
# 운영 nginx 의 CSP 는 script-src 'self' · style-src 'self' 라서 아래 코드는 브라우저가 실행하지 않는다.
# 화면이 조용히 깨지지 않도록 빌드 단계에서 막는다. 해결: JS 는 js/modules/, 스타일은 css/ 에 클래스로.
SCRIPT_TAG = re.compile(r"<script\b([^>]*)>", re.I)
DATA_TYPES = ('type="application/json"', 'type="application/ld+json"')


def check_csp(html: str, where: str) -> None:
    for attrs in SCRIPT_TAG.findall(html):
        if "src=" not in attrs and not any(t in attrs for t in DATA_TYPES):
            fail(f"인라인 <script> 는 쓸 수 없습니다(CSP) — js/modules/ 로 옮기세요 ({where})")
    if re.search(r"<[a-zA-Z][^>]*\sstyle=\"", html):
        fail(f'style="" 속성은 쓸 수 없습니다(CSP) — css 에 클래스로 옮기세요 ({where})')
    m = re.search(r"<[a-zA-Z][^>]*\son[a-z]+=\"", html)
    if m:
        fail(f"onclick 같은 인라인 이벤트는 쓸 수 없습니다(CSP) — js 에서 addEventListener 로 ({where})")
    if re.search(r"""(?:href|src|action)=["']\s*javascript:""", html, re.I):
        fail(f"javascript: 주소는 쓸 수 없습니다 ({where})")


# ---------------------------------------------------------------- nginx 301 (이전 안내 페이지)
REDIRECTS_CONF = ROOT / "deploy" / "nginx" / "g2row-redirects.conf"


def redirects_conf(pages: list[tuple[str, dict]]) -> str:
    lines = [
        "# G2ROW 옮긴 주소 → 새 주소 301 — /etc/nginx/snippets/g2row-redirects.conf",
        "# ※ tools/build.py 가 config/redirects.json 으로 자동 생성한다. 직접 고치지 말 것.",
        "# 쿼리(utm 등)는 그대로 넘긴다. g2row.conf 의 server { } 안, 다른 location 보다 먼저 include 한다.",
        "",
    ]
    for path, meta in pages:
        if meta.get("moved_to"):
            p = re.escape(path.rstrip("/"))
            lines.append(f"location ~ ^{p}(/|/index\\.html)?$ {{ return 301 {meta['moved_to']}$is_args$args; }}")
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------- 빌드
def build() -> None:
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    layout = load_layout()
    site, values, gen = load_config()
    for k in gen:
        if k.startswith("footer_links.") and "{{gen." + k + "}}" not in layout:
            fail(f"menu.json footer 묶음 '{k.split('.', 1)[1]}' 을 넣을 자리가 footer.html 에 없습니다")
    components = {p.stem: read(p) for p in COMPONENTS.glob("*.html")} if COMPONENTS.exists() else {}
    pages = load_pages()
    TOP_DIRS[:] = sorted({m["path"].strip("/").split("/")[0] for _, m, _ in pages} - {""})
    urls = copy_assets()
    site_url = site.get("site", {}).get("url", "")
    nav_keys = {g["key"] for g in json.loads(read(CONFIG / "menu.json"))["nav"]}

    seen: dict[str, str] = {}
    written: list[tuple[str, dict]] = []
    for where, meta, body in pages:
        url_path = meta["path"]
        if url_path in seen:
            fail(f"같은 주소(path {url_path})가 두 번 나옵니다: {seen[url_path]} · {where}")
        seen[url_path] = where
        if meta.get("nav") and meta["nav"] not in nav_keys:
            fail(f"meta nav '{meta['nav']}' 가 menu.json 에 없습니다 ({where})")
        extra = meta.get("extra", "")
        if extra and extra not in EXTRA_BUNDLES:
            fail(f"meta extra '{extra}' 는 없는 전용 묶음입니다 ({where})")

        def sub_component(m: re.Match) -> str:
            key = m.group(1)
            if key not in components:
                fail(f"없는 component: {key} ({where})")
            return components[key]

        body = re.sub(r"\{\{>\s*([a-z0-9\-_]+)\s*\}\}", sub_component, body)

        repl = {
            "TITLE": meta["title"],
            "DESC": meta["desc"],
            "BODYCLASS": meta.get("bodyclass", ""),
            # 이전 안내 페이지는 <head> 의 meta refresh 로 새 주소로 보낸다(서버 301 이 없을 때의 대비책).
            # SEO 단계에서 canonical · og:url 도 이 자리에 들어간다.
            "HEAD_TAGS": f'<meta http-equiv="refresh" content="0; url={BASE}{meta["moved_to"]}">' if meta.get("moved_to") else "",
            "NOINDEX": '<meta name="robots" content="noindex, nofollow">' if (meta.get("noindex") or PREVIEW) else "",
            "PAGE_CSS": f'<link rel="stylesheet" href="{urls[extra + ".css"]}">' if extra else "",
            "PAGE_JS": f'<script src="{urls[extra + ".js"]}" defer></script>' if extra else "",
            "CSS": urls["CSS"],
            "JS": urls["JS"],
            "CONFIG_JS": urls["CONFIG_JS"],
        }
        html = layout
        for k, v in repl.items():
            if k != "BODY":
                html = html.replace("{{" + k + "}}", v)
        html = apply_config(html, values, gen, where)
        body = apply_config(body, values, gen, where)

        # 현재 메뉴 표시 (상단 메뉴 칸에만)
        nav = meta.get("nav", "")
        if nav:
            html = html.replace(f'class="nav__link" data-nav="{nav}" href=', f'class="nav__link" data-nav="{nav}" aria-current="page" href=', 1)

        html = html.replace("{{BODY}}", body, 1)
        leftover = sorted(set(re.findall(r"\{\{(?:[A-Z_]+|include:[^}]+|gen\.[^}]+|(?:site|menu)\.[^}]+|>[^}]+)\}\}", html)))
        if leftover:
            fail(f"치환되지 않은 자리표시: {leftover} ({where})")
        check_csp(html, where)

        write(DIST / url_path.strip("/") / "index.html", with_base_html(html))
        written.append((url_path, meta))

    # ---- nginx 301 규칙 (서버 설정 파일 — dist 가 아니라 deploy/ 에 쓴다)
    if not PREVIEW:
        conf = redirects_conf(written)
        if not REDIRECTS_CONF.exists() or read(REDIRECTS_CONF) != conf:
            write(REDIRECTS_CONF, conf)
            print(f"갱신: {REDIRECTS_CONF.relative_to(ROOT).as_posix()} — 서버 반영 필요")

    # ---- robots · sitemap
    if PREVIEW:
        write(DIST / "robots.txt", "User-agent: *\nDisallow: /\n")
    else:
        indexable = sorted(p for p, m in written if not m.get("noindex"))
        if site_url:
            urls_xml = "".join(
                f"  <url><loc>{site_url}{p}</loc><changefreq>monthly</changefreq>"
                f"<priority>{'1.0' if p == '/' else '0.7'}</priority></url>\n"
                for p in indexable
            )
            write(
                DIST / "sitemap.xml",
                '<?xml version="1.0" encoding="UTF-8"?>\n'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                f"{urls_xml}</urlset>\n",
            )
            write(DIST / "robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {site_url}/sitemap.xml\n")
        else:
            write(DIST / "robots.txt", "User-agent: *\nAllow: /\n")

    mode = "미리보기(noindex·robots 차단" + (f"·경로 {BASE}/" if BASE else "") + ")" if PREVIEW else "운영"
    print(f"{mode} 빌드 완료: 페이지 {len(written)}개 → {DIST.relative_to(ROOT)}/")


if __name__ == "__main__":
    for stream in (sys.stdout, sys.stderr):  # 윈도우 콘솔(cp949)에서 한글·'—' 깨짐 방지
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="G2ROW 사이트 빌드")
    ap.add_argument("--base", default="", help='하위 경로 (예: "g2row-site")')
    ap.add_argument("--preview", action="store_true", help="검색엔진 차단 미리보기 빌드")
    args = ap.parse_args()
    base = args.base.strip().strip("/")  # 윈도우 Git Bash 는 /로 시작하는 인자를 경로로 바꿔 버려서 앞 / 없이도 받는다
    base = "/" + base if base else ""
    if base and not re.fullmatch(r"(/[A-Za-z0-9._-]+)+", base):
        raise SystemExit(f'--base 는 "이름" 형식이어야 합니다: {args.base}')
    BASE, PREVIEW = base, args.preview
    build()
