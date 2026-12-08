  /* --------------------------------------------------------- 7) 홍보 영상 */
  var frame = $("#promo-video");
  if (frame) {
    var vid = (CFG.PROMO_VIDEO_ID || "").trim();
    if (vid) {
      frame.innerHTML = "";
      var thumb = document.createElement("img");
      thumb.src = "https://i.ytimg.com/vi/" + encodeURIComponent(vid) + "/hqdefault.jpg";
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.width = 480; thumb.height = 360;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "video__play";
      btn.setAttribute("aria-label", "홍보 영상 재생");
      // 아이콘은 고정 마크업, 제목(설정값)은 textContent 로 — 설정값에 태그가 들어가도 실행되지 않게
      btn.innerHTML =
        '<span class="video__btn" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>';
      var btnTitle = document.createElement("b");
      btnTitle.textContent = CFG.PROMO_VIDEO_TITLE || "홍보 영상";
      btn.appendChild(btnTitle);
      frame.appendChild(thumb);
      frame.appendChild(btn);
      btn.addEventListener("click", function () {
        var iframe = document.createElement("iframe");
        iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(vid) +
                     "?autoplay=1&rel=0&modestbranding=1";
        iframe.title = CFG.PROMO_VIDEO_TITLE || "G2ROW 홍보 영상";
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        iframe.allowFullscreen = true;
        frame.innerHTML = "";
        frame.appendChild(iframe);
      });
    }
  }
