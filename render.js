// Builds the page from window.SITE_CONTENT (content.js).
// The admin page also calls this to show a live preview.
(function () {
  var ICONS = {
    hydro: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    government: '<path d="M3 21h18M5 21V10M19 21V10M9 21v-6M15 21v-6M2 10l10-7 10 7z"/>',
    business: '<path d="M3 21V8l9-5 9 5v13M9 21v-6h6v6"/>',
    school: '<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"/>',
    hosting: '<path d="M3 5h18v6H3zM3 13h18v6H3zM7 8h.01M7 16h.01"/>',
    support: '<path d="M14 7l3-3 3 3-3 3M17 4v7M4 20l7-7M9 13l2 2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    phone: '<path d="M7 2h10v20H7zM11 18h2"/>'
  };
  window.GADUR_ICONS = Object.keys(ICONS);

  function get(obj, path) {
    return path.split(".").reduce(function (o, k) { return o == null ? "" : o[k]; }, obj);
  }

  // Small helper to create elements safely (text is never treated as HTML).
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function fill(id, items, make) {
    var box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = "";
    (items || []).forEach(function (item, i) { box.appendChild(make(item, i)); });
  }

  function openLightbox(src, caption) {
    var box = document.getElementById("lightbox");
    if (!box) return;
    box.querySelector("img").src = src;
    box.querySelector("p").textContent = caption || "";
    box.hidden = false;
  }
  document.addEventListener("click", function (e) {
    var box = document.getElementById("lightbox");
    if (box && !box.hidden && (e.target === box || e.target.classList.contains("lightbox-close"))) box.hidden = true;
  });
  document.addEventListener("keydown", function (e) {
    var box = document.getElementById("lightbox");
    if (box && e.key === "Escape") box.hidden = true;
  });

  window.renderSite = function (c) {
    if (!c) return;

    document.title = c.site.pageTitle || c.site.name;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", c.site.metaDescription || "");

    document.querySelectorAll("[data-k]").forEach(function (n) {
      n.textContent = get(c, n.getAttribute("data-k"));
    });
    document.querySelectorAll("[data-tel]").forEach(function (n) {
      n.href = "tel:" + String(get(c, n.getAttribute("data-tel"))).replace(/[^\d+]/g, "");
    });
    document.querySelectorAll("[data-mail]").forEach(function (n) {
      n.href = "mailto:" + get(c, n.getAttribute("data-mail"));
    });

    fill("heroList", c.hero.list, function (t) { return el("li", null, t); });

    fill("aboutText", c.about.paragraphs, function (t) { return el("p", null, t); });

    fill("aboutPoints", c.about.points, function (p) {
      var d = el("div", "point");
      d.appendChild(el("h4", null, p.title));
      d.appendChild(el("p", null, p.text));
      return d;
    });

    fill("servicesList", c.services.items, function (s) {
      var d = el("div", "card");
      var icon = el("div", "icon");
      icon.innerHTML = '<svg viewBox="0 0 24 24">' + (ICONS[s.icon] || ICONS.globe) + "</svg>";
      d.appendChild(icon);
      d.appendChild(el("h3", null, s.title));
      d.appendChild(el("p", null, s.text));
      return d;
    });

    fill("footerServices", c.services.items.slice(0, 4), function (s) {
      var a = el("a", null, s.title);
      a.href = "#services";
      return a;
    });

    var styles = ["hydro", "gov", "biz"];
    fill("workList", c.work.items, function (w, i) {
      var d = el(w.link ? "a" : "div", "work-item" + (w.link ? "" : " soon"));
      if (w.link) d.href = w.link;
      var prev = el("div", "work-preview " + styles[i % 3]);
      if (w.image) {
        var img = el("img"); img.src = w.image; img.alt = w.title;
        prev.appendChild(img);
      } else {
        prev.appendChild(el("span", null, w.previewText));
      }
      d.appendChild(prev);
      var t = el("div", "work-text");
      t.appendChild(el("h3", null, w.title));
      t.appendChild(el("p", null, w.text));
      t.appendChild(el("span", "work-link" + (w.link ? "" : " muted"), w.linkText + (w.link ? " →" : "")));
      d.appendChild(t);
      return d;
    });

    var photos = (c.gallery && c.gallery.photos || []).filter(function (p) { return p.image; });
    var gallerySection = document.getElementById("gallery");
    if (gallerySection) gallerySection.hidden = photos.length === 0;
    fill("galleryList", photos, function (p) {
      var fig = el("figure", "gallery-item");
      var img = el("img");
      img.src = p.image;
      img.alt = p.caption || "";
      img.loading = "lazy";
      fig.appendChild(img);
      if (p.caption) fig.appendChild(el("figcaption", null, p.caption));
      fig.addEventListener("click", function () { openLightbox(p.image, p.caption); });
      return fig;
    });

    fill("whyList", c.why.items, function (w, i) {
      var d = el("div");
      d.appendChild(el("span", null, (i < 9 ? "0" : "") + (i + 1)));
      d.appendChild(el("h4", null, w.title));
      d.appendChild(el("p", null, w.text));
      return d;
    });

    fill("teamList", c.team.members, function (m) {
      var d = el("div", "member");
      var ph = el("div", "photo");
      if (m.photo) {
        var img = el("img"); img.src = m.photo; img.alt = m.name;
        ph.appendChild(img);
      } else {
        ph.textContent = (m.name || "?").trim().charAt(0).toUpperCase();
      }
      d.appendChild(ph);
      d.appendChild(el("h3", null, m.name));
      d.appendChild(el("p", null, m.role));
      return d;
    });

    fill("siteTypes", c.contactSection.websiteTypes, function (t) { return el("option", null, t); });
  };

  window.renderSite(window.SITE_CONTENT);

  // Live preview from the admin page (only when opened with ?preview).
  if (location.search.indexOf("preview") !== -1) {
    window.addEventListener("message", function (e) {
      if (!e.data || e.data.type !== "gadur-preview") return;
      if (e.data.content) window.renderSite(e.data.content);
      if (e.data.scrollTo) {
        var target = document.querySelector(e.data.scrollTo);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }
})();
