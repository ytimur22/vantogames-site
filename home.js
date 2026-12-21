(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // nav background after scrolling
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // reveal on scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$(".reveal, .cta").forEach((el) => io.observe(el));
  requestAnimationFrame(() => $$(".hero .reveal").forEach((el) => el.classList.add("in")));

  // count-up numbers
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const end = +e.target.dataset.count, t0 = performance.now(), dur = reduce ? 1 : 1600;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      e.target.textContent = v;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  $$("[data-count]").forEach((el) => cio.observe(el));

  // journey: image follows the step in view
  const imgs = $$(".frame img"), bar = $(".progress i"), steps = $$(".step");
  const show = (i) => {
    imgs.forEach((im) => im.classList.toggle("on", +im.dataset.step === i));
    steps.forEach((s) => s.classList.toggle("on", +s.dataset.step === i));
    bar.style.width = ((i + 1) / steps.length * 100) + "%";
  };
  const sio = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) show(+e.target.dataset.step);
  }), { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach((s) => sio.observe(s));
  show(0);

  // day / night compare
  const cmp = $("#compare"), range = $("#compareRange");
  const setX = (v) => cmp.style.setProperty("--x", v + "%");
  range.addEventListener("input", () => setX(range.value));
  // short demo sweep the first time it is seen
  const dio = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting || reduce) return;
    dio.disconnect();
    const t0 = performance.now();
    const sweep = (t) => {
      const p = Math.min(1, (t - t0) / 2200);
      const v = 50 + Math.sin(p * Math.PI * 2) * 30 * (1 - p);
      setX(v); range.value = v;
      if (p < 1) requestAnimationFrame(sweep);
    };
    requestAnimationFrame(sweep);
  }, { threshold: 0.5 });
  dio.observe(cmp);

  // gallery slider
  const track = $(".slides"), figs = $$(".slides figure"), dots = $(".dots");
  figs.forEach((_, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", "Görsel " + (i + 1));
    b.addEventListener("click", () => go(i));
    dots.appendChild(b);
  });
  let cur = 0, timer;
  const go = (i) => {
    cur = (i + figs.length) % figs.length;
    const f = figs[cur];
    track.scrollTo({ left: f.offsetLeft - track.offsetLeft - (track.clientWidth - f.clientWidth) / 2, behavior: "smooth" });
  };
  const mark = () => {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0, bd = Infinity;
    figs.forEach((f, i) => { const d = Math.abs(f.offsetLeft - track.offsetLeft + f.clientWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
    cur = best;
    $$("button", dots).forEach((b, i) => b.classList.toggle("on", i === best));
  };
  track.addEventListener("scroll", () => requestAnimationFrame(mark), { passive: true });
  $(".prev").addEventListener("click", () => { go(cur - 1); restart(); });
  $(".next").addEventListener("click", () => { go(cur + 1); restart(); });
  const restart = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => go(cur + 1), 5000); };
  track.addEventListener("pointerdown", restart);
  mark(); restart();

  // mini game cards: tilt toward the pointer
  if (!reduce && matchMedia("(hover: hover)").matches) {
    $$(".card").forEach((c) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(10px)`;
      });
      c.addEventListener("pointerleave", () => { c.style.transform = ""; });
    });
  }

  // floating lint particles in the hero
  const cv = $("#dust");
  if (cv && !reduce) {
    const ctx = cv.getContext("2d");
    let W, H, parts = [], vis = true;
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: Math.round(W * H / 16000) }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + .4,
        vx: (Math.random() - .5) * .15, vy: -Math.random() * .25 - .05, a: Math.random() * .5 + .15, p: Math.random() * 6.28,
      }));
    };
    const draw = () => {
      if (vis) {
        ctx.clearRect(0, 0, W, H);
        for (const q of parts) {
          q.x += q.vx + Math.sin(q.p += .01) * .12; q.y += q.vy;
          if (q.y < -5) { q.y = H + 5; q.x = Math.random() * W; }
          ctx.globalAlpha = q.a; ctx.fillStyle = "#f6cf7a";
          ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    };
    new IntersectionObserver((es) => { vis = es[0].isIntersecting; }).observe(cv);
    addEventListener("resize", size); size(); draw();
  }

  // TR / EN
  const tr = new Map();
  $$("[data-en]").forEach((el) => tr.set(el, el.innerHTML));
  const setLang = (lang) => {
    document.documentElement.lang = lang;
    $$("[data-en]").forEach((el) => { el.innerHTML = lang === "en" ? el.dataset.en : tr.get(el); });
    $$("[data-en-href]").forEach((a) => {
      if (!a.dataset.trHref) a.dataset.trHref = a.getAttribute("href");
      a.setAttribute("href", lang === "en" ? a.dataset.enHref : a.dataset.trHref);
    });
    $$("img[data-lang-src]").forEach((im) => { im.src = im.getAttribute("src").replace(/\/(tr|en)_/, "/" + lang + "_"); });
    $$(".track span").forEach((s, i) => {
      const en = ["Haggling", "Sewing", "Knitting", "Weaving", "Dyehouse", "Tenders", "Auctions", "Export", "Holding", "Brand"];
      const trw = ["Pazarlık", "Dikiş", "Örme", "Dokuma", "Boyahane", "İhale", "Müzayede", "İhracat", "Holding", "Marka"];
      s.textContent = (lang === "en" ? en : trw)[i % 10];
    });
    $("#langBtn").textContent = lang === "en" ? "TR" : "EN";
    try { localStorage.setItem("lang", lang); } catch (_) {}
  };
  $("#langBtn").addEventListener("click", () => setLang(document.documentElement.lang === "en" ? "tr" : "en"));
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (_) {}
  const want = new URLSearchParams(location.search).get("lang") || saved || (navigator.language || "tr").slice(0, 2);
  if (want === "en") setLang("en");
})();
