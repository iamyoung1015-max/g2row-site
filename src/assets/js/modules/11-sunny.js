  /* ------------------------------------------------ 11) 맨 위로(TOP) & AI 상담 (써니) */
  var scrollTopBtn = $("#scroll-top");
  if (scrollTopBtn) {
    function syncScrollTop() {
      scrollTopBtn.hidden = (window.scrollY || window.pageYOffset || 0) < 240;
    }
    syncScrollTop();
    window.addEventListener("scroll", syncScrollTop, { passive: true });
    scrollTopBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  var aiOpenBtn = $("#ai-open");
  var aiDrawer = $("#ai-drawer");
  var aiBackdrop = $("#ai-backdrop");
  var aiCloseBtn = $("#ai-close");
  if (aiOpenBtn && aiDrawer) {
    var AI_URL = (CFG.AI_COUNSELOR_URL || "").trim();

    if (AI_URL) {
      aiOpenBtn.addEventListener("click", function () {
        window.open(AI_URL, "g2row_ai_counselor", "noopener");
      });
    } else {
      var aiLast = null;
      function aiIsOpen() { return aiDrawer.classList.contains("is-open"); }
      function aiOpen() {
        aiLast = document.activeElement;
        aiStarted = Date.now();
        var widthBefore = document.body.clientWidth;
        aiDrawer.removeAttribute("inert");
        aiDrawer.classList.add("is-open");
        if (aiBackdrop) aiBackdrop.classList.add("is-open");
        document.body.classList.add("ai-lock");
        // 스크롤바가 사라지며 본문 폭이 실제로 넓어진 만큼만 보정한다.
        // html{scrollbar-gutter:stable} 이 자리를 미리 잡아 두는 브라우저는 차이가 0 이라
        // 보정하지 않는다(보정하면 오히려 15px 밀린다).
        var grow = document.body.clientWidth - widthBefore;
        if (grow > 0) document.body.style.paddingRight = grow + "px";
        if (!state.started) startChat();
        window.setTimeout(function () {
          var t = state.done ? aiCloseBtn : textEl;
          if (t && t.focus) t.focus();
        }, 60);
      }
      function aiClose() {
        aiDrawer.classList.remove("is-open");
        if (aiBackdrop) aiBackdrop.classList.remove("is-open");
        document.body.classList.remove("ai-lock");
        document.body.style.paddingRight = "";
        aiDrawer.setAttribute("inert", "");
        if (aiLast && aiLast.focus) aiLast.focus();
      }

      var aiStarted = Date.now();
      var logEl = $("#sny-log");
      var chipsEl = $("#sny-chips");
      var formEl = $("#sny-form");
      var textEl = $("#sny-text");
      var sendBtn = $("#sny-send");
      var contactEl = $("#sny-contact");
      var contactSubmit = $("#sny-contact-submit");
      var barFill = $("#sny-bar-fill");
      var stepLabel = $("#sny-step-label");

      var STEP_TOTAL = 6;
      var STEP_LABELS = ["", "관심 분야", "하고 싶은 일", "규모", "범위·단가", "연락처", "확인"];
      var state = { session_id: "", step: 0, collected: {}, history: [], done: false, busy: false, started: false };
      var SEND_FAIL = "연결이 잠시 끊겼습니다. 같은 내용을 한 번 더 보내 주세요.";

      function newSessionId() {
        try {
          if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
        } catch (e) {}
        return "sny-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      }

      function scrollLog() {
        if (logEl) logEl.scrollTop = logEl.scrollHeight;
      }

      function bubble(kind, text, who) {
        var wrap = document.createElement("div");
        wrap.className = "sny__msg sny__msg--" + kind;
        if (who) {
          var label = document.createElement("p");
          label.className = "sny__who";
          label.textContent = who;
          wrap.appendChild(label);
        }
        var b = document.createElement("div");
        b.className = "sny__bubble";
        b.textContent = text;
        wrap.appendChild(b);
        logEl.appendChild(wrap);
        scrollLog();
        return wrap;
      }

      var typingEl = null;
      function typing(on) {
        if (on) {
          if (typingEl) return;
          typingEl = document.createElement("div");
          typingEl.className = "sny__msg sny__msg--bot";
          typingEl.setAttribute("aria-label", "써니가 답변을 준비하고 있습니다");
          var b = document.createElement("div");
          b.className = "sny__bubble sny__typing";
          b.innerHTML = "<i></i><i></i><i></i>";
          typingEl.appendChild(b);
          logEl.appendChild(typingEl);
          scrollLog();
        } else if (typingEl) {
          typingEl.parentNode.removeChild(typingEl);
          typingEl = null;
        }
      }

      function setProgress(step, done) {
        var cur = Math.max(1, Math.min(step || 1, STEP_TOTAL));
        if (barFill) barFill.style.width = (done ? 100 : Math.round(cur / STEP_TOTAL * 100)) + "%";
        if (stepLabel) {
          stepLabel.textContent = done
            ? "상담 완료 · 접수 확인"
            : cur + " / " + STEP_TOTAL + " · " + (STEP_LABELS[cur] || "");
        }
      }

      function renderChips(list) {
        state.lastChips = list || [];
        chipsEl.innerHTML = "";
        (list || []).forEach(function (c) {
          var el;
          if (c.href && /^(\/(?!\/)|https:\/\/)/.test(c.href)) {  // 사이트 안 경로 또는 https 만 링크로
            el = document.createElement("a");
            el.href = c.href;
            el.className = "sny__chip";
            el.textContent = c.label;
            if (c.id) el.id = c.id;
            chipsEl.appendChild(el);
            return;
          }
          el = document.createElement("button");
          el.type = "button";
          el.className = "sny__chip" + (c.strong ? " sny__chip--strong" : "");
          el.textContent = c.label;
          el.addEventListener("click", function () {
            if (state.busy) return;
            onPick(c);
          });
          chipsEl.appendChild(el);
        });
      }

      function onPick(c) {
        if (c.value === "reset") { resetChat(); return; }
        send({ message: "", quick: c.value || c.label, label: c.label });
      }

      function showContact(show, contact) {
        if (!contactEl) return;
        if (aiDrawer) aiDrawer.classList.toggle("is-form", !!show);
        contactEl.hidden = !show;
        if (formEl) formEl.hidden = !!show;
        if (show) {
          if (contact) {
            if (contact.name) $("#sny-name").value = contact.name;
            if (contact.company) $("#sny-company").value = contact.company;
            if (contact.phone) $("#sny-phone").value = contact.phone;
            if (contact.email) $("#sny-email").value = contact.email;
            if (String(contact.consent) === "1" || contact.consent === true) $("#sny-consent").checked = true;
          }
          window.setTimeout(function () { var n = $("#sny-name"); if (n) n.focus(); }, 60);
        }
      }

      function fieldErr(id, msg) {
        var input = document.getElementById(id);
        var err = document.getElementById(id + "-err");
        if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
        if (err) { err.textContent = msg || ""; err.hidden = !msg; }
        return !msg;
      }

      function clearContactErrors() {
        ["sny-name", "sny-company", "sny-phone", "sny-email", "sny-consent"].forEach(function (id) {
          fieldErr(id, "");
        });
      }

      function payload(extra) {
        var qs = new URLSearchParams(window.location.search);
        var body = {
          session_id: state.session_id,
          step: state.step,
          collected: state.collected,
          history: state.history.slice(-40),
          message: "",
          quick: "",
          elapsed_ms: Date.now() - aiStarted,
          page: window.location.pathname,
          referrer: document.referrer || "",
          utm_source: qs.get("utm_source") || "",
          utm_medium: qs.get("utm_medium") || "",
          utm_campaign: qs.get("utm_campaign") || ""
        };
        for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) body[k] = extra[k]; }
        return body;
      }

      function post(body) {
        return fetch("/api/sunny/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }).then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (json) {
            return { status: res.status, body: json };
          });
        });
      }

      function apply(r) {
        if (!r || !r.ok) {
          bubble("bot", (r && r.reply) || SEND_FAIL);
          typing(false);
          return;
        }
        state.step = r.step || state.step;
        if (r.collected_data) state.collected = r.collected_data;
        state.done = !!r.done;
        var lastMsg = bubble("bot", r.reply, "써니");
        if (state.done && lastMsg) lastMsg.classList.add("sny__msg--done");
        setProgress(r.step, state.done);
        renderChips(r.quick_replies || []);
        if (state.done) {
          showContact(false);
          if (formEl) formEl.hidden = true;
          renderChips([
            { label: "처음부터 다시 상담", value: "reset" },
            { label: "30분 상담 신청으로 이동", href: "/contact/" }
          ]);
        } else {
          showContact(!!r.ask_contact, r.contact || null);
        }
        if (r.errors) {
          if (r.errors.name) fieldErr("sny-name", r.errors.name);
          if (r.errors.company) fieldErr("sny-company", r.errors.company);
          if (r.errors.phone) fieldErr("sny-phone", r.errors.phone);
          if (r.errors.email) fieldErr("sny-email", r.errors.email);
          if (r.errors.consent) fieldErr("sny-consent", r.errors.consent);
        }
      }

      function send(extra) {
        if (state.busy) return;
        var msg = "", quick = "", label = "";
        if (extra) { msg = extra.message || ""; quick = extra.quick || ""; label = extra.label || ""; }
        if (msg) {
          bubble("user", msg, "고객");
          state.history.push({ role: "user", text: msg });
        } else if (quick) {
          var chipLabel = label || quick;
          bubble("user", chipLabel, "고객");
          state.history.push({ role: "user", text: chipLabel });
        }
        var prevChips = state.lastChips || [];
        renderChips([]);
        state.busy = true;
        if (sendBtn) sendBtn.disabled = true;
        if (textEl) textEl.value = "";
        typing(true);

        var body = payload({ message: msg, quick: quick });
        if (extra && extra.contact) body.contact = extra.contact;

        post(body)
          .then(function (res) {
            typing(false);
            if (res.status === 429 || res.status === 503) {
              apply(res.body || { ok: false, reply: SEND_FAIL });
              renderChips(prevChips);
              return;
            }
            apply(res.body);
            if (res.body && res.body.reply) state.history.push({ role: "bot", text: res.body.reply });
          })
          .catch(function () {
            typing(false);
            bubble("bot", SEND_FAIL, "써니");
            renderChips(prevChips);
            showContact(state.step === 5 && !state.done);
          })
          .then(function () {
            state.busy = false;
            if (sendBtn) sendBtn.disabled = false;
            aiStarted = Date.now();
          });
      }

      function startChat() {
        state.started = true;
        state.step = 0;
        state.session_id = newSessionId();
        if (logEl) logEl.innerHTML = "";
        showContact(false);
        setProgress(1, false);
        send({ message: "", quick: "" });
      }

      function resetChat() {
        state = { session_id: "", step: 0, collected: {}, history: [], done: false, busy: false, started: true };
        clearContactErrors();
        if (contactEl) contactEl.reset();
        if (logEl) logEl.innerHTML = "";
        renderChips([]);
        if (formEl) formEl.hidden = false;
        showContact(false);
        setProgress(1, false);
        send({ message: "", quick: "" });
      }

      aiOpenBtn.addEventListener("click", aiOpen);
      if (aiCloseBtn) aiCloseBtn.addEventListener("click", aiClose);
      if (aiBackdrop) aiBackdrop.addEventListener("click", aiClose);

      document.addEventListener("keydown", function (e) {
        if (!aiIsOpen()) return;
        if (e.key === "Escape") { aiClose(); return; }
        if (e.key !== "Tab") return;
        var f = $$('a[href],button:not([disabled]),input:not([disabled]),textarea,select,summary,[tabindex]:not([tabindex="-1"])', aiDrawer)
          .filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });

      /* 자유 입력 */
      if (formEl) {
        formEl.addEventListener("submit", function (e) {
          e.preventDefault();
          var v = (textEl.value || "").trim();
          if (!v) return;
          send({ message: v });
        });
      }

      /* 연락처 제출 → 엔진이 검증하고, 통과하면 접수(3960 퍼널 적재)까지 서버가 한다 */
      if (contactEl) {
        contactEl.addEventListener("submit", function (e) {
          e.preventDefault();
          if (state.busy) return;
          clearContactErrors();
          var name = ($("#sny-name").value || "").trim();
          var company = ($("#sny-company").value || "").trim();
          var phone = ($("#sny-phone").value || "").trim();
          var email = ($("#sny-email").value || "").trim();
          var ok = true;
          ok = fieldErr("sny-name", name ? "" : "성함을 입력해 주세요.") && ok;
          ok = fieldErr("sny-company", company ? "" : "회사명을 입력해 주세요. 개인이시면 ‘개인’이라고 적어 주세요.") && ok;
          ok = fieldErr("sny-phone", !phone ? "연락처를 입력해 주세요."
            : (/^[0-9+\-\s()]{8,20}$/.test(phone) ? "" : "숫자와 - 만으로 입력해 주세요. (예: 010-1234-5678)")) && ok;
          if (email && !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) {
            ok = fieldErr("sny-email", "이메일 형식이 올바르지 않습니다.") && ok;
          }
          ok = fieldErr("sny-consent", $("#sny-consent").checked ? "" : "개인정보 수집·이용에 동의해 주세요.") && ok;
          if (!ok) return;

          state.busy = true;
          if (contactSubmit) contactSubmit.disabled = true;
          bubble("user", [company, name, phone].filter(Boolean).join(" / "), "고객");
          state.history.push({ role: "user", text: "연락처: " + [company, name, phone].filter(Boolean).join(" / ") });
          typing(true);
          post(payload({
            contact: { name: name, company: company, phone: phone, email: email, consent: $("#sny-consent").checked ? 1 : 0 }
          }))
            .then(function (res) {
              typing(false);
              apply(res.body || { ok: false, reply: SEND_FAIL });
              if (res.body && res.body.reply) state.history.push({ role: "bot", text: res.body.reply });
            })
            .catch(function () {
              typing(false);
              bubble("bot", SEND_FAIL, "써니");
            })
            .then(function () {
              state.busy = false;
              if (contactSubmit) contactSubmit.disabled = false;
              aiStarted = Date.now();
              if (!state.done && state.step === 5) showContact(true);
            });
        });
      }
    }
  }

