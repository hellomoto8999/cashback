(function () {
  "use strict";

  var DATA = window.CASHBACK_DATA || null;

  var PLATFORM_COLORS = {
    topcashback: "#2f6bd8",
    buyon: "#e8590c",
    bestshopping: "#0e8f8f",
    bitcashback: "#d99a00",
    letyshops: "#7c5cd6",
    widilo: "#e5b115",
    beruby: "#e6007e",
    woolsocks: "#2e8b45",
    mygiftcard: "#c8102e",
    benefithub: "#334155",
    convenzioniaziendali: "#9a3412",
    ennevolte: "#05603a",
    convenzioniperte: "#1d4ed8"
  };

  var MOBILE_QUERY = window.matchMedia ? window.matchMedia("(max-width: 760px)") : { matches: false };
  function isMobile() { return !!MOBILE_QUERY.matches; }
  var PAGE_SIZE = isMobile() ? 40 : 250;

  var state = {
    q: "",
    category: "",
    sort: "name",
    platforms: {},
    visible: PAGE_SIZE,
    tableOpen: !isMobile(),
    tablePinned: false
  };

  var COPY = {
    hint: "Clicca una percentuale per aprire l'offerta sulla piattaforma.",
    empty: "Nessuna offerta trovata. Prova a cambiare ricerca o categoria.",
    placeholder: "Cerca un negozio o una gift card…",
    unit: "offerte"
  };

  // Brand noti: il showcase in hero resta credibile anche quando le
  // promozioni temporanee spingono in alto software e VPN.
  var POPULAR = {};
  [
    "temu", "qvc", "redcare", "shein", "kiko", "xbox", "douglas", "hm",
    "yeppon", "aliexpress", "xiaomi", "adidas", "asus", "lego", "ibs",
    "groupon", "bimbostore", "footlocker", "nintendostore", "zalando",
    "nike", "decathlon", "sephora", "mediaworld", "unieuro", "euronics",
    "zara", "ikea", "asos", "carrefour", "esselunga", "conad", "coop",
    "pam", "bookingcom", "expedia", "hotelscom", "lastminute", "ryanair",
    "easyjet", "italo", "trenitalia", "drmax", "rituals", "lush",
    "feltrinelli", "toystore", "chicco", "samsung", "apple", "sony", "hp",
    "dell", "lenovo", "playstation", "nintendo", "steam", "disney",
    "disneystore", "netflix", "spotify"
  ].forEach(function (k) { POPULAR[k] = 1; });

  // Casing editoriale per i brand che le fonti restituiscono in modo incoerente.
  var NAME_FIX = {
    qvc: "QVC", kiko: "KIKO", asus: "ASUS", ibs: "IBS", shein: "SHEIN",
    hm: "H&M", bimbostore: "Bimbo Store", footlocker: "Foot Locker",
    nintendostore: "Nintendo Store", lastminute: "lastminute.com",
    bookingcom: "Booking.com", hotelscom: "Hotels.com", drmax: "Dr. Max",
    salmoiraghivigano: "Salmoiraghi & Viganò", thefork: "TheFork",
    deliveroo: "Deliveroo", airbnb: "Airbnb", redcare: "Redcare",
    adidas: "Adidas", nike: "Nike", asos: "ASOS", ovs: "OVS", yoox: "YOOX"
  };
  function dname(m) { return NAME_FIX[m.key] || m.name; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function color(pid) { return PLATFORM_COLORS[pid] || "#123d2c"; }

  function platformById(pid) {
    return DATA.platforms.filter(function (p) { return p.id === pid; })[0];
  }

  function rateParts(display) {
    var m = /^(fino a\s+)?([0-9]+(?:[.,][0-9]+)?)\s*(%|€)$/i.exec(String(display || "").trim());
    if (!m) return { prefix: "", num: display || "", unit: "" };
    return { prefix: m[1] ? "fino a" : "", num: m[2], unit: m[3] };
  }


  var FAQ_ROTATION = [
    { q: "Come prelevo il cashback da TopCashback?", href: "faq.html#topcashback" },
    { q: "Quando paga BuyOn?", href: "faq.html#buyon" },
    { q: "Bestshopping: bonifico o buono Amazon?", href: "faq.html#bestshopping" },
    { q: "BitCashback paga in Bitcoin?", href: "faq.html#bitcashback" },
    { q: "Quanto tempo serve per LetyShops?", href: "faq.html#letyshops" },
    { q: "Come richiedo il saldo su Widilo?", href: "faq.html#widilo" },
    { q: "Beruby: qual è il minimo di prelievo?", href: "faq.html#beruby" },
    { q: "Woolsocks richiede un conto collegato?", href: "faq.html#woolsocks" },
    { q: "Le carte MyGiftCard sono scontate?", href: "faq.html#mygiftcard" },
    { q: "Come funziona il cashback sulle gift card?", href: "faq.html" },
    { q: "Perché una percentuale è indicata come “fino a”?", href: "faq.html" }
  ];

  function startFaqRotator() {
    var link = document.getElementById("faq-question");
    if (!link) return;
    var index = 0;
    var timer = null;
    function apply() {
      var item = FAQ_ROTATION[index];
      link.textContent = item.q;
      link.href = item.href;
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    function start() {
      if (timer) return;
      timer = setInterval(function () {
        if (document.hidden) return;
        index = (index + 1) % FAQ_ROTATION.length;
        apply();
      }, 60000);
    }
    apply();
    start();
    link.addEventListener("mouseenter", stop);
    link.addEventListener("focus", stop);
    link.addEventListener("mouseleave", start);
    link.addEventListener("blur", start);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else start();
    });
  }

  function boot() {
    if (DATA) return init();
    if (window.__noDataJs) {
      fetch("data.json").then(function (r) { return r.json(); }).then(function (d) {
        DATA = d; init();
      }).catch(function () {
        var tb = document.getElementById("tbody");
        if (tb) tb.innerHTML = '<tr><td class="empty">Impossibile caricare i dati. Esegui lo scraper per generare <code>site/data.js</code>.</td></tr>';
      });
    } else {
      setTimeout(boot, 50);
    }
  }

  function applyVariant() {
    var corporate = !!(DATA.corporate_sources && DATA.corporate_sources.length);
    document.documentElement.classList.toggle("corp-variant", corporate);
    var foot = document.querySelector(".site-footer .footer-note");
    if (corporate && foot && !document.getElementById("corporate-footnote")) {
      var span = document.createElement("span");
      span.id = "corporate-footnote";
      span.textContent = " I dati dei portali aziendali restano locali e non vengono pubblicati; le colonne aziendali richiedono l'accesso ai rispettivi portali.";
      foot.appendChild(span);
    }
    var lede = document.getElementById("hero-lede");
    if (lede) {
      var n = DATA.platforms.length;
      var words = { 9: "Nove", 10: "Dieci", 11: "Undici", 12: "Dodici", 13: "Tredici", 14: "Quattordici" };
      var word = words[n] || String(n);
      var corpCount = corporate ? DATA.corporate_sources.length : 0;
      var corpWords = { 1: "una", 2: "due", 3: "tre", 4: "quattro" };
      var corpPhrase = corpCount ? ", di cui " + (corpWords[corpCount] || corpCount) + " aziendali" : "";
      lede.textContent = word + " piattaforme italiane" + corpPhrase +
        ", oltre " + fmtInt(DATA.merchants.length) + " negozi e " + fmtInt((DATA.giftcards || []).length) +
        " gift card. Cerca un negozio e vedi quanto rimborsa ciascuna.";
    }
  }

  function init() {
    DATA.platforms.forEach(function (p) { state.platforms[p.id] = true; });
    applyVariant();
    initConvenzioni();
    buildPlatformChips();
    buildCategorySelect();
    bindEvents();
    buildHeroMeta();
    render();
    syncTopbar();
    scrollToHash();
    startFaqRotator();
    window.addEventListener("hashchange", scrollToHash);
  }

  function scrollToHash() {
    if (!location.hash) return;
    var el = document.querySelector(location.hash);
    if (!el) return;
    requestAnimationFrame(function () {
      el.scrollIntoView({ block: "start" });
    });
  }

  function buildPlatformChips() {
    var box = document.getElementById("platform-toggles");
    box.innerHTML = "";
    platformIds().forEach(function (pid) {
      if (state.platforms[pid] === undefined) state.platforms[pid] = true;
      var p = platformById(pid);
      if (!p) return;
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip " + (state.platforms[pid] ? "is-on" : "is-off");
      chip.dataset.pid = pid;
      chip.setAttribute("aria-pressed", state.platforms[pid] ? "true" : "false");
      chip.title = (state.platforms[pid] ? "Mostra solo " : "Aggiungi ") + p.name;
      chip.innerHTML =
        '<span class="pdot" style="--dot:' + color(pid) + '"></span>' +
        esc(p.name);
      chip.addEventListener("click", function () { onPlatformClick(pid); });
      box.appendChild(chip);
    });
    var reset = document.createElement("button");
    reset.type = "button";
    reset.className = "chip-reset";
    reset.textContent = "Tutte";
    reset.setAttribute("aria-pressed", "true");
    reset.title = "Mostra tutte le piattaforme";
    reset.addEventListener("click", function () {
      platformIds().forEach(function (pid) { state.platforms[pid] = true; });
      state.visible = PAGE_SIZE;
      if (isMobile() && !state.tablePinned) state.tableOpen = false;
      syncPlatformChips();
      render();
    });
    box.appendChild(reset);
    syncPlatformChips();
  }

  function onPlatformClick(pid) {
    var all = platformIds();
    var active = activePlatforms();
    var on = !!state.platforms[pid];
    var allOn = active.length === all.length;

    if (allOn) {
      // Dal filtro "tutte" il primo click isola la piattaforma scelta.
      all.forEach(function (id) { state.platforms[id] = (id === pid); });
    } else if (!on) {
      // Poi ogni click su una piattaforma spenta la aggiunge.
      state.platforms[pid] = true;
    } else if (active.length === 1) {
      // Click sull'unica piattaforma attiva: torna a tutte.
      all.forEach(function (id) { state.platforms[id] = true; });
    } else {
      // Click su una piattaforma già attiva in un gruppo: la toglie.
      state.platforms[pid] = false;
    }
    state.visible = PAGE_SIZE;
    if (isMobile()) {
      var hasFilter = activePlatforms().length !== platformIds().length;
      if (hasFilter) state.tableOpen = true;
      else if (!state.tablePinned) state.tableOpen = false;
    }
    syncPlatformChips();
    render();
  }

  function syncPlatformChips() {
    var box = document.getElementById("platform-toggles");
    if (!box) return;
    var all = platformIds();
    var active = activePlatforms();
    all.forEach(function (pid) {
      var chip = box.querySelector('[data-pid="' + pid + '"]');
      if (!chip) return;
      var on = !!state.platforms[pid];
      chip.classList.toggle("is-on", on);
      chip.classList.toggle("is-off", !on);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
      chip.title = (on ? "Mostra solo " : "Aggiungi ") + (platformById(pid) || {}).name;
    });
    var reset = box.querySelector(".chip-reset");
    if (reset) {
      var allOn = active.length === all.length;
      reset.classList.toggle("is-active", allOn);
      reset.setAttribute("aria-pressed", allOn ? "true" : "false");
      reset.title = allOn ? "Tutte le piattaforme sono già attive" : "Mostra tutte le piattaforme";
    }
  }

  function buildCategorySelect() {
    var sel = document.getElementById("category");
    sel.innerHTML = '<option value="">Tutte le categorie</option>';
    var present = {};
    allOffers().forEach(function (m) { present[m.category] = 1; });
    DATA.categories.forEach(function (c) {
      if (!present[c]) return;
      var opt = document.createElement("option");
      opt.value = c; opt.textContent = c;
      sel.appendChild(opt);
    });
    if (state.category && !present[state.category]) state.category = "";
    sel.value = state.category;
  }

  function bindEvents() {
    document.getElementById("q").addEventListener("input", function (e) {
      state.q = e.target.value.trim().toLowerCase();
      state.visible = PAGE_SIZE;
      if (isMobile()) {
        if (state.q) state.tableOpen = true;
        else if (!state.tablePinned) state.tableOpen = false;
      }
      render();
    });
    document.getElementById("category").addEventListener("change", function (e) {
      state.category = e.target.value;
      state.visible = PAGE_SIZE;
      if (isMobile()) {
        if (state.category) state.tableOpen = true;
        else if (!state.tablePinned) state.tableOpen = false;
      }
      render();
    });
    var tableToggle = document.getElementById("table-toggle");
    if (tableToggle) tableToggle.addEventListener("click", function () {
      state.tableOpen = !state.tableOpen;
      state.tablePinned = state.tableOpen;
      render();
    });
    document.getElementById("sort").addEventListener("change", function (e) {
      state.sort = e.target.value;
      state.visible = PAGE_SIZE;
      render();
    });
    document.getElementById("load-more").addEventListener("click", function () {
      state.visible += PAGE_SIZE;
      render();
    });
    window.addEventListener("scroll", syncTopbar, { passive: true });
    if (MOBILE_QUERY.addEventListener) {
      MOBILE_QUERY.addEventListener("change", function (e) {
        state.tableOpen = !e.matches ? true : (state.tablePinned ? state.tableOpen : false);
        render();
      });
    }

    // Alleggerisce la pagina durante il pinch-to-zoom.
    var zoomTimer;
    document.addEventListener("touchstart", function (e) {
      if (e.touches.length > 1) {
        clearTimeout(zoomTimer);
        document.documentElement.classList.add("is-zooming");
      }
    }, { passive: true });
    document.addEventListener("touchend", function (e) {
      if (e.touches.length < 2) {
        clearTimeout(zoomTimer);
        zoomTimer = setTimeout(function () {
          document.documentElement.classList.remove("is-zooming");
        }, 160);
      }
    }, { passive: true });
  }

  function syncTopbar() {
    var top = document.getElementById("topbar");
    if (top) top.classList.toggle("is-stuck", window.scrollY > 8);
  }

  function snapshot(list, pids) {
    return list.map(function (m) {
      var best = bestFor(m, pids);
      return { m: m, best: best, score: best ? best.score : -1 };
    });
  }

  function bestFor(m, pids) {
    var best = null;
    pids.forEach(function (pid) {
      var cell = m.platforms[pid];
      if (!cell) return;
      var r = cell.rate;
      var score = (r.type === "percent" ? 1000 : 0) + r.value;
      if (!best || score > best.score) {
        best = { pid: pid, score: score, value: r.value, type: r.type, rate: r };
      }
    });
    return best;
  }

  var OFFERS = null;

  function allOffers() {
    if (OFFERS) return OFFERS;
    var purchases = DATA.merchants.map(function (m) {
      var copy = Object.assign({}, m);
      copy.kind = "purchase";
      return copy;
    });
    var gifts = (DATA.giftcards || []).map(function (m) {
      var copy = Object.assign({}, m);
      copy.kind = "giftcard";
      return copy;
    });
    OFFERS = purchases.concat(gifts);
    return OFFERS;
  }

  function platformIds() {
    return DATA.platforms.map(function (p) { return p.id; });
  }

  function activePlatforms() {
    return platformIds().filter(function (pid) { return state.platforms[pid]; });
  }

  function filtered(pids) {
    var active = pids || activePlatforms();
    if (!active.length) return [];
    return allOffers().filter(function (m) {
      if (state.category && m.category !== state.category) return false;
      if (state.q && m.name.toLowerCase().indexOf(state.q) === -1) return false;
      // Mostra solo le offerte acquistabili su almeno una piattaforma attiva.
      var hasActive = active.some(function (pid) { return !!m.platforms[pid]; });
      if (!hasActive) return false;
      return true;
    });
  }

  function sortRows(list, pids) {
    var rows = snapshot(list, pids);
    rows.sort(function (a, b) {
      if (state.sort === "name") {
        var byName = a.m.name.localeCompare(b.m.name, "it");
        if (byName) return byName;
        return a.m.kind === "purchase" ? -1 : 1;
      }
      if (state.sort === "best-desc") return b.score - a.score;
      if (state.sort === "best-asc") return (a.score < 0 ? Infinity : a.score) - (b.score < 0 ? Infinity : b.score);
      if (state.sort === "count") {
        var ca = Object.keys(a.m.platforms).filter(function (p) { return pids.indexOf(p) !== -1; }).length;
        var cb = Object.keys(b.m.platforms).filter(function (p) { return pids.indexOf(p) !== -1; }).length;
        if (cb !== ca) return cb - ca;
      }
      var byName2 = a.m.name.localeCompare(b.m.name, "it");
      if (byName2) return byName2;
      return a.m.kind === "purchase" ? -1 : 1;
    });
    return rows;
  }

  /* ------------------------------ hero ------------------------------ */

  function heroPicks(min, max, limit, popularOnly) {
    var allPids = DATA.platforms.map(function (p) { return p.id; });
    var scored = DATA.merchants.map(function (m) {
      var best = bestFor(m, allPids);
      return best ? { m: m, best: best } : null;
    }).filter(function (x) {
      return x && x.best.type === "percent" && x.best.value >= min && x.best.value <= max;
    });

    if (popularOnly) {
      var popular = scored.filter(function (x) { return POPULAR[x.m.key]; });
      if (popular.length >= limit) scored = popular;
    }

    // Prefer merchants that really compete on more than one platform:
    // it keeps the showcase away from one-off promo spikes.
    var multi = scored.filter(function (x) { return Object.keys(x.m.platforms).length >= 2; });
    var pool = multi.length >= limit ? multi : scored;
    return pool.sort(function (a, b) { return b.best.value - a.best.value; }).slice(0, limit);
  }


  function buildHeroMeta() {
    var list = document.getElementById("hero-platforms");
    if (list) {
      list.innerHTML = DATA.platforms.map(function (p) {
        return '<li><span class="pdot" style="--dot:' + color(p.id) + '"></span>' + esc(p.name) + '</li>';
      }).join("");
    }
    renderHeroData();
  }

  function renderHeroData() {
    var el = document.getElementById("hero-data");
    if (!el) return;
    var offers = DATA.merchants.length + (DATA.giftcards || []).length;
    el.innerHTML = '<strong>' + fmtInt(offers) + '</strong> offerte · ' +
      '<strong>' + fmtInt(DATA.merchants.length) + '</strong> negozi · ' +
      '<strong>' + fmtInt((DATA.giftcards || []).length) + '</strong> gift card · ' +
      '<strong>' + DATA.platforms.length + '</strong> piattaforme';
  }

  function buildHero() {
    var top = heroPicks(3, 25, 3, true);

    var ol = document.getElementById("top-offers");
    ol.innerHTML = top.map(function (x, i) {
      var p = platformById(x.best.pid);
      var parts = rateParts(x.best.rate.display);
      return '<li>' +
        '<span class="off-rank">0' + (i + 1) + '</span>' +
        '<div><span class="off-name">' + esc(dname(x.m)) + '</span>' +
        '<span class="off-platform"><span class="pdot" style="--dot:' + color(p.id) + '"></span>' + esc(p.name) + '</span></div>' +
        '<span class="off-rate">' +
          (parts.prefix ? '<span class="off-up">' + parts.prefix + '</span>' : '') +
          esc(parts.num) + esc(parts.unit) +
        '</span>' +
      '</li>';
    }).join("");

    var count = document.getElementById("receipt-count");
    if (count) count.textContent = top.length ? top.length + " occasioni" : "in aggiornamento";

    var ticker = document.getElementById("ticker");
    var picks = heroPicks(4, 25, 14, true);

    if (ticker) {
      var seq = picks.map(function (x) {
        var parts = rateParts(x.best.rate.display);
        return '<span class="tick">' + esc(dname(x.m)) + ' <b>' + esc(parts.num) + esc(parts.unit) + '</b></span>';
      }).join("");
      ticker.innerHTML = seq + seq;
    }
  }

  /* ------------------------------ table ----------------------------- */

  function render() {
    var pids = activePlatforms();
    var mobile = isMobile();
    var rows = sortRows(filtered(pids), pids);
    var total = rows.length;
    var visibleRows = rows.slice(0, state.visible);
    var thead = document.getElementById("thead");
    thead.innerHTML = "<tr><th>Offerta</th>" + pids.map(function (pid) {
      var p = platformById(pid);
      return '<th class="platform"><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
        '<span class="pdot" style="--dot:' + color(pid) + '"></span>' + esc(p.short || p.name) + '</a></th>';
    }).join("") + "</tr>";

    var html = "";

    visibleRows.forEach(function (row) {
      var m = row.m;
      var kindLabel = m.kind === "giftcard" ? "Gift card" : "Cashback";
      html += '<tr class="merchant-row">';
      html += '<td class="merchant"><span class="m-name">' + esc(dname(m)) + '</span>' +
        '<span class="m-meta">' +
        '<span class="kind-badge ' + (m.kind === "giftcard" ? "kind-gift" : "kind-purchase") + '">' +
        kindLabel + '</span></span></td>';

      pids.forEach(function (pid) {
        var cell = m.platforms[pid];
        if (!cell) {
          html += '<td class="cell-none" data-label="' + esc(platformById(pid).short || platformById(pid).name) + '"><span class="none">—</span></td>';
          return;
        }
        var parts = rateParts(cell.rate.display);
        var best = row.best && row.best.pid === pid;
        var chip = '<span class="rate' + (best ? " is-best" : "") + '">' +
          (parts.prefix ? '<span class="prefix">' + esc(parts.prefix) + '</span>' : "") +
          '<span class="num">' + esc(parts.num) + '</span>' +
          '<span class="unit">' + esc(parts.unit) + '</span>' +
          (best ? '<svg class="best-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : "") +
          "</span>";
        html += '<td class="rate-cell" data-label="' + esc(platformById(pid).short || platformById(pid).name) + '">' +
          (cell.url ? '<a class="rate-link" href="' + esc(cell.url) + '" target="_blank" rel="noopener" aria-label="' + esc(dname(m) + " (" + kindLabel + "), " + platformById(pid).name + ", cashback " + cell.rate.display) + '">' + chip + "</a>" : chip) +
          "</td>";
      });
      html += "</tr>";
    });

    document.getElementById("tbody").innerHTML = html;
    var empty = document.getElementById("empty");
    empty.hidden = total > 0;
    empty.textContent = pids.length ? COPY.empty : "Seleziona almeno una piattaforma.";

    var unit = total === 1 ? "offerta" : COPY.unit;
    var count = document.getElementById("count");
    if (total > visibleRows.length) {
      count.textContent = "Mostrati " + fmtInt(visibleRows.length) + " di " + fmtInt(total) + " " + unit;
    } else {
      count.textContent = fmtInt(total) + " " + unit + " su " + fmtInt(allOffers().length);
    }

    var wrap = document.getElementById("load-more-wrap");
    var more = document.getElementById("load-more");
    var remaining = total - visibleRows.length;
    if (wrap) wrap.hidden = remaining <= 0 || (mobile && !state.tableOpen);
    if (more && remaining > 0) {
      more.textContent = "Mostra altri " + fmtInt(Math.min(PAGE_SIZE, remaining)) + " " + unit;
    }

    var control = document.getElementById("mobile-table-control");
    var panel = document.getElementById("table-panel");
    var resultBar = document.querySelector(".result-bar");
    if (mobile) {
      if (control) control.hidden = false;
      if (panel) panel.hidden = !state.tableOpen;
      if (resultBar) resultBar.hidden = !state.tableOpen;
      var toggle = document.getElementById("table-toggle");
      var hint = document.getElementById("mobile-table-hint");
      if (toggle) {
        toggle.textContent = state.tableOpen ? "Nascondi tabella" : "Mostra tutte le offerte";
        toggle.setAttribute("aria-expanded", state.tableOpen ? "true" : "false");
      }
      if (hint) hint.textContent = state.tableOpen
        ? "Cerca un negozio per filtrare."
        : "Cerca un negozio per vedere i risultati.";
    } else {
      if (control) control.hidden = true;
      if (panel) panel.hidden = false;
      if (resultBar) resultBar.hidden = false;
    }

    renderHeroData();
    renderDates();
  }

  function renderStats() {
    var offers = DATA.merchants.length + (DATA.giftcards || []).length;
    document.getElementById("stats").innerHTML =
      stat(fmtInt(offers), "Offerte totali") +
      stat(fmtInt(DATA.merchants.length), "Negozi") +
      stat(fmtInt((DATA.giftcards || []).length), "Gift card") +
      stat(DATA.platforms.length, "Piattaforme");
  }

  function stat(v, label) {
    return '<div class="stat"><b>' + esc(v) + "</b><span>" + esc(label) + "</span></div>";
  }

  function fmtInt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }


  /* ------------------- convenzioni aziendali (solo locale) ------------------- */
  var CONV_PAGE = 24;
  var convState = { source: "all", q: "", visible: CONV_PAGE };

  function initConvenzioni() {
    var list = DATA.corporate_convenzioni || [];
    if (!list.length) return;
    var main = document.querySelector("main");
    if (!main) return;
    var section = document.createElement("section");
    section.className = "conv-section";
    section.id = "convenzioni";
    section.innerHTML =
      '<div class="wrap">' +
        '<div class="conv-head"><div>' +
          '<p class="hero-kicker">Portali aziendali</p>' +
          '<h2>Convenzioni e sconti aziendali</h2>' +
          '<p class="conv-lede">Sconti, prezzi convenzionati e coupon dei portali aziendali che non erogano cashback. Non sono percentuali di cashback: si aprono sul portale e richiedono l\'accesso.</p>' +
        '</div></div>' +
        '<button type="button" class="btn btn-ghost conv-toggle" id="conv-toggle" aria-expanded="false" aria-controls="conv-panel"></button>' +
        '<div class="conv-panel" id="conv-panel" hidden>' +
          '<div class="field conv-search"><label for="conv-q">Cerca tra le convenzioni</label>' +
          '<input id="conv-q" type="search" placeholder="Negozio, servizio, categoria…" autocomplete="off" spellcheck="false" /></div>' +
          '<div class="conv-tabs chips" id="conv-tabs" role="tablist" aria-label="Filtra per portale"></div>' +
          '<p class="conv-count" id="conv-count" aria-live="polite"></p>' +
          '<div class="conv-grid" id="conv-grid"></div>' +
          '<p class="empty" id="conv-empty" hidden>Nessuna convenzione trovata. Prova a cambiare ricerca o portale.</p>' +
          '<div class="conv-more-wrap" id="conv-more-wrap" hidden><button type="button" class="btn btn-ghost" id="conv-more">Mostra altre convenzioni</button></div>' +
        '</div>' +
      '</div>';
    var tableSection = document.getElementById("tabella");
    if (tableSection && tableSection.parentNode === main) main.insertBefore(section, tableSection.nextSibling);
    else main.appendChild(section);

    var toggle = section.querySelector("#conv-toggle");
    var panel = section.querySelector("#conv-panel");
    var tabs = section.querySelector("#conv-tabs");
    var q = section.querySelector("#conv-q");
    var groups = [], byId = {};
    list.forEach(function (c) {
      var id = c.source || "altro";
      if (!byId[id]) { byId[id] = { id: id, name: c.source_name || id, n: 0 }; groups.push(byId[id]); }
      byId[id].n += 1;
    });
    var tabsHtml = '<button type="button" class="chip is-on" role="tab" aria-selected="true" data-source="all">Tutte <span class="conv-tab-n">' + fmtInt(list.length) + '</span></button>';
    groups.forEach(function (g) {
      tabsHtml += '<button type="button" class="chip" role="tab" aria-selected="false" data-source="' + esc(g.id) + '">' + esc(g.name) + ' <span class="conv-tab-n">' + fmtInt(g.n) + '</span></button>';
    });
    tabs.innerHTML = tabsHtml;
    function toggleTexts(open) {
      toggle.textContent = open ? "Nascondi convenzioni e sconti" : "Mostra " + fmtInt(list.length) + " convenzioni e sconti";
    }
    toggleTexts(false);
    toggle.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggleTexts(open);
      if (open) renderConvenzioni();
    });
    tabs.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("button[data-source]") : null;
      if (!btn) return;
      convState.source = btn.getAttribute("data-source");
      convState.visible = CONV_PAGE;
      var all = tabs.querySelectorAll("button[data-source]");
      for (var i = 0; i < all.length; i++) {
        var on = all[i] === btn;
        all[i].classList.toggle("is-on", on);
        all[i].setAttribute("aria-selected", on ? "true" : "false");
      }
      renderConvenzioni();
    });
    q.addEventListener("input", function () {
      convState.q = q.value.trim().toLowerCase();
      convState.visible = CONV_PAGE;
      renderConvenzioni();
    });
    section.querySelector("#conv-more").addEventListener("click", function () {
      convState.visible += CONV_PAGE;
      renderConvenzioni();
    });
  }

  function convNorm(value) {
    var text = String(value == null ? "" : value).toLowerCase();
    if (text.normalize) text = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return text;
  }

  function convFiltered() {
    var list = DATA.corporate_convenzioni || [];
    var src = convState.source;
    var tokens = convNorm(convState.q).split(/\s+/).filter(Boolean);
    return list.filter(function (c) {
      if (src !== "all" && c.source !== src) return false;
      if (!tokens.length) return true;
      var hay = convNorm([c.name, c.description, c.category, c.vendor, c.discount, c.source_name].join(" "));
      var words = hay.split(/[^a-z0-9]+/);
      return tokens.every(function (t) {
        return words.some(function (w) { return w.indexOf(t) === 0; });
      });
    });
  }

  function fmtPrice(value) {
    return Number(value).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  }

  function renderConvenzioni() {
    var grid = document.getElementById("conv-grid");
    if (!grid) return;
    var rows = convFiltered();
    var slice = rows.slice(0, convState.visible);
    grid.innerHTML = slice.map(function (c) {
      var desc = c.description || "";
      if (desc.length > 190) desc = desc.slice(0, 188).trim() + "…";
      var badge = c.discount ? '<span class="conv-badge">' + esc(c.discount) + '</span>' : '';
      var meta = [];
      if (c.category) meta.push(esc(c.category));
      if (c.vendor && String(c.vendor).toLowerCase() !== String(c.name || "").toLowerCase()) meta.push(esc(c.vendor));
      if (c.source === "ennevolte" && c.price > 0) {
        var price = '';
        if (c.compare_at_price > c.price) price += '<s>' + esc(fmtPrice(c.compare_at_price)) + '</s> ';
        price += '<strong>' + esc(fmtPrice(c.price)) + '</strong>';
        meta.push(price);
      }
      var link = c.url ? '<a class="conv-link" href="' + esc(c.url) + '" target="_blank" rel="noopener">Apri sul portale →</a>' : '';
      return '<article class="conv-card">' +
        '<div class="conv-top">' + badge + '<span class="conv-source">' + esc(c.source_name || "") + '</span></div>' +
        '<h3 class="conv-name">' + esc(c.name || "") + '</h3>' +
        (desc ? '<p class="conv-desc">' + esc(desc) + '</p>' : '') +
        (meta.length ? '<p class="conv-meta">' + meta.join(" · ") + '</p>' : '') +
        link + '</article>';
    }).join("");
    var empty = document.getElementById("conv-empty");
    var moreWrap = document.getElementById("conv-more-wrap");
    var more = document.getElementById("conv-more");
    var count = document.getElementById("conv-count");
    if (empty) empty.hidden = rows.length > 0;
    if (moreWrap) moreWrap.hidden = slice.length >= rows.length;
    if (more && slice.length < rows.length) {
      more.textContent = "Mostra altre " + fmtInt(Math.min(CONV_PAGE, rows.length - slice.length)) + " convenzioni";
    }
    if (count) {
      count.textContent = rows.length
        ? (slice.length < rows.length
          ? "Mostrate " + fmtInt(slice.length) + " di " + fmtInt(rows.length) + " convenzioni"
          : fmtInt(rows.length) + (rows.length === 1 ? " convenzione" : " convenzioni"))
        : "";
    }
  }

  function renderDates() {
    var upd = document.getElementById("updated");
    var gen = document.getElementById("generated");
    var rec = document.getElementById("receipt-date");
    if (!DATA.generated_at) return;
    var d = new Date(DATA.generated_at);
    var short = d.toLocaleDateString("it-IT", { day: "2-digit", month: "short" });
    var long = d.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
    if (upd) upd.textContent = "Dati al " + short;
    if (rec) rec.textContent = short.toUpperCase();
    if (gen) gen.textContent = "Dati aggiornati al " + long + " · " +
      fmtInt(DATA.merchants.length) + " negozi · " +
      fmtInt((DATA.giftcards || []).length) + " gift card · " +
      DATA.platforms.length + " piattaforme";
  }

  boot();
})();
