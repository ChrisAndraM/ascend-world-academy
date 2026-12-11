(function () {
  // ----- Phone menu -----
  var nav = document.querySelector(".nav");
  var btn = document.querySelector(".menu-btn");
  if (nav && btn) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Close" : "Menu";
    });
  }

  // ----- Events -----
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function parseCsv(text) {
    var rows = [], row = [], cell = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  // Accepts 2027-03-14, 3/14/2027 and "March 14, 2027". Returns 2027-03-14 or "".
  function toIso(value) {
    var v = (value || "").trim();
    if (!v) return "";
    var m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return m[1] + "-" + pad(+m[2]) + "-" + pad(+m[3]);
    m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return m[3] + "-" + pad(+m[1]) + "-" + pad(+m[2]);
    var d = new Date(v);
    if (isNaN(d)) return "";
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function todayIso() {
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    } catch (e) {
      var d = new Date();
      return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }
  }

  function parts(iso) { var p = iso.split("-"); return { y: +p[0], m: +p[1], d: +p[2] }; }

  function dateText(ev) {
    if (!ev.start) return "Date to be announced";
    var a = parts(ev.start);
    if (!ev.end || ev.end === ev.start) return MONTHS[a.m - 1] + " " + a.d + ", " + a.y;
    var b = parts(ev.end);
    if (a.y === b.y && a.m === b.m) return MONTHS[a.m - 1] + " " + a.d + " to " + b.d + ", " + a.y;
    if (a.y === b.y) return MONTHS[a.m - 1] + " " + a.d + " to " + MONTHS[b.m - 1] + " " + b.d + ", " + a.y;
    return MONTHS[a.m - 1] + " " + a.d + ", " + a.y + " to " + MONTHS[b.m - 1] + " " + b.d + ", " + b.y;
  }

  function toEvents(text) {
    var rows = parseCsv(text).filter(function (r) { return r.join("").trim() !== ""; });
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    function col(r, name) { var i = head.indexOf(name); return i < 0 ? "" : (r[i] || "").trim(); }
    return rows.slice(1).map(function (r) {
      var link = col(r, "register link");
      return {
        program: col(r, "program"), name: col(r, "event"),
        start: toIso(col(r, "start date")), end: toIso(col(r, "end date")),
        time: col(r, "time"), ages: col(r, "ages"), location: col(r, "location"),
        cost: col(r, "cost"), status: col(r, "status").toLowerCase(),
        link: /^https:\/\//.test(link) ? link : "", notes: col(r, "notes")
      };
    }).filter(function (e) { return e.name; });
  }

  function sortEvents(events) {
    var today = todayIso(), out = { upcoming: [], open: [], announced: [], past: [] };
    events.forEach(function (e) {
      var last = e.end || e.start;
      if (last && last < today) out.past.push(e);
      else if (e.start) out.upcoming.push(e);
      else if (e.status === "open") out.open.push(e);
      else out.announced.push(e);
    });
    out.upcoming.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    out.past.sort(function (a, b) { return a.start < b.start ? 1 : -1; });
    return out;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function card(ev, kind) {
    var li = el("li", "ev" + (kind === "past" ? " past" : ""));
    var when = el("div", "when");
    if (ev.start) {
      var a = parts(ev.start);
      when.appendChild(el("b", "", MONTHS[a.m - 1] + " " + a.d));
      when.appendChild(el("span", "", String(a.y)));
    } else {
      when.appendChild(el("b", "small", ev.status === "open" ? "Open now" : "To be announced"));
    }
    li.appendChild(when);

    var body = el("div", "body");
    if (ev.program) body.appendChild(el("span", "prog", "Ascend " + ev.program));
    body.appendChild(el("h3", "", ev.name));
    var facts = [];
    if (ev.start && ev.end && ev.end !== ev.start) facts.push(dateText(ev));
    [ev.time, ev.ages, ev.location, ev.cost].forEach(function (f) { if (f) facts.push(f); });
    if (facts.length) {
      var ul = el("ul", "facts");
      facts.forEach(function (f) { ul.appendChild(el("li", "", f)); });
      body.appendChild(ul);
    }
    if (ev.notes) {
      var notes = el("p", "notes");
      ev.notes.replace(/\.\s+/g, ".\n").split("\n").forEach(function (line) {
        if (line.trim()) notes.appendChild(el("span", "", line.trim()));
      });
      body.appendChild(notes);
    }
    li.appendChild(body);

    var act = el("div", "act");
    if (kind === "past") act.appendChild(el("span", "state", "Completed"));
    else if (ev.status === "open" && ev.link) {
      var link = el("a", "btn");
      link.href = ev.link; link.rel = "noopener";
      link.appendChild(el("span", "", "Register"));
      act.appendChild(link);
    } else if (ev.status === "open") act.appendChild(el("span", "state", "Registration open"));
    else if (ev.status === "closed") act.appendChild(el("span", "state", "Registration closed"));
    else act.appendChild(el("span", "state", "Registration not yet open"));
    li.appendChild(act);
    return li;
  }

  function fill(id, list, kind, emptyText) {
    var box = document.getElementById(id);
    if (!box) return;
    box.textContent = "";
    if (!list.length) { box.appendChild(el("li", "ev-empty", emptyText)); return; }
    list.forEach(function (e) { box.appendChild(card(e, kind)); });
  }

  function renderSchedule(groups) {
    if (!document.getElementById("ev-upcoming")) return;
    var soon = groups.upcoming.concat(groups.open);
    fill("ev-upcoming", soon, "upcoming", "No upcoming events yet. New dates will be listed here once registration opens.");
    fill("ev-announced", groups.announced, "announced", "");
    var sec = document.getElementById("sec-announced");
    if (sec) sec.hidden = !groups.announced.length;
    fill("ev-past", groups.past, "past", "No past events yet.");
  }

  function renderNext(groups) {
    var bar = document.getElementById("next-up");
    if (!bar) return;
    var ev = groups.upcoming[0];
    bar.textContent = "";
    bar.appendChild(el("b", "", "Next up"));
    if (ev) {
      bar.appendChild(el("span", "", ev.name));
      if (ev.ages) bar.appendChild(el("span", "", ev.ages));
      bar.appendChild(el("span", "", dateText(ev)));
    } else {
      bar.appendChild(el("span", "", "We will announce dates for the next season here."));
    }
    var a = el("a", "", "See the schedule");
    a.href = "schedule.html";
    bar.appendChild(a);
  }

  function load(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    });
  }

  if (document.getElementById("ev-upcoming") || document.getElementById("next-up")) {
    var sheet = window.ASCEND_EVENTS_URL;
    (sheet ? load(sheet).catch(function () { return load("data/events.csv"); }) : load("data/events.csv"))
      .then(function (text) {
        var groups = sortEvents(toEvents(text));
        renderSchedule(groups);
        renderNext(groups);
      })
      .catch(function () {
        var box = document.getElementById("ev-upcoming");
        if (box) { box.textContent = ""; box.appendChild(el("li", "ev-empty", "The schedule could not be loaded. Refresh the page, or call us at (403) 307-7573.")); }
      });
  }
  // ----- Shop -----
  function toProducts(text) {
    var rows = parseCsv(text).filter(function (r) { return r.join("").trim() !== ""; });
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    function col(r, name) { var i = head.indexOf(name); return i < 0 ? "" : (r[i] || "").trim(); }
    return rows.slice(1).map(function (r) {
      var link = col(r, "order link"), photo = col(r, "photo");
      var drive = photo.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
      if (drive) photo = "https://drive.google.com/thumbnail?id=" + drive[1] + "&sz=w1200";
      else if (photo && !/^https:\/\//.test(photo)) photo = /^[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(photo) ? "assets/" + photo : "";
      return { name: col(r, "item"), price: col(r, "price"), text: col(r, "description"), photo: photo,
               status: col(r, "status").toLowerCase(), link: /^https:\/\//.test(link) ? link : "" };
    }).filter(function (p) { return p.name && p.status !== "hidden"; });
  }

  function renderShop(products) {
    var box = document.getElementById("shop-list");
    if (!box || !products.length) return;
    box.textContent = "";
    products.forEach(function (p) {
      var li = el("li", "prod");
      if (p.photo) {
        var img = document.createElement("img");
        img.alt = p.name; img.width = 640; img.height = 640; img.loading = "lazy";
        img.onerror = function () { img.style.display = "none"; }; img.src = p.photo;
        li.appendChild(img);
      }
      var info = el("div", "info");
      info.appendChild(el("h2", "", p.name));
      if (p.price) info.appendChild(el("b", "price", p.price));
      if (p.text) info.appendChild(el("p", "", p.text));
      if (p.status === "sold out") info.appendChild(el("span", "state", "Sold out"));
      else if (p.link) {
        var a = el("a", "btn"); a.href = p.link; a.rel = "noopener";
        a.appendChild(el("span", "", "Order now")); info.appendChild(a);
      }
      li.appendChild(info); box.appendChild(li);
    });
  }

  if (document.getElementById("shop-list")) {
    var shopSheet = window.ASCEND_SHOP_URL;
    (shopSheet ? load(shopSheet).catch(function () { return load("data/shop.csv"); }) : load("data/shop.csv"))
      .then(function (text) { renderShop(toProducts(text)); })
      .catch(function () { /* the page keeps the built-in list */ });
  }
  // ----- Contact details and social links -----
  function applySettings(text) {
    var rows = parseCsv(text), map = {};
    rows.slice(1).forEach(function (r) { if (r[0]) map[r[0].trim().toLowerCase()] = (r[1] || "").trim(); });
    function each(key, fn) { Array.prototype.forEach.call(document.querySelectorAll('[data-set="' + key + '"]'), fn); }
    if (map.address) each("address", function (n) { n.textContent = map.address; });
    if (map.phone) each("phone", function (n) { n.textContent = map.phone; n.href = "tel:+1" + map.phone.replace(/\D/g, "").slice(-10); });
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(map.email || "")) each("email", function (n) { n.textContent = map.email; n.href = "mailto:" + map.email; });
    if (map["scholarship status"]) each("scholarship status", function (n) { n.textContent = map["scholarship status"]; });
    ["instagram", "tiktok", "youtube", "scholarship link"].forEach(function (key) {
      var ok = /^https:\/\//.test(map[key] || "");
      each(key, function (n) { if (ok) { n.href = map[key]; n.hidden = false; } else if (key in map) { n.hidden = true; } });
    });
  }
  (function () {
    var src = window.ASCEND_SETTINGS_URL;
    (src ? load(src).catch(function () { return load("data/settings.csv"); }) : load("data/settings.csv"))
      .then(applySettings).catch(function () {});
  })();
  // ----- Gallery videos -----
  (function () {
    var box = document.getElementById("video-list");
    if (!box) return;
    function parse(link) {
      var v = (link || "").trim(), m;
      if ((m = v.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/)))
        return { thumb: "https://i.ytimg.com/vi/" + m[1] + "/hqdefault.jpg", embed: "https://www.youtube-nocookie.com/embed/" + m[1] + "?autoplay=1&rel=0", open: "https://www.youtube.com/watch?v=" + m[1] };
      if ((m = v.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/)))
        return { thumb: "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w600", embed: "https://drive.google.com/file/d/" + m[1] + "/preview", open: "https://drive.google.com/file/d/" + m[1] + "/view" };
      return null;
    }
    var dlg = document.createElement("dialog");
    dlg.className = "vmodal";
    var bar = el("div", "vbar"), title = el("b", "", ""), close = el("button", "", "Close");
    close.type = "button";
    bar.appendChild(title); bar.appendChild(close);
    var frame = document.createElement("iframe");
    frame.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
    frame.setAttribute("allowfullscreen", "");
    dlg.appendChild(bar); dlg.appendChild(frame);
    document.body.appendChild(dlg);
    function shut() { frame.src = "about:blank"; if (dlg.open) dlg.close(); }
    close.addEventListener("click", shut);
    dlg.addEventListener("close", function () { frame.src = "about:blank"; });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) shut(); });
    function tile(name, info) {
      var fig = document.createElement("figure"), wrap = el("div", "vid"), btn = el("button", "play");
      btn.type = "button"; btn.setAttribute("aria-label", "Play video: " + name);
      var img = document.createElement("img"); img.src = info.thumb; img.alt = ""; img.loading = "lazy";
      var mark = document.createElement("span"); mark.setAttribute("aria-hidden", "true");
      btn.appendChild(img); btn.appendChild(mark);
      btn.addEventListener("click", function () {
        title.textContent = name; frame.title = name + " video"; frame.src = info.embed;
        if (dlg.showModal) dlg.showModal(); else window.open(info.open, "_blank");
      });
      wrap.appendChild(btn); fig.appendChild(wrap); fig.appendChild(el("figcaption", "", name));
      return fig;
    }
    source("videos").then(function (text) {
      var list = records(text).map(function (r) { return { name: r.title || "Video", info: parse(r.link) }; }).filter(function (v) { return v.info; });
      if (!list.length) return;
      box.textContent = "";
      list.forEach(function (v) { box.appendChild(tile(v.name, v.info)); });
    }).catch(function () {});
  })();

  // ----- Home slideshow -----
  (function () {
    var strip = document.querySelector(".slides");
    if (!strip) return;
    function step() { var li = strip.querySelector("li"); return li ? li.getBoundingClientRect().width + 10 : 300; }
    function go(dir) {
      var max = strip.scrollWidth - strip.clientWidth;
      if (dir > 0 && strip.scrollLeft >= max - 4) strip.scrollTo({ left: 0, behavior: "smooth" });
      else if (dir < 0 && strip.scrollLeft <= 4) strip.scrollTo({ left: max, behavior: "smooth" });
      else strip.scrollBy({ left: dir * step(), behavior: "smooth" });
    }
    var paused = false, stopped = false;
    function stop() { stopped = true; }
    var prev = document.querySelector(".s-prev"), next = document.querySelector(".s-next");
    if (prev) prev.addEventListener("click", function () { stop(); go(-1); });
    if (next) next.addEventListener("click", function () { stop(); go(1); });
    strip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { stop(); go(1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { stop(); go(-1); e.preventDefault(); }
    });
    ["pointerdown", "touchstart", "wheel"].forEach(function (ev) { strip.addEventListener(ev, stop, { passive: true }); });
    strip.addEventListener("mouseenter", function () { paused = true; });
    strip.addEventListener("mouseleave", function () { paused = false; });
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) setInterval(function () { if (!paused && !stopped && !document.hidden) go(1); }, 3500);
  })();
  // ----- Gallery photos -----
  function photoUrl(value, folder) {
    var v = (value || "").trim();
    var drive = v.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/);
    if (drive) return "https://drive.google.com/thumbnail?id=" + drive[1] + "&sz=w1200";
    if (/^https:\/\//.test(v)) return v;
    return /^[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(v) ? folder + v : "";
  }
  function renderGallery(text) {
    var box = document.getElementById("gallery-photos");
    var rows = parseCsv(text).filter(function (r) { return r.join("").trim() !== ""; });
    if (!box || rows.length < 2) return;
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    function col(r, name) { var i = head.indexOf(name); return i < 0 ? "" : (r[i] || "").trim(); }
    var order = [], groups = {};
    rows.slice(1).forEach(function (r) {
      var src = photoUrl(col(r, "photo"), "assets/gallery/"); if (!src) return;
      var sec = col(r, "section") || "Photos";
      if (!groups[sec]) { groups[sec] = []; order.push(sec); }
      groups[sec].push({ src: src, caption: col(r, "caption") });
    });
    if (!order.length) return;
    box.textContent = "";
    order.forEach(function (sec) {
      var section = el("section", "pad"); section.style.paddingTop = "0";
      section.appendChild(el("h2", "disp sm", sec));
      var ul = el("ul", "photos");
      groups[sec].forEach(function (p) {
        var li = document.createElement("li"), fig = document.createElement("figure"), img = document.createElement("img");
        img.alt = p.caption || sec; img.loading = "lazy";
        img.onerror = function () { if (li.parentNode) li.parentNode.removeChild(li); }; img.src = p.src;
        fig.appendChild(img);
        if (p.caption) fig.appendChild(el("figcaption", "", p.caption));
        li.appendChild(fig); ul.appendChild(li);
      });
      section.appendChild(ul); box.appendChild(section);
    });
  }
  if (document.getElementById("gallery-photos")) {
    var gal = window.ASCEND_GALLERY_URL;
    (gal ? load(gal).catch(function () { return load("data/gallery.csv"); }) : load("data/gallery.csv"))
      .then(renderGallery).catch(function () {});
  }
  // ----- Shared helpers for sheet-driven content -----
  function source(name) {
    var url = window["ASCEND_" + name.toUpperCase() + "_URL"], local = "data/" + name + ".csv";
    return url ? load(url).catch(function () { return load(local); }) : load(local);
  }
  function records(text) {
    var rows = parseCsv(text).filter(function (r) { return r.join("").trim() !== ""; });
    if (rows.length < 2) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    return rows.slice(1).map(function (r) {
      var o = {}; head.forEach(function (h, i) { o[h] = (r[i] || "").trim(); }); return o;
    });
  }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function isYes(v) { return !/^(no|hide|hidden)$/i.test(v || ""); }
  function pageLink(v) { return /^https:\/\//.test(v) || /^[\w-]+\.html(#[\w-]+)?$/.test(v) ? v : ""; }

  // ----- Page text -----
  if (document.querySelector("[data-text], [data-fill]")) {
    source("text").then(function (text) {
      var map = {};
      records(text).forEach(function (r) { if (r.page && r.item) map[(r.page + "|" + r.item).toLowerCase()] = r.text; });
      all("[data-text]").forEach(function (n) {
        var v = map[n.getAttribute("data-text").toLowerCase()];
        if (v && v !== n.textContent) n.textContent = v;
      });
      all("[data-fill]").forEach(function (n) {
        var v = map[n.getAttribute("data-fill").toLowerCase()];
        if (!v) return;
        if (/^hide$/i.test(v)) { n.parentNode.removeChild(n); return; }
        n.className = "filled"; n.textContent = v;
      });
    }).catch(function () {});
  }

  // ----- Programs -----
  if (document.querySelector("[data-programs]")) {
    source("programs").then(function (text) {
      var list = records(text).filter(function (r) { return r.program && isYes(r.show); });
      if (!list.length) return;
      all("[data-programs]").forEach(function (box) {
        var full = box.getAttribute("data-programs") === "full";
        box.textContent = "";
        list.forEach(function (r) {
          var li = el("li", "p");
          if (r.ages) li.appendChild(el("span", "age", r.ages));
          li.appendChild(el("b", "", r.program));
          if (full && r.description) li.appendChild(el("span", "", r.description));
          if (r.fee) li.appendChild(el("span", "cost", r.fee));
          var href = pageLink(r.page);
          if (href) { var a = el("a", "", r.button || "See program details"); a.href = href; li.appendChild(a); }
          box.appendChild(li);
        });
      });
    }).catch(function () {});
  }

  // ----- Team -----
  var FIG_W = '<path d="M31 62C22 32 33 13 50 13s28 19 19 49"/><circle cx="50" cy="37" r="13.5"/><path d="M17 96c0-21 14-31 33-31s33 10 33 31"/>';
  var FIG_M = '<path d="M36.5 30C39 19 61 19 63.5 30"/><circle cx="50" cy="35" r="14.5"/><path d="M15 96c0-22 15-33 35-33s35 11 35 33"/>';
  function figure(kind) {
    var k = (kind || "").toLowerCase(), two = /two|couple|pair/.test(k);
    var inner = two ? '<g transform="translate(-2 0)">' + FIG_W + '</g><g transform="translate(92 0)">' + FIG_M + "</g>" : (/^man|male/.test(k) ? FIG_M : FIG_W);
    return '<svg viewBox="0 0 ' + (two ? 190 : 100) + ' 100" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  }
  if (document.getElementById("team-list")) {
    source("team").then(function (text) {
      var list = records(text).filter(function (r) { return r.name; }), box = document.getElementById("team-list");
      if (!list.length) return;
      box.textContent = "";
      list.forEach(function (r) {
        var li = document.createElement("li"), av = el("div", "av"), src = photoUrl(r.photo, "assets/team/");
        if (src) { var img = document.createElement("img"); img.alt = r.name; img.loading = "lazy"; av.className = "av photo"; av.appendChild(img);
          img.onerror = function () { av.className = "av"; av.setAttribute("aria-hidden", "true"); av.innerHTML = figure(r.placeholder); }; img.src = src; }
        else { av.setAttribute("aria-hidden", "true"); av.innerHTML = figure(r.placeholder); }
        var who = el("div", "who"); who.appendChild(el("b", "", r.name)); if (r.role) who.appendChild(el("span", "", r.role));
        li.appendChild(av); li.appendChild(who); box.appendChild(li);
      });
    }).catch(function () {});
  }

  // ----- Sponsors -----
  if (document.querySelector("[data-sponsors]")) {
    source("sponsors").then(function (text) {
      var list = records(text).filter(function (r) { return r.name; });
      if (!list.length) return;
      all("[data-sponsors]").forEach(function (box) {
        var strip = box.getAttribute("data-sponsors") === "strip";
        if (strip) all(".spon-strip img, .spon-strip .s-link").forEach(function (n) { n.parentNode.removeChild(n); });
        else box.textContent = "";
        var anchor = strip ? box.querySelector("a") : null;
        list.forEach(function (r) {
          var src = photoUrl(r.logo, "assets/"), site = /^https:\/\//.test(r.website) ? r.website : "";
          var img = null;
          if (src) { img = document.createElement("img"); img.alt = r.name + " logo"; img.loading = "lazy"; img.onerror = function () { this.style.display = "none"; }; img.src = src; }
          if (strip) {
            if (!img) return;
            var node = img;
            if (site) { node = el("a", "s-link"); node.href = site; node.rel = "noopener"; node.appendChild(img); }
            box.insertBefore(node, anchor);
          } else {
            var li = document.createElement("li");
            if (img) li.appendChild(img);
            if (site) { var a = el("a", "", r.name); a.href = site; a.rel = "noopener"; var b = document.createElement("b"); b.appendChild(a); li.appendChild(b); }
            else li.appendChild(el("b", "", r.name));
            box.appendChild(li);
          }
        });
      });
    }).catch(function () {});
  }
})();
