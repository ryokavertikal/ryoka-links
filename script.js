(function () {
  "use strict";

  const ALL = "Semua";
  const NS = "http://www.w3.org/2000/svg";
  const NEW_DAYS = 14; // link dianggap "Baru" selama 14 hari sejak tanggal added

  const state = { data: null, links: [], category: ALL, query: "" };

  const $ = (id) => document.getElementById(id);
  const els = {
    nav: $("nav"),
    navLinks: $("nav-links"),
    menuBtn: $("menu-btn"),
    themeBtn: $("theme-btn"),
    brand: $("brand-name"),
    heading: $("site-heading"),
    subtitle: $("site-subtitle"),
    search: $("search"),
    chips: $("chips"),
    content: $("content"),
    status: $("status"),
    about: $("tentang"),
    aboutBody: $("about-body"),
    stats: $("stats"),
    contact: $("kontak"),
    contactList: $("contact-list"),
    footName: $("foot-name"),
    year: $("year"),
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Helpers ----------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgEl(name, attrs) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    return node;
  }

  function getDomain(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch (e) {
      return url;
    }
  }

  // Angka yang selalu sama untuk teks yang sama (dipakai untuk warna card)
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function parseDate(value) {
    const t = Date.parse(value);
    return Number.isNaN(t) ? 0 : t;
  }

  function isNew(link) {
    return link._time > 0 && Date.now() - link._time <= NEW_DAYS * 86400000;
  }

  // Terbaru dulu. Tanpa tanggal: yang ditulis lebih bawah di links.json dianggap lebih baru.
  function newestFirst(a, b) {
    return b._time - a._time || b._order - a._order;
  }

  function matches(link, q) {
    if (!q) return true;
    const haystack = [link.title, link.description, link.category, getDomain(link.url)]
      .join(" ")
      .toLowerCase();
    return q
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every((word) => haystack.includes(word));
  }

  // ---------- Tema (manual, ikon saja) ----------
  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function syncThemeButton() {
    const dark = currentTheme() === "dark";
    els.themeBtn.setAttribute("aria-label", dark ? "Ganti ke mode terang" : "Ganti ke mode gelap");
    els.themeBtn.title = dark ? "Mode terang" : "Mode gelap";
  }

  els.themeBtn.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch (e) {}
    syncThemeButton();
  });

  // ---------- Navbar ----------
  function setMenu(open) {
    els.navLinks.classList.toggle("is-open", open);
    els.menuBtn.setAttribute("aria-expanded", String(open));
    els.menuBtn.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
  }

  function goHome() {
    if (state.data && state.category !== ALL) {
      state.category = ALL;
      renderChips();
      renderContent();
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function goTo(id) {
    const target = $(id);
    if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  els.nav.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-nav]");
    if (!a) return;
    e.preventDefault();
    const id = a.dataset.nav;
    if (id === "beranda") goHome();
    else goTo(id);
    setMenu(false);
  });

  els.menuBtn.addEventListener("click", () => {
    setMenu(els.menuBtn.getAttribute("aria-expanded") !== "true");
  });

  document.addEventListener("click", (e) => {
    if (!els.nav.contains(e.target)) setMenu(false);
  });

  // Menu yang sedang aktif mengikuti posisi gulir
  let ticking = false;
  function updateActiveNav() {
    ticking = false;
    const ids = ["beranda", "kategori", "tentang", "kontak"].filter((id) => $(id) && !$(id).hidden);
    const line = window.innerHeight * 0.4;
    let current = ids[0];
    ids.forEach((id) => {
      if ($(id).getBoundingClientRect().top <= line) current = id;
    });
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) current = ids[ids.length - 1];

    els.navLinks.querySelectorAll("a[data-nav]").forEach((a) => {
      if (a.dataset.nav === current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }

  function requestActiveNav() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateActiveNav);
    }
  }

  window.addEventListener("scroll", requestActiveNav, { passive: true });
  window.addEventListener("resize", requestActiveNav);

  // ---------- Render link ----------
  function buildIcon(link, domain) {
    const box = el("div", "icon");
    const img = new Image();
    img.alt = "";
    img.width = 26;
    img.height = 26;
    img.loading = "lazy";
    img.src = "https://www.google.com/s2/favicons?sz=128&domain=" + encodeURIComponent(domain);
    img.onerror = function () {
      box.textContent = (link.title || domain).charAt(0).toUpperCase();
    };
    box.appendChild(img);
    return box;
  }

  function buildOpenIcon() {
    const svg = svgEl("svg", {
      class: "open",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    });
    svg.appendChild(svgEl("path", { d: "M15 3h6v6" }));
    svg.appendChild(svgEl("path", { d: "M10 14 21 3" }));
    svg.appendChild(svgEl("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }));
    return svg;
  }

  function buildCard(link, showCategory) {
    const domain = getDomain(link.url);

    // Seluruh card adalah link biasa: klik di mana saja langsung membuka tab baru
    const a = el("a", "card");
    a.href = link.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.style.setProperty("--h", hash(domain) % 360);

    const body = el("div", "card-body");

    const title = el("h3", "card-title", link.title);
    if (isNew(link)) title.appendChild(el("span", "new", "Baru"));
    body.appendChild(title);

    if (link.description) body.appendChild(el("p", "card-desc", link.description));

    const meta = el("div", "meta");
    meta.appendChild(el("span", "domain", domain));
    if (showCategory) meta.appendChild(el("span", "pill", link.category));
    body.appendChild(meta);

    a.appendChild(buildIcon(link, domain));
    a.appendChild(body);
    a.appendChild(buildOpenIcon());
    return a;
  }

  function renderChips() {
    els.chips.textContent = "";

    const items = [{ name: ALL, count: state.links.length }].concat(
      state.data.categories.map((c) => ({
        name: c.name,
        count: state.links.filter((l) => l.category === c.name).length,
      }))
    );

    items.forEach((item) => {
      const b = el("button", "chip", item.name);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(item.name === state.category));
      b.appendChild(el("span", "count", String(item.count)));
      b.addEventListener("click", () => {
        state.category = item.name;
        renderChips();
        renderContent();
      });
      els.chips.appendChild(b);
    });
  }

  function renderContent() {
    els.content.textContent = "";

    const home = state.category === ALL;
    const links = state.links
      .filter((l) => home || l.category === state.category)
      .filter((l) => matches(l, state.query))
      .sort(newestFirst);

    els.status.className = "status";

    if (!links.length) {
      els.status.textContent =
        "Tidak ada link yang cocok. Coba kata kunci lain atau pilih kategori Semua.";
      return;
    }
    els.status.textContent = "";

    const section = el("section", "category");
    const h2 = el("h2", "", home ? "Terbaru ditambahkan" : state.category);
    h2.appendChild(el("small", "", links.length + " link"));
    section.appendChild(h2);

    const grid = el("div", "grid");
    links.forEach((l) => grid.appendChild(buildCard(l, home)));
    section.appendChild(grid);
    els.content.appendChild(section);
  }

  // ---------- Tentang & Kontak ----------
  function renderAbout(site) {
    const paragraphs = [].concat(site.about || []).filter(Boolean);
    const latest = state.links.reduce((max, l) => Math.max(max, l._time), 0);

    const stats = [
      { value: String(state.links.length), label: "Link tersimpan" },
      { value: String(state.data.categories.length), label: "Kategori" },
    ];
    if (latest) {
      stats.push({
        value: new Date(latest).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }),
        label: "Terakhir diperbarui",
      });
    }

    if (!paragraphs.length) return;

    paragraphs.forEach((p) => els.aboutBody.appendChild(el("p", "", p)));
    stats.forEach((s) => {
      const box = el("div", "stat");
      box.appendChild(el("span", "stat-value", s.value));
      box.appendChild(el("span", "stat-label", s.label));
      els.stats.appendChild(box);
    });
    els.about.hidden = false;
  }

  function renderContact(site) {
    const items = [].concat(site.contact || []).filter((c) => c && c.label && c.url);
    if (!items.length) return;

    items.forEach((c) => {
      const a = el("a", "contact-link", c.label);
      a.href = c.url;
      if (/^https?:/i.test(c.url)) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      els.contactList.appendChild(a);
    });
    els.contact.hidden = false;
  }

  // ---------- Init ----------
  function showError(message) {
    els.subtitle.textContent = "";
    els.status.className = "status error";
    els.status.textContent = message;
  }

  async function init() {
    syncThemeButton();
    els.year.textContent = new Date().getFullYear();

    try {
      const res = await fetch("links.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      state.data = await res.json();
    } catch (err) {
      showError(
        "Gagal memuat links.json. Jika file dibuka langsung dari komputer, " +
          "jalankan lewat server lokal (misalnya ekstensi Live Server di VS Code) " +
          "atau buka versi yang sudah di-deploy di Vercel."
      );
      requestActiveNav();
      return;
    }

    const site = state.data.site || {};
    if (site.title) {
      document.title = site.title;
      els.brand.textContent = site.title;
      els.footName.textContent = site.title;
    }
    els.heading.textContent = site.heading || site.title || "";
    els.subtitle.textContent = site.subtitle || "";

    // Ratakan semua link jadi satu daftar, simpan kategori dan urutan penulisannya
    let order = 0;
    state.data.categories.forEach((cat) => {
      cat.links.forEach((l) => {
        state.links.push(
          Object.assign({}, l, { category: cat.name, _order: order++, _time: parseDate(l.added) })
        );
      });
    });

    renderChips();
    renderContent();
    renderAbout(site);
    renderContact(site);

    // Sembunyikan menu yang bagiannya kosong
    ["tentang", "kontak"].forEach((id) => {
      if ($(id).hidden) {
        const link = els.navLinks.querySelector('a[data-nav="' + id + '"]');
        if (link) link.parentElement.remove();
      }
    });

    updateActiveNav();
  }

  els.search.addEventListener("input", (e) => {
    state.query = e.target.value.trim();
    if (state.data) renderContent();
  });

  // Tekan "/" untuk langsung mengetik di kolom cari
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (e.key === "/" && !typing) {
      e.preventDefault();
      els.search.focus();
    }
    if (e.key === "Escape") {
      setMenu(false);
      if (document.activeElement === els.search) {
        els.search.value = "";
        state.query = "";
        els.search.blur();
        if (state.data) renderContent();
      }
    }
  });

  init();
})();