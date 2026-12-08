  /* ------------------------------------------- 2-1) 카테고리 이동 막대 현재 위치 */
  var catlinks = $$(".catnav a");
  if (catlinks.length) {
    var here = window.location.pathname.replace(/index\.html$/, "");
    if (here.length > 1 && here.slice(-1) !== "/") here += "/";
    catlinks.forEach(function (a) {
      if (a.getAttribute("aria-current")) return;
      var p = a.pathname;
      if (!p) return;
      if (p.slice(-1) !== "/") p += "/";
      if (p === here) a.setAttribute("aria-current", "page");
    });
  }

