#!/usr/bin/env python3
"""G2ROW 사업 사이트 빌드 스크립트.

frontend/ 의 공통 틀·페이지·조각과 config/ 의 공개 설정을 조립해 dist/ 로 내보낸다.
- frontend/layout/base.html 의 {{include:이름}} 자리에 layout/이름.html 을 넣는다.
- frontend/pages/<메뉴 폴더>/index.html 을 하나씩 읽어 페이지를 만든다.
  (home/ 은 홈 "/" — 폴더 위치와 페이지 meta 의 path 가 다르면 빌드를 멈춘다)
- 페이지 안의 {{> 이름}} 자리에 frontend/components/이름.html 을 넣는다.
- 자산 파일 이름에 내용 해시를 붙여 캐시를 오래 잡아도 안전하게 만든다.
- 외부 CDN·프레임워크 없이 동작한다(폰트만 자체 호스팅).
- 결과 파일은 OS와 상관없이 LF 줄바꿈 · UTF-8 로 쓴다(리눅스 운영 서버와 동일).

사용: python tools/build.py                                  운영용 (서버 루트 / 에 올림)
      python tools/build.py --base g2row-site --preview       GitHub Pages 미리보기용
        --base    : 사이트가 하위 경로에 있을 때 그 경로. 모든 내부 링크·자산·JS 경로 앞에 붙인다
        --preview : 모든 페이지 noindex + robots.txt 전체 차단 (검색엔진에 미리보기가 노출되지 않게)
"""
from __future__ import annotations

import hashlib
import html as html_lib
import json
import argparse
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONT = ROOT / "frontend"
LAYOUT = FRONT / "layout"
PAGES = FRONT / "pages"
COMPONENTS = FRONT / "components"
ASSETS = FRONT / "assets"
PUBLIC_CONFIG = ROOT / "config" / "public.js"
DIST = ROOT / "dist"

HOME_FOLDER = "home"  # pages/home/ = "/"

BASE = ""        # --base (예: "/g2row-site"). 운영 빌드는 빈 값
PREVIEW = False  # --preview

SITE_URL = ""  # 도메인이 정해지면 "https://g2row.co.kr" 처럼 채운다. 비어 있으면 canonical·sitemap 을 만들지 않는다


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def write(p: Path, text: str) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8", newline="\n")


def parse_page(text: str, where: Path) -> tuple[dict, str]:
    """<!--meta {json} --> 헤더와 본문을 분리한다."""
    m = re.match(r"\s*<!--meta\s*(\{.*?\})\s*-->\s*", text, re.S)
    if not m:
        raise SystemExit(f"페이지에 <!--meta {{..}} --> 헤더가 없습니다: {where}")
    meta = json.loads(m.group(1))
    return meta, text[m.end():]


def expected_path(page_file: Path) -> str:
    """pages/education/basic/index.html -> /education/basic/ , pages/home/index.html -> /"""
    rel = page_file.parent.relative_to(PAGES).as_posix()
    return "/" if rel == HOME_FOLDER else f"/{rel}/"


def load_layout() -> str:
    base = read(LAYOUT / "base.html")

    def sub_include(m: re.Match) -> str:
        f = LAYOUT / f"{m.group(1)}.html"
        if not f.exists():
            raise SystemExit(f"없는 layout 조각: {f.name}")
        return read(f)

    # 조각 파일은 끝에 줄바꿈이 있으므로 자리표시 줄의 줄바꿈과 겹치지 않게 함께 바꾼다
    return re.sub(r"\{\{include:([a-z0-9\-_]+)\}\}\n?", sub_include, base)


# ---------------------------------------------------------------- config (site.json · menu.json)
CONFIG = ROOT / "config"

# {{site.키}} · {{site.키|대체문구}} · {{site.키@링크문구|대체문구}} · {{menu.cta.키}} · {{gen.이름}}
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


def load_config() -> tuple[dict[str, str], dict[str, str]]:
    """값 표(site.* · menu.cta.*)와 생성 HTML 표(gen.*)를 만든다."""
    site = json.loads(read(CONFIG / "site.json"))
    menu = json.loads(read(CONFIG / "menu.json"))
    values = {**flatten(site, "site"), **flatten({"cta": menu["cta"]}, "menu")}

    for k, v in values.items():
        if k.startswith("site.channels.") and v and not v.startswith("https://"):
            raise SystemExit(f"{k} 는 https:// 로 시작해야 합니다: {v}")

    esc = lambda s: html_lib.escape(s, quote=True)
    nav_header, nav_mobile = [], []
    footer: dict[str, list[str]] = {}
    for it in menu["items"]:
        is_brochure = it.get("type") == "brochure"
        if not is_brochure:
            for f in ("key", "href", "label"):
                if not it.get(f):
                    raise SystemExit(f"menu.json 항목에 {f} 가 없습니다: {it}")
        if not is_brochure and it.get("header", True):
            nav_header.append(
                f'      <a class="nav__link" data-nav="{esc(it["key"])}" href="{esc(it["href"])}">{esc(it["label"])}</a>'
            )
        if not is_brochure and it.get("mobile", True):
            nav_mobile.append(
                f'      <a data-nav="{esc(it["key"])}" href="{esc(it["href"])}">{esc(it.get("mobile_label", it["label"]))}</a>'
            )
        ft = it.get("footer")
        if ft:
            label = esc(ft.get("label", it["label"]))
            if is_brochure:
                line = f'          <button class="footer__trigger" type="button" data-brochure-open>{label}</button>'
            else:
                line = f'          <a href="{esc(it["href"])}">{label}</a>'
            footer.setdefault(ft["group"], []).append(line)

    gen = {"nav_header": "\n".join(nav_header), "nav_mobile": "\n".join(nav_mobile)}
    for group, lines in footer.items():
        gen[f"footer_links.{group}"] = "\n".join(lines)
    return values, gen


def apply_config(html: str, values: dict[str, str], gen: dict[str, str], where: str) -> str:
    def sub_gen(m: re.Match) -> str:
        if m.group(1) not in gen:
            raise SystemExit(f"없는 생성 항목 {{{{gen.{m.group(1)}}}}} ({where}) — menu.json 의 footer group 이름을 확인하세요")
        return gen[m.group(1)]

    def sub_val(m: re.Match) -> str:
        key, link_text, fallback = m.group(1), m.group(2), m.group(3)
        if key not in values:
            raise SystemExit(f"config 에 없는 값 {{{{{key}}}}} ({where})")
        v = values[key]
        if not v:
            if fallback is None:
                raise SystemExit(f"{key} 값이 비어 있고 대체문구도 없습니다 ({where})")
            return fallback  # 대체문구는 템플릿 작성자가 쓴 HTML 이므로 그대로
        v = html_lib.escape(v, quote=True)
        if link_text is not None:
            return f'<a href="{v}" target="_blank" rel="noopener">{link_text}</a>'
        return v

    html = GEN_TOKEN.sub(sub_gen, html)
    return TOKEN.sub(sub_val, html)


def check_footer_groups(layout: str, gen: dict[str, str]) -> None:
    for k in gen:
        if k.startswith("footer_links.") and "{{gen." + k + "}}" not in layout:
            raise SystemExit(f"menu.json 의 footer group '{k.split('.', 1)[1]}' 을 넣을 자리가 footer.html 에 없습니다")


def copy_assets() -> dict[str, str]:
    (DIST / "assets" / "css").mkdir(parents=True)
    (DIST / "assets" / "js").mkdir(parents=True)
    (DIST / "assets" / "fonts").mkdir(parents=True)
    shutil.copytree(ASSETS / "img", DIST / "assets" / "img")
    if (ASSETS / "docs").exists():
        shutil.copytree(ASSETS / "docs", DIST / "assets" / "docs")
    for f in (ASSETS / "fonts").iterdir():
        if f.is_file():
            shutil.copy2(f, DIST / "assets" / "fonts" / f.name)

    def hashed_text(text: str, sub: str, stem: str, ext: str) -> str:
        data = text.encode("utf-8")
        name = f"{stem}.{hashlib.sha256(data).hexdigest()[:10]}.{ext}"
        (DIST / "assets" / sub / name).write_bytes(data)
        return f"/assets/{sub}/{name}"

    return {
        "CSS": hashed_text(bundle_css(), "css", "site", "css"),
        "JS": hashed_text(with_base_js(bundle_js()), "js", "site", "js"),
        "CONFIG_JS": hashed_text(with_base_js(read(PUBLIC_CONFIG)), "js", "config", "js"),
    }


# ---------------------------------------------------------------- 하위 경로(--base) 처리
def top_dirs() -> list[str]:
    """사이트 안 절대 경로의 첫 부분: assets · api · 페이지 폴더들 (JS 문자열 치환 대상)."""
    pages = sorted(p.name for p in PAGES.iterdir() if p.is_dir() and p.name != HOME_FOLDER)
    return ["assets", "api"] + pages


def with_base_html(html: str) -> str:
    """href="/..." · src="/..." · content="/..." 앞에 BASE 를 붙인다 (//로 시작하는 외부 주소는 제외)."""
    if not BASE:
        return html
    return re.sub(r'(\s(?:href|src|action|content)=")/(?!/)', lambda m: m.group(1) + BASE + "/", html)


def with_base_js(text: str) -> str:
    """JS 문자열 안의 "/contact/…" · "/assets/…" · "/api/…" 같은 사이트 내부 경로 앞에 BASE 를 붙인다."""
    if not BASE:
        return text
    names = "|".join(map(re.escape, top_dirs()))
    pattern = r"""(?<=["'])/(?=(?:""" + names + r""")[/?"'])"""
    return re.sub(pattern, BASE + "/", text)


# ---------------------------------------------------------------- CSS · JS 묶기
CSS_DIR = ASSETS / "css"
JS_DIR = ASSETS / "js"


def bundle_css() -> str:
    """css/site.css(목차)의 @import 줄을 해당 파일 내용으로 바꿔 한 파일로 만든다.

    목차에는 @charset · @import · 빈 줄 · 한 줄 주석만 둔다(주석·빈 줄은 결과에 넣지 않음).
    목차 순서 = CSS 적용 순서. 반응형(responsive.css)은 덮어쓰기용이라 항상 마지막.
    """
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
            raise SystemExit(f"css/site.css {no}행: 목차에는 @import 만 쓸 수 있습니다 → {s}")
        f = (CSS_DIR / m.group(1)).resolve()
        if CSS_DIR.resolve() not in f.parents or not f.is_file():
            raise SystemExit(f"css/site.css {no}행: 파일이 없습니다 → {m.group(1)}")
        if f in seen:
            raise SystemExit(f"css/site.css {no}행: 같은 파일을 두 번 불러옵니다 → {m.group(1)}")
        seen.add(f)
        out.append(read(f))
    unused = {p.resolve() for p in CSS_DIR.rglob("*.css")} - seen - {(CSS_DIR / "site.css").resolve()}
    if unused:
        raise SystemExit("css/site.css 목차에 없는 CSS 파일: " + ", ".join(sorted(p.relative_to(CSS_DIR).as_posix() for p in unused)))
    return "".join(out)


def bundle_js() -> str:
    """js/site.js(바깥 틀)의 `// @modules` 줄 자리에 core.js → modules/*.js(이름순)를 넣는다.

    모든 모듈은 한 함수 안에서 실행되므로 core.js 의 CFG · $ · $$ · won · reduce 를 그대로 쓴다.
    모듈 사이에서 변수를 주고받지 않는다(필요하면 core.js 로 옮긴다).
    """
    wrapper = read(JS_DIR / "site.js")
    marker = "// @modules\n"
    if wrapper.count(marker) != 1:
        raise SystemExit("js/site.js 에 '// @modules' 줄이 한 번 있어야 합니다")
    parts = [read(JS_DIR / "core.js")] + [read(p) for p in sorted((JS_DIR / "modules").glob("*.js"))]
    return wrapper.replace(marker, "".join(parts))


def build() -> None:
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    layout = load_layout()
    values, gen = load_config()
    check_footer_groups(layout, gen)
    components = {p.stem: read(p) for p in COMPONENTS.glob("*.html")}
    asset_urls = copy_assets()

    page_files = sorted(PAGES.rglob("index.html"))
    seen: dict[str, Path] = {}
    written = []
    for page_file in page_files:
        meta, body = parse_page(read(page_file), page_file)

        url_path = meta["path"]
        want = expected_path(page_file)
        if url_path != want:
            raise SystemExit(
                f"폴더 위치와 meta path 가 다릅니다: {page_file.relative_to(ROOT)} "
                f"→ 폴더 기준 {want}, meta {url_path}"
            )
        if url_path in seen:
            raise SystemExit(f"같은 path 가 두 번 나옵니다: {url_path}")
        seen[url_path] = page_file

        # 공용 조각(component) 치환
        def sub_component(m: re.Match) -> str:
            key = m.group(1)
            if key not in components:
                raise SystemExit(f"없는 component: {key} ({page_file.relative_to(ROOT)})")
            out = components[key]
            fk = meta.get("form_kind", "education")
            out = out.replace("{{FORM_KIND}}", fk)
            for kind in ("education", "consulting", "build", "other"):
                out = out.replace("{{" + "SEL_" + kind.upper() + "}}", 'selected' if kind == fk else "")
            for k, v in meta.items():
                out = out.replace("{{" + k.upper() + "}}", str(v))
            return out

        body = re.sub(r"\{\{>\s*([a-z0-9\-_]+)\s*\}\}", sub_component, body)

        canonical = SITE_URL + url_path
        html = layout
        repl = {
            "TITLE": meta["title"],
            "DESC": meta["desc"],
            "BODY": body,
            "URL": url_path,
            "CANONICAL": canonical,
            "CANONICAL_TAGS": (
                f'<link rel="canonical" href="{canonical}">\n'
                f'<meta property="og:url" content="{canonical}">'
                if SITE_URL else ""
            ),
            **asset_urls,
            "OGIMG": (SITE_URL + "/assets/img/og-g2row.jpg") if SITE_URL else "/assets/img/og-g2row.jpg",
            "NOINDEX": "" if not (meta.get("noindex") or PREVIEW) else '<meta name="robots" content="noindex, nofollow">',
            "BODYCLASS": meta.get("bodyclass", ""),
        }
        for k, v in repl.items():
            html = html.replace("{{" + k + "}}", v)

        # 회사 정보·메뉴 (config/site.json · menu.json)
        html = apply_config(html, values, gen, str(page_file.relative_to(ROOT)))

        # 현재 메뉴 표시
        nav = meta.get("nav", "")

        def mark(m: re.Match) -> str:
            key = m.group(1)
            rest = m.group(2)
            if key == nav:
                return f'data-nav="{key}" aria-current="page"{rest}'
            return f'data-nav="{key}"{rest}'

        html = re.sub(r'data-nav="([a-z0-9\-]+)"([^>]*)', mark, html)

        leftover = sorted(set(re.findall(r"\{\{[^}]+\}\}", html)))
        if leftover:
            raise SystemExit(f"치환되지 않은 자리표시: {leftover} ({page_file.relative_to(ROOT)})")

        html = with_base_html(html)
        write(DIST / url_path.strip("/") / "index.html", html)
        written.append((url_path, meta["title"]))

    # ---- sitemap / robots
    if PREVIEW:
        write(DIST / "robots.txt", "User-agent: *\nDisallow: /\n")
        print("미리보기 빌드: 모든 페이지 noindex · robots.txt 전체 차단" + (f" · 경로 {BASE}/" if BASE else ""))
    elif SITE_URL:
        urls = "\n".join(
            f"  <url><loc>{SITE_URL}{p}</loc><changefreq>monthly</changefreq>"
            f"<priority>{'1.0' if p == '/' else '0.7'}</priority></url>"
            for p, _ in written
        )
        write(
            DIST / "sitemap.xml",
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f"{urls}\n</urlset>\n",
        )
        write(DIST / "robots.txt", "User-agent: *\nAllow: /\n\nSitemap: " + SITE_URL + "/sitemap.xml\n")
    else:
        write(DIST / "robots.txt", "User-agent: *\nAllow: /\n")

    print(f"built {len(written)} pages -> {DIST}")
    for p, t in written:
        print(f"  {p:22s} {t}")


if __name__ == "__main__":
    for stream in (sys.stdout, sys.stderr):  # 윈도우 콘솔(cp949)에서 '—'·한글 오류 메시지 깨짐 방지
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="G2ROW 사이트 빌드")
    ap.add_argument("--base", default="", help='하위 경로 (예: "/g2row-site")')
    ap.add_argument("--preview", action="store_true", help="검색엔진 차단 미리보기 빌드")
    args = ap.parse_args()
    base = args.base.strip().strip("/")  # "g2row-site" · "/g2row-site/" 모두 허용 (윈도우 Git Bash 는 /로 시작하는 인자를 경로로 바꿔 버림)
    base = "/" + base if base else ""
    if base and not re.fullmatch(r"(/[A-Za-z0-9._-]+)+", base):
        raise SystemExit(f'--base 는 "/이름" 형식이어야 합니다: {args.base}')
    BASE, PREVIEW = base, args.preview
    build()
