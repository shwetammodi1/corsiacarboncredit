(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (n, d = 0) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const WA = document.body.dataset.wa;
  // Analytics events. No analytics tool that records custom events is installed yet, so this does nothing
  // until one is added: it forwards to Cloudflare Zaraz, Google Analytics (gtag) or Umami if present.
  const track = (name, props = {}) => {
    try {
      if (window.zaraz && zaraz.track) zaraz.track(name, props);
      if (window.gtag) gtag("event", name, props);
      if (window.umami && umami.track) umami.track(name, props);
    } catch (e) {}
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    const h = a.getAttribute("href");
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h)) track("whatsapp_click", { page: location.pathname });
    else if (h.startsWith("tel:")) track("call_click", { page: location.pathname });
    else if (h.startsWith("mailto:") || a.closest("[data-cfemail]")) track("email_click", { page: location.pathname });
    else if (/^\/downloads\/.+\.(pdf|xlsx|csv|ics)$/.test(h)) track("download", { file: h });
  });

  /* mobile nav */
  const menuBtn = $(".menu-btn");
  const mnav = $(".mobile-nav");
  if (menuBtn && mnav) {
    menuBtn.addEventListener("click", () => {
      const open = mnav.dataset.open === "true";
      mnav.dataset.open = String(!open);
      menuBtn.setAttribute("aria-expanded", String(!open));
      menuBtn.textContent = open ? "Menu" : "Close";
    });
  }

  /* header shadow once the page scrolls */
  const hdr = $(".header");
  if (hdr) {
    const onScroll = () => hdr.classList.toggle("is-scrolled", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* price range chart tooltip */
  $$(".pr").forEach((fig) => {
    const tip = $(".pr__tip", fig);
    $$(".pr__row", fig).forEach((row) => {
      const show = (x) => {
        const fr = fig.getBoundingClientRect(), rr = row.getBoundingClientRect();
        tip.textContent = row.dataset.tip;
        tip.hidden = false;
        const w = tip.offsetWidth;
        tip.style.left = Math.min(Math.max(x - fr.left, w / 2 + 4), fr.width - w / 2 - 4) + "px";
        tip.style.top = rr.top - fr.top + 6 + "px";
      };
      row.addEventListener("mousemove", (e) => show(e.clientX));
      row.addEventListener("focus", () => { const r = row.getBoundingClientRect(); show(r.left + r.width / 2); });
      row.addEventListener("mouseleave", () => (tip.hidden = true));
      row.addEventListener("blur", () => (tip.hidden = true));
    });
  });

  /* hero video: desktop only, respects reduced motion and data saver, pauses off-screen */
  const hv = $(".hero__video");
  if (hv) {
    const saveData = navigator.connection && navigator.connection.saveData;
    const wide = matchMedia("(min-width: 768px)").matches;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (wide && !still && !saveData) {
      const btn = $(".hero__pause");
      const pauseIcon = btn.innerHTML;
      const playIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9a.5.5 0 0 0 .77.42l7-4.5a.5.5 0 0 0 0-.84l-7-4.5A.5.5 0 0 0 5 3.5Z"/></svg>';
      let userPaused = false;
      hv.src = hv.dataset.src;
      hv.addEventListener("playing", () => { hv.classList.add("is-playing"); btn.hidden = false; }, { once: true });
      hv.play().catch(() => {});
      btn.addEventListener("click", () => {
        userPaused = !hv.paused;
        if (userPaused) hv.pause(); else hv.play().catch(() => {});
        btn.innerHTML = userPaused ? playIcon : pauseIcon;
        btn.setAttribute("aria-label", userPaused ? "Play background video" : "Pause background video");
      });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(([e]) => {
          if (userPaused) return;
          if (e.isIntersecting) hv.play().catch(() => {}); else hv.pause();
        }).observe(hv);
      }
    }
  }

  /* count-up numbers when they come into view */
  const counters = $$("[data-count]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (counters.length && "IntersectionObserver" in window && !reduce) {
    const run = (el) => {
      const end = +el.dataset.count, t0 = performance.now(), dur = 1400;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(Math.round(end * e));
        if (k < 1) requestAnimationFrame(step);
      };
      el.textContent = "0";
      requestAnimationFrame(step);
    };
    const co = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { run(e.target); co.unobserve(e.target); }
    }), { threshold: 0.6 });
    counters.forEach((el) => co.observe(el));
  }

  /* gentle parallax on full-bleed photographs */
  const para = $$("[data-parallax]");
  if (para.length && !reduce) {
    const tick = () => para.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      el.style.transform = `translateY(${((r.top + r.height / 2 - innerHeight / 2) * -0.08).toFixed(1)}px)`;
    });
    addEventListener("scroll", () => requestAnimationFrame(tick), { passive: true });
    tick();
  }

  /* reveal on scroll */
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach((el) => io.observe(el));
  } else $$(".reveal").forEach((el) => el.classList.add("in"));

  /* clickable table rows */
  $$("tr[data-href]").forEach((tr) => tr.addEventListener("click", (e) => {
    if (e.target.closest("a, button")) return;
    location.href = tr.dataset.href;
  }));

  /* marketplace: filters kept in the URL so a filtered view can be shared, plus a compare view for up to 3 listings */
  const mk = $("#market");
  if (mk) {
    const cards = $$(".pcard", mk);
    const rows = $$(".mk-table tbody tr", mk);
    // URL parameter -> state key, select id and default value.
    const FIELDS = [
      ["category", "cat", null, "All"], ["q", "q", "#mk-q", ""], ["registry", "reg", "#mk-reg", ""],
      ["delivery", "status", "#mk-status", ""], ["sort", "sort", "#mk-sort", "featured"],
      ["corsia", "corsia", "#mk-corsia", ""], ["loa", "loa", "#mk-loa", ""], ["country", "country", "#mk-country", ""],
      ["vintage", "vintage", "#mk-vintage", ""], ["minvol", "minvol", "#mk-minvol", ""],
    ];
    const state = {};
    const params = new URLSearchParams(location.search);
    FIELDS.forEach(([p, k, sel, def]) => {
      let v = params.get(p) || def;
      const el = sel && $(sel);
      // Ignore a value the select does not offer (an old or hand-edited link).
      if (el && el.tagName === "SELECT" && ![...el.options].some((o) => o.value === v)) v = def;
      if (k === "minvol" && !(+v > 0)) v = "";
      state[k] = v;
      if (el) el.value = v;
    });
    let data = {};
    try { data = JSON.parse($("#mk-data").textContent); } catch (e) {}
    let picked = (params.get("compare") || "").split(",").filter((x) => data[x]).slice(0, 3);

    const grid = $(".grid-cards", mk);
    const tbody = $(".mk-table tbody", mk);
    const count = $("#mk-count");
    const empty = $(".empty", mk);
    const emptyCorsia = $(".empty__corsia", mk);

    function writeUrl() {
      const url = new URL(location);
      FIELDS.forEach(([p, k, , def]) => (state[k] && state[k] !== def ? url.searchParams.set(p, state[k]) : url.searchParams.delete(p)));
      picked.length ? url.searchParams.set("compare", picked.join(",")) : url.searchParams.delete("compare");
      history.replaceState(null, "", url);
    }

    function apply() {
      const q = state.q.trim().toLowerCase();
      const min = +state.minvol || 0;
      const match = (el) =>
        (state.cat === "All" || el.dataset.cat === state.cat) &&
        (!state.reg || el.dataset.reg === state.reg) &&
        (!state.status || el.dataset.status === state.status) &&
        (!state.corsia || el.dataset.corsia === state.corsia) &&
        (!state.loa || el.dataset.loa === state.loa) &&
        (!state.country || el.dataset.country === state.country) &&
        (!state.vintage || el.dataset.vintages.split(" ").includes(state.vintage)) &&
        (!min || +el.dataset.vol >= min) &&
        (!q || el.dataset.search.includes(q));
      const cmp = {
        featured: (a, b) => a.dataset.i - b.dataset.i,
        "price-asc": (a, b) => a.dataset.price - b.dataset.price,
        "price-desc": (a, b) => b.dataset.price - a.dataset.price,
        "volume-desc": (a, b) => b.dataset.vol - a.dataset.vol,
        vintage: (a, b) => b.dataset.vintage - a.dataset.vintage || a.dataset.i - b.dataset.i,
        name: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
      }[state.sort] || ((a, b) => a.dataset.i - b.dataset.i);
      let n = 0;
      [...cards].sort(cmp).forEach((c) => {
        const ok = match(c);
        const item = c.closest(".pitem") || c;
        item.classList.toggle("hidden", !ok);
        if (ok) n++;
        grid.appendChild(item);
      });
      [...rows].sort(cmp).forEach((r) => { r.classList.toggle("hidden", !match(r)); tbody.appendChild(r); });
      count.textContent = n;
      empty.style.display = n ? "none" : "block";
      if (emptyCorsia) emptyCorsia.hidden = !(state.corsia || state.loa);
      $$(".chip[data-cat]", mk).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === state.cat)));
      writeUrl();
    }
    $$(".chip[data-cat]", mk).forEach((b) => b.addEventListener("click", () => { state.cat = b.dataset.cat; apply(); }));
    FIELDS.forEach(([, k, sel]) => {
      const el = sel && $(sel);
      if (!el) return;
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => { state[k] = el.value; apply(); });
    });
    $$(".viewtoggle button", mk).forEach((b) => b.addEventListener("click", () => {
      mk.dataset.view = b.dataset.view;
      $$(".viewtoggle button", mk).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      try { localStorage.setItem("mk-view", b.dataset.view); } catch (e) {}
    }));
    try {
      const v = localStorage.getItem("mk-view");
      if (v) $(`.viewtoggle button[data-view="${v}"]`, mk)?.click();
    } catch (e) {}
    $("#mk-reset")?.addEventListener("click", () => {
      FIELDS.forEach(([, k, sel, def]) => { if (k === "sort") return; state[k] = def; if (sel) $(sel).value = def; });
      apply();
    });

    /* compare */
    const bar = $(".cmp-bar", mk);
    const dlg = $("#cmp");
    const toggles = $$(".cmp-toggle", mk);
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    function syncCompare() {
      toggles.forEach((b) => {
        const on = picked.includes(b.dataset.slug);
        b.setAttribute("aria-pressed", String(on));
        b.textContent = on ? "Added to compare" : "Compare";
        b.disabled = !on && picked.length >= 3;
      });
      $("#cmp-n").textContent = picked.length;
      bar.hidden = !picked.length;
      document.body.classList.toggle("cmp-open", picked.length > 0);
      $("#cmp-open").disabled = picked.length < 2;
      writeUrl();
    }
    function openCompare() {
      const items = picked.map((x) => data[x]);
      if (items.length < 2) return;
      const labels = items[0].rows.map((r) => r[0]);
      $("#cmp-body").innerHTML = `<table class="cmp__table"><thead><tr><th scope="col"><span class="sr-only">Field</span></th>${items.map((it) => `<th scope="col"><a href="${esc(it.url)}">${esc(it.name)}</a>${it.sample ? '<span class="pill pill--sample">Sample listing</span>' : ""}</th>`).join("")}</tr></thead><tbody>${labels.map((l, i) => `<tr><th scope="row">${esc(l)}</th>${items.map((it) => `<td>${it.rows[i][1]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    }
    toggles.forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      const slug = b.dataset.slug;
      picked = picked.includes(slug) ? picked.filter((x) => x !== slug) : picked.length < 3 ? [...picked, slug] : picked;
      syncCompare();
    }));
    $("#cmp-open").addEventListener("click", openCompare);
    $("#cmp-clear").addEventListener("click", () => { picked = []; syncCompare(); });
    $("#cmp-close").addEventListener("click", () => dlg.close ? dlg.close() : dlg.removeAttribute("open"));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

    apply();
    syncCompare();
    if (picked.length >= 2) openCompare();
  }

  /* project buy box */
  // Sample listings have no quantity calculator, so their buy box needs no script.
  const bb = $(".buybox");
  if (bb && $("#bb-qty")) {
    const price = +bb.dataset.price, max = +bb.dataset.max;
    const inp = $("#bb-qty"), tot = $("#bb-total");
    const upd = () => {
      let q = Math.max(0, Math.min(max, Math.round(+inp.value || 0)));
      tot.textContent = "$" + fmt(q * price, 2);
      const msg = `Hi, I'd like to buy ${fmt(q)} tCO2e of "${bb.dataset.name}" (${bb.dataset.registry}, vintage ${bb.dataset.vintage}) listed at $${price.toFixed(2)}/tCO2e.`;
      $("#bb-wa").href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
      $("#bb-enquire").href = `/contact/?topic=buy&project=${encodeURIComponent(bb.dataset.slug)}&qty=${q}`;
    };
    inp.addEventListener("input", upd);
    upd();
  }

  /* knowledge base topic chips (mobile): bring the current topic into view */
  const kside = $(".kbt-side");
  const kcur = kside && $('a[aria-current="page"]', kside);
  if (kcur && kside.scrollWidth > kside.clientWidth) {
    const offset = kcur.getBoundingClientRect().left - kside.getBoundingClientRect().left + kside.scrollLeft;
    kside.scrollLeft = offset - (kside.clientWidth - kcur.offsetWidth) / 2;
  }

  /* table of contents highlight */
  const toc = $(".toc");
  if (toc && "IntersectionObserver" in window) {
    const links = new Map($$("a", toc).map((a) => [a.getAttribute("href").slice(1), a]));
    const heads = $$(".prose h2[id], .prose h3[id]").filter((h) => links.has(h.id));
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((a) => a.classList.remove("active"));
          links.get(e.target.id)?.classList.add("active");
        }
      });
    }, { rootMargin: "-10% 0px -80% 0px" });
    heads.forEach((h) => io.observe(h));
  }

  /* knowledge base + insights search */
  const kbs = $("#kb-search");
  if (kbs) {
    const out = $("#kb-results");
    let index = null;
    const load = () => index || (index = fetch(kbs.dataset.index).then((r) => r.json()));
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    kbs.addEventListener("focus", load, { once: true });
    kbs.addEventListener("input", async () => {
      const q = kbs.value.trim().toLowerCase();
      if (q.length < 2) { out.style.display = "none"; return; }
      const words = q.split(/\s+/);
      const data = await load();
      const hits = data
        .map((d) => {
          const t = d.title.toLowerCase(), b = d.text;
          let s = 0;
          for (const w of words) {
            if (t.includes(w)) s += 5;
            else if (b.includes(w)) s += 1;
            else return null;
          }
          return { d, s };
        })
        .filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 12);
      out.innerHTML = hits.length
        ? hits.map(({ d }) => `<li><a href="${d.url}"><small>${esc(d.group)}</small>${esc(d.title)}</a></li>`).join("")
        : `<li><a href="/contact/?topic=question&q=${encodeURIComponent(kbs.value)}"><small>No match</small>Ask our team about “${esc(kbs.value)}”</a></li>`;
      out.style.display = "block";
    });
  }

  /* insights filter + load more */
  const ins = $("#insights");
  if (ins) {
    const items = $$(".acard", ins);
    const more = $("#ins-more");
    const PAGE = 18;
    let topic = new URLSearchParams(location.search).get("topic") || "All";
    let shown = PAGE;
    const qIn = $("#ins-q"), qN = $("#ins-n");
    const txt = items.map((it) => it.textContent.toLowerCase());
    function apply() {
      let n = 0, total = 0;
      const q = qIn ? qIn.value.trim().toLowerCase() : "";
      items.forEach((it, i) => {
        const ok = (topic === "All" || it.dataset.topic === topic) && (!q || q.split(/\s+/).every((w) => txt[i].includes(w)));
        if (ok) total++;
        const vis = ok && n < shown;
        if (vis) n++;
        it.classList.toggle("hidden", !vis);
      });
      more.classList.toggle("hidden", n >= total);
      if (qN) qN.textContent = q ? `${total} matching ${total === 1 ? "article" : "articles"}` : "";
      $$(".chip[data-topic]", ins).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.topic === topic)));
    }
    $$(".chip[data-topic]", ins).forEach((b) => b.addEventListener("click", () => {
      topic = b.dataset.topic; shown = PAGE; apply();
      const url = new URL(location);
      topic === "All" ? url.searchParams.delete("topic") : url.searchParams.set("topic", topic);
      history.replaceState(null, "", url);
    }));
    more.addEventListener("click", () => { shown += PAGE; apply(); });
    if (qIn) qIn.addEventListener("input", () => { shown = PAGE; apply(); });
    apply();
  }

  /* CORSIA offsetting estimator */
  const calc = $("#calc");
  if (calc) {
    const F = { jet: 3.16, avgas: 3.10 };
    let mode = "fuel";
    const v = (id) => Math.max(0, parseFloat($(id).value) || 0);
    $$(".seg button", calc).forEach((b) => b.addEventListener("click", () => {
      mode = b.dataset.mode;
      $$(".seg button", calc).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      $("#c-fuel-wrap").classList.toggle("hidden", mode !== "fuel");
      $("#c-co2-wrap").classList.toggle("hidden", mode !== "co2");
      run();
    }));
    function run() {
      const emissions = mode === "fuel" ? v("#c-fuel") * F[$("#c-fueltype").value] : v("#c-co2");
      const gf = v("#c-gf") / 100;
      const saf = v("#c-saf");
      const gross = emissions * gf;
      const net = Math.max(0, gross - saf);
      const price = v("#c-price");
      $("#o-em").textContent = fmt(emissions) + " tCO₂";
      $("#o-gross").textContent = fmt(gross) + " t";
      $("#o-saf").textContent = "− " + fmt(Math.min(saf, gross)) + " t";
      $("#o-net").innerHTML = fmt(Math.ceil(net)) + " <small>units</small>";
      $("#o-cost").textContent = "$" + fmt(Math.ceil(net) * price);
      $("#o-cost-inr").textContent = "≈ ₹" + fmt(Math.ceil(net) * price * v("#c-fx"));
      const below = emissions > 0 && emissions < 10000;
      $("#o-threshold").classList.toggle("hidden", !below);
      const msg = `Hi, I used the CORSIA estimator: ${fmt(emissions)} tCO2 in-scope emissions, growth factor ${fmt(gf * 100, 2)}%, estimated requirement ${fmt(Math.ceil(net))} units. I'd like a proper assessment.`;
      $("#o-wa").href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
    }
    $$("input, select", calc).forEach((el) => el.addEventListener("input", run));
    run();
  }

  /* quote and offer forms: sent to /api/enquiry; the thank-you screen always gives a reference, WhatsApp and email */
  const qf = $("#qform");
  if (qf) {
    const started = Date.now();
    const kind = qf.dataset.kind;
    const qp = new URLSearchParams(location.search);
    const listing = qp.get("listing");
    if (listing && qf.listing) {
      let names = {};
      try { names = JSON.parse(qf.dataset.projects); } catch (e) {}
      if (names[listing]) {
        qf.listing.value = listing;
        const about = $(".qform__about", qf);
        about.textContent = `About the listing: ${names[listing]}. Tell us what you need and we will check what is currently available.`;
        about.hidden = false;
      }
    }
    // Prefill from the CORSIA questionnaires ("Send this to our desk").
    for (const k of ["role", "sellerType", "notes"]) {
      const v = qp.get(k), el = qf.elements[k];
      if (!v || !el) continue;
      if (el.tagName === "SELECT") { if ([...el.options].some((o) => o.value === v)) el.value = v; }
      else el.value = v.slice(0, 2000);
    }
    const errBox = $(".qform__err", qf);
    const fieldErr = (name, msg) => {
      const el = qf.elements[name], out = $(`#q-${name}-err`);
      if (el && el.setAttribute) el.setAttribute("aria-invalid", msg ? "true" : "false");
      if (out) out.textContent = msg || "";
    };
    // Label and shown value of each filled-in field, for the WhatsApp message.
    const lines = () => [...qf.querySelectorAll(".qform__grid .fgroup")].map((g) => {
      const el = g.querySelector("input, select, textarea");
      if (!el || !el.value.trim()) return "";
      const label = g.querySelector("label").childNodes[0].textContent.trim();
      const v = el.tagName === "SELECT" ? el.selectedOptions[0].text : el.value.trim();
      return `${label}: ${v}`;
    }).filter(Boolean);
    const what = kind === "quote" ? "CORSIA quote request" : "CORSIA units offer";
    const waHref = (head) => `https://wa.me/${qf.dataset.wa}?text=${encodeURIComponent([head, ...lines()].join("\n"))}`;
    const mailHref = (ref) => `mailto:${qf.dataset.email}?subject=${encodeURIComponent(`${what} ${ref}`)}&body=${encodeURIComponent([`${what} from corsiacarboncredit.in`, `Reference: ${ref}`, "", ...lines()].join("\n"))}`;
    // Same shape as the server's reference (src/lib/enquiry-schema.mjs), for when the server cannot be reached.
    const localRef = () => {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint8Array(4);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(b) : b.forEach((_, i) => (b[i] = Math.random() * 256));
      return `${kind === "quote" ? "CQ" : "CO"}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${[...b].map((x) => chars[x % chars.length]).join("")}`;
    };
    // The thank-you screen. delivered: the desk already has it; otherwise ask the visitor to send it by WhatsApp or email.
    const showDone = (ref, delivered) => {
      track(kind === "quote" ? "quote_sent" : "units_offered", { delivered });
      const done = $("#qdone");
      $("#qdone-ref").textContent = ref;
      $("#qdone-ok").hidden = !delivered;
      $("#qdone-send").hidden = delivered;
      $("#qdone-wa-l").textContent = delivered ? "Continue on WhatsApp" : "Send on WhatsApp";
      $("#qdone-wa").href = waHref(delivered ? `Hi, I just sent a ${what} on corsiacarboncredit.in. Reference: ${ref}` : `Hi, here is my ${what} from corsiacarboncredit.in. Reference: ${ref}`);
      $("#qdone-mail").href = mailHref(ref);
      qf.hidden = true;
      done.hidden = false;
      done.focus();
      done.scrollIntoView({ block: "start" });
    };
    const showError = (msg) => {
      errBox.textContent = msg;
      errBox.hidden = false;
    };
    qf.addEventListener("input", (e) => { if (e.target.name) fieldErr(e.target.name, ""); });
    qf.addEventListener("submit", async (e) => {
      e.preventDefault();
      errBox.hidden = true;
      [...qf.elements].forEach((el) => el.name && fieldErr(el.name, ""));
      const bad = [...qf.querySelectorAll("input, select, textarea")].filter((el) => el.name && !el.checkValidity());
      if (bad.length) {
        bad.forEach((el) => fieldErr(el.name, el.validationMessage));
        bad[0].focus();
        return;
      }
      const elapsed = Date.now() - started;
      // Time trap: people do not finish this form within 3 seconds of the page loading.
      if (elapsed < 3000) { showError("That was very quick. Please check your details and send again."); return; }
      const data = Object.fromEntries(new FormData(qf));
      const payload = { ...data, kind, consent: qf.consent.checked, turnstile: data["cf-turnstile-response"] || "", page: location.pathname + location.search, elapsed };
      delete payload["cf-turnstile-response"];
      const btn = $("button[type=submit]", qf);
      btn.disabled = true;
      let res, out = {};
      try {
        res = await fetch("/api/enquiry", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
        out = await res.json().catch(() => ({}));
      } catch (err) {}
      btn.disabled = false;
      if (out.ok && out.ref) return showDone(out.ref, out.delivered === true);
      if (out.errors) {
        const names = Object.keys(out.errors);
        names.forEach((n) => fieldErr(n, out.errors[n]));
        qf.elements[names[0]]?.focus?.();
        showError("Please check the highlighted fields.");
      } else if (res && res.status === 400 && out.error) {
        showError(out.error);
      } else {
        // The server is unreachable or busy: give the visitor a reference and the WhatsApp and email buttons anyway.
        return showDone(localRef(), false);
      }
      if (window.turnstile) try { window.turnstile.reset(); } catch (err) {}
    });
  }

  /* buy requirements: hide rows past their expiry date even before the next build */
  const breq = $(".breq");
  if (breq) {
    const today = new Date().toISOString().slice(0, 10);
    const rowsLeft = $("tbody tr", breq).filter((tr) => { const gone = tr.dataset.expires < today; tr.hidden = gone; return !gone; }).length;
    if (!rowsLeft) { breq.closest(".table-scroll").hidden = true; $(".breq__none").hidden = false; }
  }

  /* contact form: hands off to WhatsApp or email */
  const form = $("#enquiry");
  if (form) {
    const p = new URLSearchParams(location.search);
    const topic = p.get("topic");
    if (topic && form.topic.querySelector(`option[value="${topic}"]`)) form.topic.value = topic;
    const proj = p.get("project");
    if (proj) {
      const title = form.dataset.projects ? JSON.parse(form.dataset.projects)[proj] : null;
      if (title) form.message.value = `I'm interested in buying ${p.get("qty") ? fmt(+p.get("qty")) + " tCO2e of " : ""}"${title}". Please share availability and next steps.`;
    }
    // From a sample listing's "Ask for similar credits" button.
    const similar = p.get("similar");
    if (similar) {
      const title = form.dataset.projects ? JSON.parse(form.dataset.projects)[similar] : null;
      if (title) form.message.value = `I'm looking for credits similar to the "${title}" sample listing. Please share what is currently available.`;
    }
    if (p.get("q")) form.message.value = `Question: ${p.get("q")}`;
    const compose = () => {
      const f = new FormData(form);
      const topicLabel = form.topic.selectedOptions[0].text;
      return [
        `Enquiry: ${topicLabel}`,
        `Name: ${f.get("name")}`,
        f.get("company") ? `Company: ${f.get("company")}` : null,
        `Email: ${f.get("email")}`,
        f.get("phone") ? `Phone: ${f.get("phone")}` : null,
        f.get("volume") ? `Indicative volume: ${f.get("volume")} tCO2e` : null,
        "",
        f.get("message"),
      ].filter((x) => x !== null).join("\n");
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const via = e.submitter?.value || "whatsapp";
      const text = compose();
      if (via === "email") {
        location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent("Carbon credit enquiry — " + form.topic.selectedOptions[0].text)}&body=${encodeURIComponent(text)}`;
      } else {
        window.open(`https://wa.me/${WA}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      }
      $(".form__ok", form).style.display = "block";
    });
  }

  /* data tables and question hub: type to filter rows */
  $$("[data-filter]").forEach((inp) => {
    const id = inp.dataset.filter;
    const table = $(`[data-filter-table="${id}"]`);
    const rows = table ? $$("tbody tr", table) : $$(`[data-filter-item="${id}"]`);
    const count = $(`[data-filter-count="${id}"]`), empty = $(`[data-filter-empty="${id}"]`);
    const txt = rows.map((r) => r.textContent.toLowerCase());
    inp.addEventListener("input", () => {
      const ws = inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let n = 0;
      rows.forEach((r, i) => { const ok = ws.every((w) => txt[i].includes(w)); r.hidden = !ok; if (ok) n++; });
      $$(".qgroup").forEach((g) => { g.hidden = ws.length > 0 && !$$("[data-filter-item]", g).some((x) => !x.hidden); });
      if (count) count.textContent = ws.length ? `${n} of ${rows.length} shown` : "";
      if (empty) empty.hidden = n > 0;
    });
  });

  /* CORSIA questionnaires: result on the page, no email; "Send this to our desk" pre-fills the form */
  $$("form[data-quiz]").forEach((qz) => {
    const res = qz.parentElement.querySelector(".quiz-res"), err = $(".quiz__err", qz);
    const qs = $$(".quiz__q", qz);
    const escH = (t) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]);
    const li = (a) => a.map((t) => `<li>${escH(t)}</li>`).join("") || "<li>None</li>";
    qz.addEventListener("submit", (e) => {
      e.preventDefault();
      const ans = qs.map((f) => (f.querySelector("input:checked") || {}).value);
      qs.forEach((f, i) => f.classList.toggle("is-missing", !ans[i]));
      if (ans.some((a) => !a)) { err.hidden = false; qs[ans.findIndex((a) => !a)].scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      err.hidden = true;
      const ok = [], miss = [], next = [];
      qs.forEach((f, i) => { const q = f.dataset.q; if (ans[i] === "yes") ok.push(q); else { miss.push(`${q} (${ans[i] === "no" ? "no" : "not sure"})`); next.push(f.dataset.next); } });
      $(".quiz-res__ok", res).innerHTML = li(ok);
      $(".quiz-res__miss", res).innerHTML = li(miss);
      $(".quiz-res__next", res).innerHTML = next.length ? li(next) : "<li>You answered yes to every question. Keep the documents ready and check the dates on the deadlines page.</li>";
      $(".quiz-res__sum", res).textContent = `${ok.length} of ${qs.length} ready. ${miss.length ? `${miss.length} to sort out.` : "Nothing missing."}`;
      const notes = `${qz.dataset.title}: ${ok.length}/${qs.length} ready.\nMissing or not sure:\n${miss.map((m) => "- " + m).join("\n") || "- none"}`.slice(0, 2000);
      const send = $(".quiz-res__send", res);
      const u = new URL(send.getAttribute("href").split("?")[0], location.href);
      u.searchParams.set(qz.dataset.kind === "quote" ? "role" : "sellerType", qz.dataset.role);
      u.searchParams.set("notes", notes);
      send.href = u.pathname + u.search;
      res.hidden = false;
      track("questionnaire_finished", { quiz: qz.dataset.quiz, ready: ok.length });
      res.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("[data-quiz-reset]", res).addEventListener("click", () => { qz.reset(); res.hidden = true; qs.forEach((f) => f.classList.remove("is-missing")); qz.scrollIntoView({ behavior: "smooth" }); });
  });
})();
