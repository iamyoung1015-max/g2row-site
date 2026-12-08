  /* --------------------------------------------------- 5) 옵션·금액 계산기 */
  var calc = $("#calc");
  if (calc) {
    var DATA = {
      basic:    { label: "초급 · 4주 기본",   base: 3000000, extra: 1000000 },
      advanced: { label: "고급 · 4주 심화",   base: null,    extra: null }
    };
    var SERVER = {
      none:     { label: "서버 별도 없음 (보유 PC에 설치)", price: 0 },
      mini:     { label: "미니PC", price: 814270 },
      standard: { label: "보급형 (표준 권고)", price: 1749690 },
      high:     { label: "고급형", price: 3086250 }
    };
    var outTotal = $("#calc-total");
    var outBreak = $("#calc-breakdown");
    var outSum = $("#calc-sum");
    var outNote = $("#calc-note-tbd");
    var cta = $("#calc-cta");

    function checked(name) {
      var el = calc.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : null;
    }

    function render() {
      var course = checked("course") || "basic";
      var n = parseInt(checked("headcount") || "1", 10);
      var server = checked("server") || "standard";
      var c = DATA[course];
      var s = SERVER[server];

      var edu = null;
      if (c && c.base !== null) edu = c.base + (n - 1) * c.extra;

      // 합계
      if (edu === null) {
        outTotal.textContent = "상담 후 안내";
        outTotal.classList.add("calc__total--tbd");
        outNote.hidden = false;
      } else {
        outTotal.textContent = won(edu + s.price);
        outTotal.classList.remove("calc__total--tbd");
        outNote.hidden = true;
      }

      // 내역
      outBreak.innerHTML = "";
      function row(label, value, isTbd) {
        var div = document.createElement("div");
        var dt = document.createElement("dt");
        var dd = document.createElement("dd");
        dt.textContent = label;
        dd.textContent = value;
        if (isTbd) dd.style.color = "#cfe0f8";
        div.appendChild(dt); div.appendChild(dd);
        outBreak.appendChild(div);
      }
      if (edu === null) {
        row("교육비", "상담 후 안내", true);
      } else if (n === 1) {
        row("교육비 1인", won(edu));
      } else {
        row("교육비 " + n + "인", won(edu));
      }
      if (server === "none") {
        row("서버", "없음 · 설치비 상담 후 안내", true);
      } else {
        row("서버 " + s.label, won(s.price));
      }

      // 요약 문구
      outSum.textContent =
        c.label + " · " + n + "명 · " +
        (server === "none" ? "서버 별도 없음" : s.label) +
        (edu === null ? " — 교육비는 상담에서 확정합니다" : "");

      // CTA 파라미터
      if (cta) {
        cta.href = "/contact/?course=" + encodeURIComponent(course) +
                   "&n=" + n + "&server=" + encodeURIComponent(server);
      }
    }

    calc.addEventListener("change", function (e) {
      if (e.target && e.target.name) render();
    });
    render();
  }

