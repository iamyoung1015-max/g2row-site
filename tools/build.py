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

사용: python tools/build.py
"""
from __future__ import annotations

import hashlib
import json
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

SITE_URL = ""  # 도메인이 정해지면 "https://g2row.co.kr" 처럼 채운다. 비어 있으면 canonical·sitemap 을 만들지 않는다


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def write(p: Path, text: str) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8", newline="\n")


def digest(paths: list[Path]) -> str:
    h = hashlib.sha256()
    for p in sorted(paths):
        h.update(p.read_bytes())
    return h.hexdigest()[:10]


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

    def hashed(src: Path, sub: str, stem: str, ext: str) -> str:
        name = f"{stem}.{digest([src])}.{ext}"
        shutil.copy2(src, DIST / "assets" / sub / name)
        return f"/assets/{sub}/{name}"

    return {
        "CSS": hashed(ASSETS / "css" / "site.css", "css", "site", "css"),
        "JS": hashed(ASSETS / "js" / "site.js", "js", "site", "js"),
        "CONFIG_JS": hashed(PUBLIC_CONFIG, "js", "config", "js"),
    }


def build() -> None:
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    layout = load_layout()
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
            "NOINDEX": "" if not meta.get("noindex") else '<meta name="robots" content="noindex, nofollow">',
            "BODYCLASS": meta.get("bodyclass", ""),
        }
        for k, v in repl.items():
            html = html.replace("{{" + k + "}}", v)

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

        write(DIST / url_path.strip("/") / "index.html", html)
        written.append((url_path, meta["title"]))

    # ---- sitemap / robots
    if SITE_URL:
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
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # 윈도우 콘솔(cp949)에서 '—' 출력 오류 방지
    build()
