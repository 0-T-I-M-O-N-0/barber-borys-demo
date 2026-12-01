/* Barber Shop Borys Tomaszewski – main.js (V1.0)
   Bez bibliotek. Każdy moduł działa niezależnie; strona jest w pełni użyteczna bez JS. */
(function () {
  "use strict";

  /* ---------- Menu mobilne ---------- */
  var header = document.querySelector("[data-header]");
  var toggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("[data-nav]");

  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    if (header) header.classList.toggle("is-open", open);
    document.documentElement.classList.toggle("menu-open", open);
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    if (header) header.addEventListener("click", function (e) {
      if (e.target === header && toggle.getAttribute("aria-expanded") === "true") setMenu(false);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 60rem)").addEventListener("change", function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  /* ---------- Tło nagłówka po przewinięciu ---------- */
  if (header) {
    var onScroll = function () { header.classList.toggle("is-solid", window.scrollY > 24); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Godziny otwarcia: status „otwarte teraz” + dzisiejszy dzień ----------
     Czas liczony w strefie Europe/Warsaw, niezależnie od strefy urządzenia.
     Godziny: źródło – wizytówka Google (do potwierdzenia przez salon). */
  var HOURS = { 0: null, 1: [10, 19], 2: [10, 19], 3: [10, 19], 4: [10, 19], 5: [10, 19], 6: [8, 13] };
  var DAY_NAMES = ["niedzielę", "poniedziałek", "wtorek", "środę", "czwartek", "piątek", "sobotę"];

  function warsawNow() {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Warsaw", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }).formatToParts(new Date());
      var map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { day: days[map.weekday], minutes: parseInt(map.hour, 10) * 60 + parseInt(map.minute, 10) };
    } catch (err) {
      var d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function fmt(h) { return h + ":00"; }

  function nextOpening(day) {
    for (var i = 1; i <= 7; i++) {
      var d = (day + i) % 7;
      if (HOURS[d]) return { day: d, offset: i, open: HOURS[d][0] };
    }
    return null;
  }

  var now = warsawNow();

  var row = document.querySelector('.hours tr[data-day="' + now.day + '"]');
  if (row) {
    row.classList.add("is-today");
    row.querySelector("th").insertAdjacentHTML("beforeend", '<span class="visually-hidden"> (dziś)</span>');
  }

  var status = document.querySelector("[data-status]");
  var statusText = document.querySelector("[data-status-text]");
  if (status && statusText) {
    var today = HOURS[now.day];
    var text;
    if (today && now.minutes >= today[0] * 60 && now.minutes < today[1] * 60) {
      text = "Otwarte teraz, do " + fmt(today[1]);
      status.classList.add("is-open");
    } else if (today && now.minutes < today[0] * 60) {
      text = "Dziś otwieramy o " + fmt(today[0]);
    } else {
      var next = nextOpening(now.day);
      if (next) {
        text = next.offset === 1
          ? "Teraz zamknięte. Otwieramy jutro o " + fmt(next.open)
          : "Teraz zamknięte. Otwieramy w " + DAY_NAMES[next.day] + " o " + fmt(next.open);
      }
    }
    if (text) statusText.textContent = text;
  }

  /* ---------- Mapa Google ładowana dopiero na żądanie (prywatność + wydajność) ---------- */
  var mapBox = document.querySelector("[data-map]");
  var mapBtn = document.querySelector("[data-map-load]");
  if (mapBox && mapBtn) {
    mapBtn.addEventListener("click", function () {
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.google.com/maps?q=" +
        encodeURIComponent("Barber Shop Borys Tomaszewski, Powstańców Wielkopolskich 7b, 63-100 Śrem") +
        "&output=embed";
      iframe.title = "Mapa dojazdu do Barber Shop Borys Tomaszewski";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      mapBox.replaceChildren(iframe);
      mapBox.classList.add("is-loaded");
      iframe.focus();
    });
  }

  /* ---------- Rok w stopce ---------- */
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Punkty pomiaru (Premium) ----------
     Atrybuty data-track są przygotowane pod GTM/GA4. W wersji Standard nic nie jest wysyłane.
     Po wdrożeniu analityki i zgód (pakiet Premium) wystarczy podpiąć dataLayer tutaj. */

  /* ---------- Porównanie przed / po ----------
     Suwak to natywny <input type="range"> (klawiatura, dotyk, czytniki ekranu).
     Po pierwszym pojawieniu się na ekranie suwak raz „pokazuje” porównanie;
     przerywa to każda interakcja użytkownika. Wyłączone przy prefers-reduced-motion. */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-ba]").forEach(function (box) {
    var stage = box.querySelector(".ba__stage");
    var range = box.querySelector("[data-ba-range]");
    if (!stage || !range) return;
    var touched = false;
    var set = function (v) {
      stage.style.setProperty("--pos", v + "%");
    };
    var stop = function () { touched = true; };
    range.addEventListener("input", function () { touched = true; set(range.value); });
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
      range.addEventListener(ev, stop, { passive: true });
    });
    set(range.value);

    if (reduceMotion || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      var keys = [50, 18, 82, 50];
      var seg = 650, start = null;
      var ease = function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
      var step = function (ts) {
        if (touched) return;
        if (start === null) start = ts;
        var t = (ts - start) / seg, i = Math.floor(t);
        if (i >= keys.length - 1) { set(50); range.value = 50; return; }
        var v = keys[i] + (keys[i + 1] - keys[i]) * ease(t - i);
        set(v.toFixed(2)); range.value = Math.round(v);
        requestAnimationFrame(step);
      };
      setTimeout(function () { requestAnimationFrame(step); }, 350);
    }, { threshold: 0.6 });
    io.observe(stage);
  });

  /* ---------- Słupek barberski ----------
     Kręci się 3 razy (ok. 5 s) po pojawieniu się na ekranie, potem stoi (WCAG 2.2.2).
     Ponownie kręci się po najechaniu / fokusie w sekcji rezerwacji (CSS). */
  var pole = document.querySelector("[data-pole]");
  if (pole && !reduceMotion && "IntersectionObserver" in window) {
    var pio = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      pio.disconnect();
      pole.classList.add("is-spinning");
    }, { threshold: 0.5 });
    pio.observe(pole);
  }

  /* ---------- V1.2: odsłanianie przy przewijaniu ----------
     Klasy ukrywające dodawane są tylko, gdy animacje są dozwolone i jest IntersectionObserver,
     więc bez JS lub przy reduced motion treść jest zawsze widoczna. */
  if (!reduceMotion && "IntersectionObserver" in window) {
    var groups = [
      [".section-title, .booking__title, .service-hero__title + .service-hero__lead", "reveal--up", 0],
      [".salon__text p, .services__intro, .reviews__text p, .transform__text p, .contact__address, .contact__phone, .hours, .faq__item", "reveal--up", .06],
      [".price-list__row, .steps li", "reveal--up", .09],
      [".g, .services__photo, .contact__sign, .work-tile", "reveal--wipe", .12],
      [".ba", "reveal--up", .15],
      [".reviews__score", "reveal--up", 0],
      [".booking__phone", "reveal--line reveal--up", 0]
    ];
    var seen = [];
    groups.forEach(function (g) {
      var parents = new Map();
      document.querySelectorAll(g[0]).forEach(function (el) {
        if (seen.indexOf(el) > -1 || el.closest(".hero")) return;
        seen.push(el);
        var parent = el.parentElement;
        var i = parents.get(parent) || 0;
        parents.set(parent, i + 1);
        el.classList.add("reveal");
        g[1].split(" ").forEach(function (c) { el.classList.add(c); });
        if (g[2]) el.style.setProperty("--d", Math.min(i * g[2], .5) + "s");
      });
    });
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        rio.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    seen.forEach(function (el) {
      // elementy już widoczne przy starcie (np. po odświeżeniu w połowie strony) pokazujemy od razu
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) { el.classList.add("is-in"); return; }
      rio.observe(el);
    });

    /* Ocena: licznik 0,0 → 5,0 przy pierwszym pokazaniu */
    var num = document.querySelector(".reviews__number");
    if (num) {
      var target = parseFloat(num.textContent.replace(",", "."));
      if (!isNaN(target)) {
        var nio = new IntersectionObserver(function (entries) {
          if (!entries[0].isIntersecting) return;
          nio.disconnect();
          var t0 = null, dur = 1100;
          var tick = function (ts) {
            if (t0 === null) t0 = ts;
            var k = Math.min((ts - t0) / dur, 1);
            var v = target * (1 - Math.pow(1 - k, 3));
            num.textContent = v.toFixed(1).replace(".", ",");
            if (k < 1) requestAnimationFrame(tick);
          };
          num.textContent = "0,0";
          requestAnimationFrame(tick);
        }, { threshold: 0.6 });
        nio.observe(num);
      }
    }
  }

  /* ---------- Nagłówek: chowa się przy przewijaniu w dół, wraca przy przewijaniu w górę ---------- */
  if (header) {
    var lastY = window.scrollY, ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        var down = y > lastY + 4, up = y < lastY - 4;
        if (down && y > 480) header.classList.add("is-hidden");
        else if (up || y < 480) header.classList.remove("is-hidden");
        lastY = y;
        ticking = false;
      });
    }, { passive: true });
    header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
  }

  /* ---------- V1.5: film w tle hero ----------
     Ładowany dopiero po wczytaniu strony (pierwszy ekran = lekki plakat).
     Nie ładuje się przy prefers-reduced-motion i włączonym oszczędzaniu danych.
     Zatrzymuje się, gdy hero jest poza ekranem (oszczędność baterii), i wraca automatycznie. */
  var canvas = document.querySelector("[data-hero-video]");
  var saveData = navigator.connection && navigator.connection.saveData;
  if (canvas && canvas.getContext && !reduceMotion && !saveData) {
    var startVideo = function () {
      var desktop = window.matchMedia("(min-width: 60rem)").matches;
      var base = desktop ? canvas.dataset.srcDesktop : canvas.dataset.srcMobile;
      var ctx = canvas.getContext("2d");
      /* V1.13: film to ukryte źródło klatek (1 px, niewidoczne, poza dostępnością);
         na ekranie widać tylko <canvas>, więc przeglądarki i rozszerzenia nie pokazują przycisków odtwarzacza */
      var video = document.createElement("video");
      video.muted = true; video.defaultMuted = true; video.loop = true; video.playsInline = true;
      video.setAttribute("muted", ""); video.setAttribute("playsinline", ""); video.setAttribute("aria-hidden", "true");
      video.setAttribute("disablepictureinpicture", ""); video.setAttribute("disableremoteplayback", "");
      video.preload = "auto"; video.tabIndex = -1;
      video.className = "hero__video-src";
      // H.264 (MP4) działa wszędzie; VP9 (WebM) jako zapas dla przeglądarek bez H.264
      video.src = base + (video.canPlayType('video/mp4; codecs="avc1.640028"') ? ".mp4" : ".webm");
      canvas.parentNode.appendChild(video);

      var rvfc = "requestVideoFrameCallback" in video;
      var running = false;
      var draw = function () {
        if (!running) return;
        if (video.readyState >= 2) {
          if (canvas.width !== video.videoWidth) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          if (!canvas.classList.contains("is-playing")) canvas.classList.add("is-playing");
        }
        if (rvfc) video.requestVideoFrameCallback(draw); else requestAnimationFrame(draw);
      };
      var play = function () {
        var q = video.play();
        if (q && q.catch) q.catch(function () { /* autoplay zablokowany – zostaje plakat */ });
        if (!running) { running = true; draw(); }
      };
      var stop = function () { running = false; video.pause(); };
      play();
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) play(); else stop();
        }).observe(canvas);
      }
      document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); });
    };
    if (document.readyState === "complete") setTimeout(startVideo, 200);
    else window.addEventListener("load", function () { setTimeout(startVideo, 200); }, { once: true });
  }
})();
