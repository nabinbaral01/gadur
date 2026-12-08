/* Gadur Admin - content manager for content.js
   - Sign in with a GitHub token to load and publish the live content.
   - Or use local mode: edit and download content.js.            */
(function () {
  "use strict";

  /* ================= Helpers ================= */
  var STORE = {
    draft: "gadur_admin_draft",
        mode: "gadur_admin_mode",
    published: "gadur_admin_last_published"
  };

  function lsGet(k, fallback) {
    try { var v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  function h(tag, props) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k === "html") e.innerHTML = v;
      else if (k === "value") e.value = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2).toLowerCase(), v);
      else if (typeof v === "boolean") e[k] = v;
      else e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) append(e, arguments[i]);
    return e;
  }
  function append(e, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) return c.forEach(function (x) { append(e, x); });
    e.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }

  function getPath(o, p) { return p.split(".").reduce(function (a, k) { return a == null ? undefined : a[k]; }, o); }
  function setPath(o, p, v) {
    var ks = p.split("."), last = ks.pop();
    ks.reduce(function (a, k) { return a[k]; }, o)[last] = v;
  }

  /* ================= Icons ================= */
  var P = {
    dashboard: '<path d="M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 13h18"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-9 9"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    megaphone: '<path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1zM17 9a4 4 0 0 1 0 6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    folder: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    logout: '<path d="M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4M16 17l5-5-5-5M21 12H9"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    down: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    left: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    right: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    alert: '<path d="M12 9v4M12 17h.01M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
    github: '<path d="M9 19c-4 1.5-4-2-6-2.5m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
    save: '<path d="M5 3h11l3 3v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM8 3v5h7V3M8 21v-7h8v7"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
  };
  // Same icons the website uses for services (render.js).
  var SITE_ICONS = {
    hydro: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    government: '<path d="M3 21h18M5 21V10M19 21V10M9 21v-6M15 21v-6M2 10l10-7 10 7z"/>',
    business: '<path d="M3 21V8l9-5 9 5v13M9 21v-6h6v6"/>',
    school: '<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"/>',
    hosting: '<path d="M3 5h18v6H3zM3 13h18v6H3zM7 8h.01M7 16h.01"/>',
    support: '<path d="M14 7l3-3 3 3-3 3M17 4v7M4 20l7-7M9 13l2 2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    phone: '<path d="M7 2h10v20H7zM11 18h2"/>'
  };

  function icon(name, set) {
    return h("span", { class: "ic", html: '<svg viewBox="0 0 24 24">' + ((set || P)[name] || "") + "</svg>" });
  }
  function iconBtn(name, title, onClick, extra) {
    return h("button", { type: "button", class: "icon-btn " + (extra || ""), title: title, "aria-label": title,
      onClick: function (e) { e.stopPropagation(); onClick(e); } }, icon(name));
  }

  /* ================= Toast & modal ================= */
  function toast(msg, type) {
    var t = h("div", { class: "toast " + (type || "") },
      icon(type === "err" ? "alert" : type === "warn" ? "alert" : "check"), h("span", { text: msg }));
    document.getElementById("toasts").appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; t.style.transition = "opacity .3s"; }, 3800);
    setTimeout(function () { t.remove(); }, 4200);
  }

  function modal(opts) {
    return new Promise(function (resolve) {
      var input = opts.input ? h("input", { class: "input", value: opts.input, placeholder: opts.placeholder || "" }) : null;
      var d = h("dialog", { class: "modal" },
        h("div", { class: "modal-body" }, h("h3", { text: opts.title }), opts.text ? h("p", { text: opts.text }) : null, input),
        h("div", { class: "modal-foot" },
          h("button", { class: "btn", type: "button", text: opts.cancel || "Cancel", onClick: function () { close(false); } }),
          h("button", { class: "btn " + (opts.danger ? "btn-primary" : "btn-dark"), type: "button", text: opts.ok || "OK",
            onClick: function () { close(input ? input.value : true); } })
        ));
      function close(v) { d.close(); d.remove(); resolve(v); }
      d.addEventListener("cancel", function (e) { e.preventDefault(); close(false); });
      document.body.appendChild(d);
      d.showModal();
      if (input) { input.focus(); input.select(); }
    });
  }

  /* ================= Images ================= */
  function resizeImage(file, maxW) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//.test(file.type)) return reject(new Error(file.name + " is not an image"));
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, maxW / img.width);
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          var ctx = c.getContext("2d");
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = function () { reject(new Error("Could not read " + file.name)); };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  // Paths in content.js are relative to the site root; the admin lives in /admin.
  function src(v) {
    if (!v) return "";
    if (pathToData[v]) return pathToData[v];
    return /^(data:|https?:|\/)/.test(v) ? v : "../" + v;
  }

  /* ================= Page definitions ================= */
  function F(k, label, extra) { var f = { k: k, label: label, type: "text" }; for (var x in extra) f[x] = extra[x]; return f; }
  function heading(p) {
    return { title: "Section heading", fields: [F(p + ".smallTitle", "Small title", { half: 1 }), F(p + ".title", "Heading", { half: 1 })] };
  }

  var PAGES = [
    { id: "dashboard", title: "Dashboard", icon: "dashboard" },
    { group: "Website content" },
    { id: "site", title: "General", icon: "globe", anchor: "#home", desc: "Company name, header button, Google listing and footer.",
      cards: [
        { title: "Brand", fields: [F("site.name", "Company name", { half: 1 }), F("site.quoteButton", "Header button text", { half: 1 })] },
        { title: "Google search listing", desc: "How your website appears in Google results.", seo: true,
          fields: [F("site.pageTitle", "Page title", { max: 60 }), F("site.metaDescription", "Description", { type: "textarea", max: 160 })] },
        { title: "Footer", fields: [F("site.footerText", "Footer description", { type: "textarea" })] }
      ] },
    { id: "hero", title: "Hero section", icon: "layout", anchor: "#home", desc: "The first section visitors see at the top of the page.",
      cards: [
        { title: "Heading & text", fields: [
          F("hero.smallTitle", "Small title"), F("hero.title", "Main heading", { type: "textarea", rows: 2 }),
          F("hero.text", "Description", { type: "textarea" }),
          F("hero.button1", "Primary button", { half: 1 }), F("hero.button2", "Secondary button", { half: 1 })] },
        { title: "Side box", desc: "The box on the right with a checklist.", fields: [
          F("hero.listTitle", "Box title"), F("hero.list", "List items", { type: "strings", addLabel: "Add list item" })] }
      ] },
    { id: "about", title: "About us", icon: "info", anchor: "#about", desc: "Who you are and what makes you different.",
      cards: [
        { title: "Text", fields: [F("about.smallTitle", "Small title", { half: 1 }), F("about.title", "Heading", { half: 1 }),
          F("about.paragraphs", "Paragraphs", { type: "strings", textarea: true, addLabel: "Add paragraph" }),
          F("about.button", "Button text")] },
        { title: "Feature boxes", fields: [F("about.points", "", { type: "repeater", itemName: "feature box", itemTitle: "title",
          template: { title: "", text: "" }, fields: [F("title", "Title"), F("text", "Text", { type: "textarea", rows: 2 })] })] }
      ] },
    { id: "services", title: "Services", icon: "briefcase", anchor: "#services", desc: "The services you offer, shown as cards.",
      cards: [heading("services"),
        { title: "Services", fields: [F("services.items", "", { type: "repeater", itemName: "service", itemTitle: "title", itemIcon: "icon",
          template: { icon: "globe", title: "", text: "" },
          fields: [F("icon", "Icon", { type: "icon" }), F("title", "Title"), F("text", "Description", { type: "textarea" })] })] }
      ] },
    { id: "work", title: "Our work", icon: "monitor", anchor: "#work", desc: "Websites you have made, with screenshots and links.",
      cards: [heading("work"),
        { title: "Projects", fields: [F("work.items", "", { type: "repeater", itemName: "project", itemTitle: "title", thumb: "image",
          template: { previewText: "", title: "", text: "", link: "", linkText: "View website", image: "" },
          fields: [F("image", "Screenshot", { type: "image", maxW: 1400 }), F("title", "Title"),
            F("text", "Description", { type: "textarea", rows: 2 }),
            F("previewText", "Preview text", { help: "Shown on the card when there is no screenshot." }),
            F("link", "Link", { half: 1, help: "Leave empty to show \"Coming soon\"." }), F("linkText", "Link text", { half: 1 })] })] }
      ] },
    { id: "gallery", title: "Gallery", icon: "image", anchor: "#gallery", desc: "Photos of your office, team and events. The section is hidden when empty.",
      cards: [heading("gallery"), { title: "Photos", fields: [F("gallery.photos", "", { type: "gallery" })] }] },
    { id: "why", title: "Why choose us", icon: "star", anchor: "#why", desc: "Reasons clients should work with you.",
      cards: [heading("why"),
        { title: "Reasons", fields: [F("why.items", "", { type: "repeater", itemName: "reason", itemTitle: "title",
          template: { title: "", text: "" }, fields: [F("title", "Title"), F("text", "Text", { type: "textarea", rows: 2 })] })] }
      ] },
    { id: "team", title: "Team", icon: "users", anchor: "#team", desc: "The people behind your company.",
      cards: [heading("team"),
        { title: "Team members", fields: [F("team.members", "", { type: "repeater", itemName: "team member", itemTitle: "name", thumb: "photo",
          template: { name: "", role: "", photo: "" },
          fields: [F("photo", "Photo", { type: "image", maxW: 600, square: true }),
            F("name", "Full name", { half: 1 }), F("role", "Role / position", { half: 1 })] })] }
      ] },
    { id: "cta", title: "Call to action", icon: "megaphone", anchor: "#cta", desc: "The banner that asks visitors to contact you.",
      cards: [{ title: "Banner", fields: [F("cta.title", "Heading"), F("cta.button", "Button text")] }] },
    { id: "contact", title: "Contact", icon: "phone", anchor: "#contact", desc: "Your contact details and the contact form.",
      cards: [
        { title: "Contact details", desc: "Shown in the top bar, contact section and footer.", fields: [
          F("contact.address", "Address"), F("contact.phone", "Phone", { half: 1 }), F("contact.whatsapp", "WhatsApp", { half: 1 }),
          F("contact.email", "Email", { half: 1, help: "Contact form messages go to this address." }),
          F("contact.officeHours", "Office hours", { half: 1 })] },
        { title: "Contact section", fields: [F("contactSection.smallTitle", "Small title", { half: 1 }),
          F("contactSection.title", "Heading", { half: 1 }), F("contactSection.text", "Text", { type: "textarea", rows: 2 }),
          F("contactSection.formButton", "Form button text")] },
        { title: "Contact form", desc: "Options in the \"Type of website\" dropdown.", fields: [
          F("contactSection.websiteTypes", "", { type: "strings", addLabel: "Add option" })] }
      ] },
    { group: "Manage" },
    { id: "media", title: "Media library", icon: "folder", desc: "Every image used on your website." },
    { id: "settings", title: "Settings", icon: "settings", desc: "Publishing connection and admin options." }
  ];
  var PAGE = {};
  PAGES.forEach(function (p) { if (p.id) PAGE[p.id] = p; });

  function pageKeys(p) {
    var keys = {};
    (p.cards || []).forEach(function (c) { c.fields.forEach(function (f) { keys[f.k.split(".")[0]] = 1; }); });
    return Object.keys(keys);
  }
  function pageDirty(p) {
    return pageKeys(p).some(function (k) { return !same(state.content[k], state.live[k]); });
  }

  /* ================= State ================= */
  var state = {
    live: null, content: null, page: "dashboard", mode: null, user: null,
    previewOpen: false, mobile: false, open: {}
  };
  var pathToData = {};   // images/uploads/x.jpg -> data URL (for preview until the site redeploys)
  var dataToPath = {};
  var changeHooks = [];

  function isDirty() { return !same(state.content, state.live); }

  function changed() {
    if (!lsSet(STORE.draft, { content: state.content, savedAt: Date.now() })) {
      toast("Browser storage is full. Publish soon so you don't lose changes.", "warn");
    }
    updateChrome();
    changeHooks.forEach(function (fn) { fn(); });
    schedulePreview();
  }

  /* ================= Server API (/api on Vercel) ================= */
  function api(path, body) {
    return fetch("/api/" + path, {
      method: body ? "POST" : "GET",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-Requested-With": "gadur-admin" },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var e = new Error(j.error || (r.status === 404 ? "Admin server not found." : "Server error " + r.status));
          e.status = r.status;
          if (r.status === 401 && state.user && path !== "auth") setTimeout(sessionEnded, 0);
          throw e;
        }
        return j;
      });
    });
  }
  function loadContent() { return api("content").then(function (j) { return j.content; }); }

  function sessionEnded() {
    state.user = null;
    toast("Your session has ended. Please sign in again.", "warn");
    showLogin();
  }

  // Uploads new photos one by one, then publishes content.js and the photos in one commit.
  var uploaded = {}; // data URL -> { path, sha }
  function publish(progress) {
    var out = clone(state.content);
    var jobs = [];
    (function walk(o) {
      Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (typeof v === "string" && /^data:image\/(jpeg|png|webp|gif);base64,/.test(v)) jobs.push({ o: o, k: k, data: v });
        else if (v && typeof v === "object") walk(v);
      });
    })(out);

    var images = [], n = 0;
    return jobs.reduce(function (chain, job) {
      return chain.then(function () {
        progress("Uploading images " + (++n) + "/" + jobs.length);
        var done = uploaded[job.data] ? Promise.resolve(uploaded[job.data]) : api("upload", { data: job.data });
        return done.then(function (img) {
          uploaded[job.data] = img;
          pathToData[img.path] = job.data;
          job.o[job.k] = img.path;
          if (!images.some(function (x) { return x.path === img.path; })) images.push(img);
        });
      });
    }, Promise.resolve()).then(function () {
      progress("Publishing");
      return api("content", { content: out, images: images });
    }).then(function () { return out; });
  }

  function download() {
    var blob = new Blob(["window.SITE_CONTENT = " + JSON.stringify(state.content, null, 2) + ";\n"], { type: "text/javascript" });
    var a = h("a", { href: URL.createObjectURL(blob), download: "content.js" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }

  function doPublish() {
    if (state.mode !== "server") {
      lsSet(STORE.draft, { content: state.content, savedAt: Date.now() });
      modal({
        title: "Saved in this browser",
        text: "Your changes are saved on this computer, but they are not on the live website yet because you are not signed in. " +
          "Sign in and click \"Save & publish\" to put them live. Your changes will still be here after you sign in.",
        ok: "Sign in now", cancel: "Keep editing"
      }).then(function (yes) { if (yes) { lsDel(STORE.mode); showLogin(); } });
      return;
    }
    if (!isDirty()) { toast("Nothing to save. Everything is already live.", ""); return; }
    modal({ title: "Save and publish?", text: "Your changes will be saved and go live on the website in about a minute.", ok: "Save & publish" })
      .then(function (yes) {
        if (!yes) return;
        var btn = document.getElementById("publishBtn");
        var label = btn.querySelector("span:last-child");
        btn.disabled = true;
        publish(function (msg) { label.textContent = msg + "..."; })
          .then(function (out) {
            state.content = out;
            state.live = clone(out);
            lsDel(STORE.draft);
            lsSet(STORE.published, Date.now());
            toast("Published! The live site updates in about 1 minute.", "ok");
          })
          .catch(function (e) { toast("Publish failed: " + e.message, "err"); })
          .then(function () { btn.disabled = false; render(); });
      });
  }

  function discard() {
    modal({ title: "Discard all changes?", text: "All unpublished changes will be lost. This cannot be undone.", ok: "Discard", danger: true })
      .then(function (yes) {
        if (!yes) return;
        state.content = clone(state.live);
        lsDel(STORE.draft);
        render();
        sendPreview();
        toast("Changes discarded.", "");
      });
  }

  /* ================= Preview ================= */
  var previewTimer;
  function sendPreview(scroll) {
    var f = document.getElementById("previewFrame");
    if (!f || !f.contentWindow) return;
    var content = JSON.parse(JSON.stringify(state.content), function (k, v) {
      return typeof v === "string" && pathToData[v] ? pathToData[v] : v;
    });
    var msg = { type: "gadur-preview", content: content };
    if (scroll && PAGE[state.page] && PAGE[state.page].anchor) msg.scrollTo = PAGE[state.page].anchor;
    f.contentWindow.postMessage(msg, "*");
  }
  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(function () { sendPreview(false); }, 200);
  }

  /* ================= Field renderers ================= */
  function fieldWrap(def, control, extra) {
    var counter = null;
    if (def.max) counter = h("span", { class: "counter" });
    var w = h("div", { class: "field" + (def.half ? " half" : "") },
      def.label ? h("div", { class: "field-label" }, h("span", { text: def.label }), counter) : null,
      control, def.help ? h("div", { class: "help", text: def.help }) : null, extra);
    return { el: w, counter: counter };
  }

  function textField(def, base, onInput) {
    var isArea = def.type === "textarea";
    var c = h(isArea ? "textarea" : "input", { class: isArea ? "textarea" : "input", rows: def.rows || null });
    if (!isArea) c.type = "text";
    c.value = getPath(base, def.k) || "";
    var w = fieldWrap(def, c);
    function count() {
      if (!w.counter) return;
      w.counter.textContent = c.value.length + " / " + def.max;
      w.counter.className = "counter" + (c.value.length > def.max ? " over" : "");
    }
    count();
    c.addEventListener("input", function () { setPath(base, def.k, c.value); count(); if (onInput) onInput(); changed(); });
    return w.el;
  }

  function dropHandlers(zone, onFiles) {
    zone.addEventListener("dragover", function (e) { e.preventDefault(); zone.classList.add("drag"); });
    zone.addEventListener("dragleave", function () { zone.classList.remove("drag"); });
    zone.addEventListener("drop", function (e) {
      e.preventDefault(); zone.classList.remove("drag");
      onFiles(Array.prototype.slice.call(e.dataTransfer.files));
    });
  }

  function imageField(def, base, onInput) {
    var holder = h("div");
    var file = h("input", { type: "file", accept: "image/*", hidden: true });
    function setImage(v) { setPath(base, def.k, v); draw(); if (onInput) onInput(); changed(); }
    function pick(files) {
      if (!files[0]) return;
      resizeImage(files[0], def.maxW || 1400).then(setImage).catch(function (e) { toast(e.message, "err"); });
    }
    function askUrl() {
      modal({ title: "Use image from a link", text: "Paste an image URL, or a path like images/photo.jpg.", input: getPath(base, def.k) && getPath(base, def.k).indexOf("data:") ? getPath(base, def.k) : "", ok: "Use image" })
        .then(function (v) { if (v !== false) setImage(String(v).trim()); });
    }
    file.addEventListener("change", function () { pick(Array.prototype.slice.call(file.files)); file.value = ""; });

    function draw() {
      holder.innerHTML = "";
      var v = getPath(base, def.k);
      if (v) {
        holder.appendChild(h("div", { class: "img-field" },
          h("div", { class: "img-box" + (def.square ? " square" : "") }, h("img", { src: src(v), alt: "" })),
          h("div", { class: "img-actions" },
            h("button", { type: "button", class: "btn btn-sm", onClick: function () { file.click(); } }, icon("upload"), "Replace"),
            h("button", { type: "button", class: "btn btn-sm btn-danger", onClick: function () { setImage(""); } }, icon("trash"), "Remove"),
            h("span", { class: "help", text: v.indexOf("data:") === 0 ? "New image, saved when you publish" : v.split("/").pop() }))));
      } else {
        var zone = h("div", { class: "dropzone small", role: "button", tabindex: "0", onClick: function () { file.click(); } },
          icon("upload"), h("b", { text: "Click to upload or drag an image here" }), h("span", { text: "JPG, PNG or WebP. Resized automatically." }));
        dropHandlers(zone, pick);
        holder.appendChild(zone);
        holder.appendChild(h("div", { style: "margin-top:8px" }, h("button", { type: "button", class: "url-link", text: "or use an image link", onClick: askUrl })));
      }
    }
    draw();
    return fieldWrap(def, holder, file).el;
  }

  function iconField(def, base, onInput) {
    var grid = h("div", { class: "icon-grid" });
    function draw() {
      grid.innerHTML = "";
      Object.keys(SITE_ICONS).forEach(function (name) {
        grid.appendChild(h("button", { type: "button", title: name, class: getPath(base, def.k) === name ? "sel" : "",
          onClick: function () { setPath(base, def.k, name); draw(); if (onInput) onInput(); changed(); } }, icon(name, SITE_ICONS)));
      });
    }
    draw();
    return fieldWrap(def, grid).el;
  }

  function stringsField(def, base) {
    var list = h("div", { class: "strings" });
    function arr() { return getPath(base, def.k); }
    function draw() {
      list.innerHTML = "";
      arr().forEach(function (val, i) {
        var c = h(def.textarea ? "textarea" : "input", { class: def.textarea ? "textarea" : "input", rows: def.textarea ? 3 : null });
        if (!def.textarea) c.type = "text";
        c.value = val;
        c.addEventListener("input", function () { arr()[i] = c.value; changed(); });
        var up = iconBtn("up", "Move up", function () { move(i, -1); }); up.disabled = i === 0;
        var down = iconBtn("down", "Move down", function () { move(i, 1); }); down.disabled = i === arr().length - 1;
        var del = iconBtn("trash", "Delete", function () { arr().splice(i, 1); draw(); changed(); }, "danger");
        list.appendChild(h("div", { class: "s-row" }, c, h("div", { class: "r-tools" }, up, down, del)));
      });
      list.appendChild(h("button", { type: "button", class: "add-btn", onClick: function () {
        arr().push(""); draw(); changed();
        var inputs = list.querySelectorAll(".input, .textarea"); if (inputs.length) inputs[inputs.length - 1].focus();
      } }, icon("plus"), def.addLabel || "Add"));
    }
    function move(i, d) { var a = arr(), j = i + d; var t = a[i]; a[i] = a[j]; a[j] = t; draw(); changed(); }
    draw();
    return fieldWrap(def, list).el;
  }

  function repeaterField(def, base) {
    var wrap = h("div", { class: "repeater" });
    function arr() { return getPath(base, def.k); }
    function key(i) { return state.page + ":" + def.k + ":" + i; }

    function draw() {
      wrap.innerHTML = "";
      arr().forEach(function (item, i) {
        var titleEl = h("span", { class: "r-title" });
        var thumbEl = null;
        function updateHead() {
          var t = item[def.itemTitle];
          titleEl.textContent = t || "Untitled " + def.itemName;
          titleEl.className = "r-title" + (t ? "" : " placeholder");
          if (def.thumb) {
            var v = item[def.thumb];
            var n = v ? h("img", { class: "r-thumb", src: src(v), alt: "" }) : h("span", { class: "r-thumb" });
            if (thumbEl) thumbEl.replaceWith(n);
            thumbEl = n;
          }
          if (def.itemIcon) {
            var ic = h("span", { class: "r-icon" }, icon(item[def.itemIcon], SITE_ICONS));
            if (thumbEl) thumbEl.replaceWith(ic);
            thumbEl = ic;
          }
        }
        updateHead();

        var body = h("div", { class: "r-body" }, h("div", { class: "fields" },
          def.fields.map(function (f) { return renderField(f, item, updateHead); })));
        var box = h("div", { class: "r-item" + (state.open[key(i)] ? " open" : "") });
        var up = iconBtn("up", "Move up", function () { move(i, -1); }); up.disabled = i === 0;
        var down = iconBtn("down", "Move down", function () { move(i, 1); }); down.disabled = i === arr().length - 1;
        var head = h("div", { class: "r-head", onClick: function () {
            box.classList.toggle("open"); state.open[key(i)] = box.classList.contains("open");
          } },
          h("span", { class: "r-num", text: i + 1 }), thumbEl, titleEl,
          h("div", { class: "r-tools" }, up, down,
            iconBtn("copy", "Duplicate", function () {
              arr().splice(i + 1, 0, clone(item)); state.open[key(i + 1)] = true; draw(); changed();
            }),
            iconBtn("trash", "Delete", function () {
              modal({ title: "Delete this " + def.itemName + "?", text: (item[def.itemTitle] || "This item") + " will be removed from the website.", ok: "Delete", danger: true })
                .then(function (yes) { if (yes) { arr().splice(i, 1); state.open = {}; draw(); changed(); } });
            }, "danger")),
          icon("chevron"));
        head.lastChild.classList.add("r-chev");
        box.appendChild(head);
        box.appendChild(body);
        wrap.appendChild(box);
      });
      wrap.appendChild(h("button", { type: "button", class: "add-btn", onClick: function () {
        arr().push(clone(def.template)); state.open[key(arr().length - 1)] = true; draw(); changed();
      } }, icon("plus"), "Add " + def.itemName));
    }
    function move(i, d) {
      var a = arr(), j = i + d, t = a[i]; a[i] = a[j]; a[j] = t;
      var o = state.open[key(i)]; state.open[key(i)] = state.open[key(j)]; state.open[key(j)] = o;
      draw(); changed();
    }
    draw();
    return fieldWrap(def, wrap).el;
  }

  function galleryField(def, base) {
    var holder = h("div");
    var file = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
    function arr() { return getPath(base, def.k); }
    function add(files) {
      if (!files.length) return;
      Promise.all(files.map(function (f) { return resizeImage(f, 1400).catch(function (e) { toast(e.message, "err"); return null; }); }))
        .then(function (urls) {
          var added = 0;
          urls.forEach(function (u) { if (u) { arr().push({ image: u, caption: "" }); added++; } });
          if (added) { draw(); changed(); toast(added + " photo" + (added > 1 ? "s" : "") + " added.", "ok"); }
        });
    }
    file.addEventListener("change", function () { add(Array.prototype.slice.call(file.files)); file.value = ""; });

    function draw() {
      holder.innerHTML = "";
      var zone = h("div", { class: "dropzone", role: "button", tabindex: "0", onClick: function () { file.click(); } },
        icon("upload"), h("b", { text: "Click to upload photos or drag them here" }),
        h("span", { text: "You can select many photos at once. They are resized automatically." }));
      dropHandlers(zone, add);
      holder.appendChild(zone);
      if (!arr().length) return;
      var grid = h("div", { class: "gallery-grid" });
      arr().forEach(function (p, i) {
        var cap = h("input", { class: "input", type: "text", placeholder: "Add a caption...", value: p.caption || "" });
        cap.addEventListener("input", function () { p.caption = cap.value; changed(); });
        var l = iconBtn("left", "Move left", function () { move(i, -1); }); l.disabled = i === 0;
        var r = iconBtn("right", "Move right", function () { move(i, 1); }); r.disabled = i === arr().length - 1;
        grid.appendChild(h("div", { class: "g-tile" },
          h("div", { class: "g-img" }, h("img", { src: src(p.image), alt: "" }), h("span", { class: "g-num", text: i + 1 }),
            h("div", { class: "g-tools" }, l, r, iconBtn("trash", "Delete photo", function () {
              modal({ title: "Delete this photo?", text: "It will be removed from the website gallery.", ok: "Delete", danger: true })
                .then(function (yes) { if (yes) { arr().splice(i, 1); draw(); changed(); } });
            }, "danger"))),
          cap));
      });
      holder.appendChild(grid);
    }
    function move(i, d) { var a = arr(), j = i + d, t = a[i]; a[i] = a[j]; a[j] = t; draw(); changed(); }
    draw();
    return fieldWrap(def, holder, file).el;
  }

  function renderField(def, base, onInput) {
    switch (def.type) {
      case "image": return imageField(def, base, onInput);
      case "icon": return iconField(def, base, onInput);
      case "strings": return stringsField(def, base);
      case "repeater": return repeaterField(def, base);
      case "gallery": return galleryField(def, base);
      default: return textField(def, base, onInput);
    }
  }

  function seoPreview() {
    var url = h("div", { class: "url" }), t = h("div", { class: "t" }), d = h("div", { class: "d" });
    function upd() {
      var c = state.content.site;
      url.textContent = location.hostname && location.protocol !== "file:" ? location.hostname : "yourwebsite.com";
      t.textContent = c.pageTitle || c.name;
      d.textContent = c.metaDescription;
    }
    upd();
    changeHooks.push(upd);
    return h("div", { class: "seo" }, h("small", { text: "Google preview" }), url, t, d);
  }

  /* ================= Pages ================= */
  function pageHead(p, actions) {
    return h("div", { class: "page-head" },
      h("div", null, h("h1", { text: p.title }), p.desc ? h("p", { text: p.desc }) : null), actions);
  }

  function contentPage(p) {
    return h("div", { class: "page" },
      pageHead(p, p.anchor ? h("button", { type: "button", class: "btn", onClick: function () { openPreview(true); } }, icon("eye"), "Preview") : null),
      p.cards.map(function (c) {
        return h("div", { class: "card" },
          h("div", { class: "card-head" }, h("div", null, h("h3", { text: c.title }), c.desc ? h("p", { text: c.desc }) : null)),
          h("div", { class: "card-body" }, h("div", { class: "fields" },
            c.fields.map(function (f) { return renderField(f, state.content); }), c.seo ? seoPreview() : null)));
      }));
  }

  function countImages() {
    return collectImages().length;
  }

  function dashboardPage() {
    var c = state.content;
    var dirty = PAGES.filter(function (p) { return p.cards && pageDirty(p); });
    var last = lsGet(STORE.published, null);
    function stat(ic, num, label, page) {
      return h("div", { class: "stat", onClick: function () { go(page); } }, icon(ic), h("b", { text: num }), h("span", { text: label }));
    }
    var name = (c.site && c.site.name) || "there";
    return h("div", { class: "page" },
      h("div", { class: "welcome" },
        h("div", null, h("h2", { text: "Welcome to " + name + " Admin" }),
          h("p", { text: "Edit your website content, upload photos and publish changes." })),
        h("img", { src: "../images/logo-white.png", alt: "" })),
      h("div", { class: "stats" },
        stat("briefcase", c.services.items.length, "Services", "services"),
        stat("users", c.team.members.length, "Team members", "team"),
        stat("image", (c.gallery && c.gallery.photos.length) || 0, "Gallery photos", "gallery"),
        stat("monitor", c.work.items.length, "Work samples", "work")),
      h("div", { class: "grid-2" },
        h("div", { class: "card" },
          h("div", { class: "card-head" }, h("div", null, h("h3", { text: "Publishing" }))),
          h("div", { class: "card-body" },
            h("div", { class: "status-row" }, h("span", { class: "status-dot" + (state.mode === "server" ? "" : " off") }),
              h("div", null, h("b", { text: state.mode === "server" ? "Connected to live website" : "Local mode" }),
                h("div", { class: "help", text: state.mode === "server" ? "Signed in as " + state.user.name + ". Publish sends changes live." : "Changes are saved by downloading content.js" }))),
            h("div", { class: "help", style: "margin-top:14px", text: last ? "Last published: " + new Date(last).toLocaleString() : "Not published from this browser yet." }),
            h("div", { style: "margin-top:14px" }, dirty.length
              ? h("div", null, h("b", { text: dirty.length + " section" + (dirty.length > 1 ? "s" : "") + " with unpublished changes" }),
                  h("ul", { class: "list" }, dirty.map(function (p) {
                    return h("li", null, icon(p.icon), h("span", { class: "grow", text: p.title }),
                      h("button", { type: "button", class: "btn btn-sm", text: "Open", onClick: function () { go(p.id); } }));
                  })))
              : h("div", { class: "empty-note" }, state.mode === "server" ? "Everything is published. ✔" : "No changes yet.")))),
        h("div", { class: "card" },
          h("div", { class: "card-head" }, h("div", null, h("h3", { text: "Quick actions" }))),
          h("div", { class: "card-body" }, h("div", { class: "quick" },
            h("button", { type: "button", onClick: function () { go("team"); } }, icon("users"), "Edit team"),
            h("button", { type: "button", onClick: function () { go("gallery"); } }, icon("upload"), "Upload photos"),
            h("button", { type: "button", onClick: function () { go("contact"); } }, icon("phone"), "Contact details"),
            h("button", { type: "button", onClick: function () { go("hero"); } }, icon("layout"), "Edit top section"),
            h("button", { type: "button", onClick: function () { openPreview(false); } }, icon("eye"), "Preview site"),
            h("button", { type: "button", onClick: function () { window.open("../index.html", "_blank"); } }, icon("external"), "Open website"))))));
  }

  function collectImages() {
    var c = state.content, out = [];
    c.team.members.forEach(function (m) { if (m.photo) out.push({ src: m.photo, name: m.name || "Team member", where: "Team", page: "team" }); });
    c.work.items.forEach(function (w) { if (w.image) out.push({ src: w.image, name: w.title || "Project", where: "Our work", page: "work" }); });
    (c.gallery ? c.gallery.photos : []).forEach(function (g, i) { if (g.image) out.push({ src: g.image, name: g.caption || "Photo " + (i + 1), where: "Gallery", page: "gallery" }); });
    return out;
  }

  function mediaPage(p) {
    var imgs = collectImages();
    return h("div", { class: "page" }, pageHead(p, h("button", { type: "button", class: "btn btn-dark", onClick: function () { go("gallery"); } }, icon("upload"), "Upload to gallery")),
      h("div", { class: "card" }, h("div", { class: "card-body" },
        imgs.length ? h("div", { class: "media-grid" }, imgs.map(function (m) {
          return h("button", { type: "button", class: "m-tile", onClick: function () { go(m.page); } },
            h("img", { src: src(m.src), alt: "", loading: "lazy" }), h("div", null, h("b", { text: m.name }), h("small", { text: m.where })));
        })) : h("div", { class: "empty-note" }, "No images yet. Add team photos, project screenshots or gallery photos."))));
  }

  function passwordInput(placeholder, autocomplete) {
    var input = h("input", { class: "input", type: "password", placeholder: placeholder || "", autocomplete: autocomplete || "current-password" });
    var toggle = h("button", { type: "button", class: "pw-toggle", text: "Show", onClick: function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.textContent = show ? "Hide" : "Show";
    } });
    return { input: input, el: h("div", { class: "pw-wrap" }, input, toggle) };
  }

  function loginForm(onDone) {
    var err = h("div");
    var user = h("input", { class: "input", placeholder: "Username", autocomplete: "username", autocapitalize: "none", spellcheck: "false" });
    var pw = passwordInput("Password", "current-password");
    var btn = h("button", { type: "submit", class: "btn btn-dark" }, icon("lock"), h("span", { text: "Sign in" }));
    setTimeout(function () { user.focus(); }, 50);
    return h("form", { onSubmit: function (e) {
      e.preventDefault();
      err.innerHTML = "";
      if (!user.value.trim() || !pw.input.value) { err.appendChild(h("div", { class: "form-error", text: "Enter your username and password." })); return; }
      btn.disabled = true; btn.lastChild.textContent = "Signing in...";
      api("auth", { action: "login", username: user.value.trim(), password: pw.input.value })
        .then(function (j) {
          state.user = j.user;
          return loadContent();
        })
        .then(function (live) { lsDel(STORE.mode); onDone(live); })
        .catch(function (e2) {
          err.appendChild(h("div", { class: "form-error", text: e2.status === 404 || e2 instanceof TypeError
            ? "Sign-in only works on the live website (Vercel). Use \"Continue without signing in\" on this computer."
            : e2.message }));
          btn.disabled = false; btn.lastChild.textContent = "Sign in";
          pw.input.value = ""; pw.input.focus();
        });
    } },
      err,
      h("label", { class: "label-sm", text: "Username" }), user,
      h("label", { class: "label-sm", text: "Password" }), pw.el,
      btn);
  }

  function errorBox() {
    var box = h("div");
    box.show = function (msg) { box.innerHTML = ""; if (msg) box.appendChild(h("div", { class: "form-error", text: msg })); };
    return box;
  }

  function accountCards() {
    var me = state.user;

    // Profile
    var pErr = errorBox();
    var name = h("input", { class: "input", value: me.name });
    var uname = h("input", { class: "input", value: me.username, autocapitalize: "none", spellcheck: "false" });
    var pBtn = h("button", { type: "submit", class: "btn btn-dark", text: "Save profile" });
    var profile = h("form", { onSubmit: function (e) {
      e.preventDefault(); pErr.show(""); pBtn.disabled = true;
      api("users", { action: "profile", name: name.value, username: uname.value })
        .then(function (j) { state.user = j.me; toast("Profile saved.", "ok"); updateChrome(); })
        .catch(function (e2) { pErr.show(e2.message); })
        .then(function () { pBtn.disabled = false; });
    } }, pErr, h("div", { class: "fields" },
      h("div", { class: "field half" }, h("div", { class: "field-label" }, "Display name"), name),
      h("div", { class: "field half" }, h("div", { class: "field-label" }, "Username"), uname,
        h("div", { class: "help", text: "Used to sign in. Letters, numbers, . _ - only." }))),
      h("div", { style: "margin-top:16px" }, pBtn));

    // Password
    var wErr = errorBox();
    var cur = passwordInput("Current password", "current-password");
    var nw = passwordInput("At least 8 characters", "new-password");
    var conf = passwordInput("Type the new password again", "new-password");
    var wBtn = h("button", { type: "submit", class: "btn btn-dark", text: "Change password" });
    var password = h("form", { onSubmit: function (e) {
      e.preventDefault(); wErr.show("");
      if (nw.input.value.length < 8) return wErr.show("New password must be at least 8 characters.");
      if (nw.input.value !== conf.input.value) return wErr.show("The new passwords do not match.");
      wBtn.disabled = true;
      api("users", { action: "password", current: cur.input.value, next: nw.input.value })
        .then(function () {
          toast("Password changed. Other devices have been signed out.", "ok");
          cur.input.value = nw.input.value = conf.input.value = "";
        })
        .catch(function (e2) { wErr.show(e2.message); })
        .then(function () { wBtn.disabled = false; });
    } }, wErr, h("div", { class: "fields" },
      h("div", { class: "field" }, h("div", { class: "field-label" }, "Current password"), cur.el),
      h("div", { class: "field half" }, h("div", { class: "field-label" }, "New password"), nw.el),
      h("div", { class: "field half" }, h("div", { class: "field-label" }, "Confirm new password"), conf.el)),
      h("div", { style: "margin-top:16px" }, wBtn));

    // Users
    var list = h("ul", { class: "list" }, h("li", null, h("span", { class: "help", text: "Loading users..." })));
    function drawUsers(users) {
      list.innerHTML = "";
      users.forEach(function (u) {
        var isMe = u.username === state.user.username;
        list.appendChild(h("li", null,
          h("div", { class: "avatar dark", text: (u.name || u.username).charAt(0).toUpperCase() }),
          h("span", { class: "grow" }, h("b", { text: u.name }), h("small", { text: "@" + u.username })),
          isMe ? h("span", { class: "pill", text: "You" }) : h("button", { type: "button", class: "btn btn-sm btn-danger", onClick: function () {
            modal({ title: "Remove " + u.name + "?", text: "They will no longer be able to sign in to the admin.", ok: "Remove", danger: true })
              .then(function (yes) {
                if (!yes) return;
                api("users", { action: "delete", username: u.username })
                  .then(function (j) { drawUsers(j.users); toast(u.name + " removed.", "ok"); })
                  .catch(function (e2) { toast(e2.message, "err"); });
              });
          } }, icon("trash"), "Remove")));
      });
    }
    api("users").then(function (j) { drawUsers(j.users); }).catch(function (e) { list.innerHTML = ""; list.appendChild(h("li", { class: "help", text: e.message })); });

    var aErr = errorBox();
    var aName = h("input", { class: "input", placeholder: "e.g. Ram Sharma" });
    var aUser = h("input", { class: "input", placeholder: "e.g. ram", autocapitalize: "none", spellcheck: "false" });
    var aPw = passwordInput("At least 8 characters", "new-password");
    var aBtn = h("button", { type: "submit", class: "btn btn-dark" }, icon("plus"), "Add user");
    var addForm = h("form", { style: "margin-top:18px;padding-top:18px;border-top:1px solid var(--border)", onSubmit: function (e) {
      e.preventDefault(); aErr.show(""); aBtn.disabled = true;
      api("users", { action: "add", name: aName.value, username: aUser.value, password: aPw.input.value })
        .then(function (j) { drawUsers(j.users); toast("User added.", "ok"); aName.value = aUser.value = aPw.input.value = ""; })
        .catch(function (e2) { aErr.show(e2.message); })
        .then(function () { aBtn.disabled = false; });
    } }, h("b", { text: "Add a user", style: "display:block;margin-bottom:12px" }), aErr,
      h("div", { class: "fields" },
        h("div", { class: "field half" }, h("div", { class: "field-label" }, "Full name"), aName),
        h("div", { class: "field half" }, h("div", { class: "field-label" }, "Username"), aUser),
        h("div", { class: "field" }, h("div", { class: "field-label" }, "Password"), aPw.el,
          h("div", { class: "help", text: "Share it with them privately. They can change it after signing in." }))),
      h("div", { style: "margin-top:16px" }, aBtn));

    function card(title, desc, body) {
      return h("div", { class: "card" },
        h("div", { class: "card-head" }, h("div", null, h("h3", { text: title }), desc ? h("p", { text: desc }) : null)),
        h("div", { class: "card-body" }, body));
    }
    return [
      card("My profile", "Your name and the username you sign in with.", profile),
      card("Change password", "Changing your password signs you out on other devices.", password),
      card("Admin users", "Everyone who can sign in and edit the website.", h("div", null, list, addForm))
    ];
  }

  function settingsPage(p) {
    return h("div", { class: "page" }, pageHead(p),
      state.mode === "server" ? accountCards() : h("div", { class: "card" },
        h("div", { class: "card-head" }, h("div", null, h("h3", { text: "Local mode" }),
          h("p", { text: "You are not signed in. Changes can only be downloaded as content.js." }))),
        h("div", { class: "card-body" },
          h("p", { class: "help", style: "margin-bottom:14px", text: "Sign in on the live website (yoursite.vercel.app/admin) to publish directly and manage users and passwords." }),
          h("button", { type: "button", class: "btn btn-dark", onClick: function () { lsDel(STORE.mode); showLogin(); } }, icon("lock"), "Go to sign in"))),
      h("div", { class: "card" },
        h("div", { class: "card-head" }, h("div", null, h("h3", { text: "Backup" }), h("p", { text: "Download all content as a file." }))),
        h("div", { class: "card-body" }, h("button", { type: "button", class: "btn", onClick: function () { download(); toast("Backup downloaded.", "ok"); } }, icon("download"), "Download content.js"))),
      h("div", { class: "card" },
        h("div", { class: "card-head" }, h("div", null, h("h3", { text: "Discard changes" }), h("p", { text: "Throw away everything that is not published yet." }))),
        h("div", { class: "card-body" }, h("button", { type: "button", class: "btn btn-danger", disabled: !isDirty(), onClick: discard }, icon("trash"), "Discard unpublished changes"))));
  }

  /* ================= Shell ================= */
  var els = {};

  function go(id) {
    state.page = id;
    lsSet("gadur_admin_page", id);
    document.querySelector(".shell").classList.remove("nav-open");
    render();
    if (state.previewOpen) sendPreview(true);
  }

  function sidebar() {
    var who = state.mode === "server" && state.user ? state.user.name : "Local mode";
    return h("aside", { class: "sidebar" },
      h("div", { class: "side-brand" }, h("img", { src: "../images/logo-white.png", alt: "" }),
        h("div", null, h("b", { text: (state.content.site && state.content.site.name || "Gadur") + " Admin" }), h("small", { text: "Content manager" }))),
      h("nav", { class: "side-nav" }, PAGES.map(function (p) {
        if (p.group) return h("div", { class: "side-group", text: p.group });
        var extra = null;
        if (p.cards && pageDirty(p)) extra = h("span", { class: "dot", title: "Unpublished changes" });
        return h("button", { type: "button", class: "side-link" + (state.page === p.id ? " active" : ""), onClick: function () { go(p.id); } },
          icon(p.icon), h("span", { text: p.title }), extra);
      }),
        h("a", { class: "side-link", href: "../index.html", target: "_blank" }, icon("external"), h("span", { text: "View website" }))),
      h("div", { class: "side-foot" }, h("div", { class: "side-user" },
        h("div", { class: "avatar", text: who.charAt(0).toUpperCase() }),
        h("div", { class: "who", style: "cursor:pointer", title: "Account settings", onClick: function () { go("settings"); } },
          h("b", { text: who }), h("small", { text: state.mode === "server" && state.user ? "@" + state.user.username : "Not signed in" })),
        iconBtn("logout", "Sign out", signOut))));
  }

  function topbar() {
    var p = PAGE[state.page];
    var dirty = isDirty();
    var server = state.mode === "server";
    var pill = dirty
      ? h("span", { class: "pill warn", text: server ? "Unsaved changes" : "Saved in this browser only" })
      : h("span", { class: "pill ok", text: server ? "All changes are live" : "No changes" });
    var publishBtn = h("button", { id: "publishBtn", type: "button", class: "btn btn-primary", onClick: doPublish },
      icon("save"), h("span", { text: server ? "Save & publish" : "Save" }));
    if (state.mode === "server" && !dirty) publishBtn.disabled = true;
    return h("header", { class: "topbar" },
      h("button", { type: "button", class: "icon-btn menu-toggle", "aria-label": "Menu", onClick: function () {
        document.querySelector(".shell").classList.toggle("nav-open"); } }, icon("menu")),
      h("div", { class: "crumbs" }, h("span", { class: "hide-sm", text: "Admin" }), h("span", { class: "hide-sm", text: "/" }), h("b", { text: p.title })),
      h("div", { class: "spacer" }),
      h("span", { class: "hide-sm" }, pill),
      dirty ? h("button", { type: "button", class: "btn btn-ghost hide-sm", onClick: discard, text: "Discard" }) : null,
      h("button", { type: "button", class: "btn", onClick: function () { state.previewOpen ? closePreview() : openPreview(true); } },
        icon("eye"), h("span", { class: "hide-sm", text: state.previewOpen ? "Hide preview" : "Preview" })),
      publishBtn);
  }

  function previewPanel() {
    var frame = h("iframe", { id: "previewFrame", src: "../index.html?preview=1", title: "Website preview" });
    frame.addEventListener("load", function () { sendPreview(true); });
    var wrap = h("div", { class: "preview-frame" + (state.mobile ? " mobile" : "") }, frame);
    function seg(name, on, mobile) {
      return h("button", { type: "button", class: on ? "on" : "", title: mobile ? "Mobile" : "Desktop", onClick: function () {
        state.mobile = mobile; wrap.classList.toggle("mobile", mobile);
        this.parentNode.querySelectorAll("button").forEach(function (b) { b.classList.remove("on"); }); this.classList.add("on");
      } }, icon(name));
    }
    return h("div", { class: "preview" + (state.previewOpen ? " open" : ""), id: "previewPanel" },
      h("div", { class: "preview-head" }, h("b", { text: "Live preview" }),
        h("div", { class: "seg" }, seg("monitor", !state.mobile, false), seg("mobile", state.mobile, true)),
        iconBtn("external", "Open website in new tab", function () { window.open("../index.html", "_blank"); }),
        iconBtn("x", "Close preview", closePreview)),
      wrap);
  }

  function openPreview(scroll) {
    state.previewOpen = true;
    els.preview.classList.add("open");
    updateChrome();
    sendPreview(scroll);
  }
  function closePreview() {
    state.previewOpen = false;
    els.preview.classList.remove("open");
    updateChrome();
  }

  function renderPage() {
    changeHooks = [];
    var p = PAGE[state.page] || PAGE.dashboard;
    if (p.id === "dashboard") return dashboardPage();
    if (p.id === "media") return mediaPage(p);
    if (p.id === "settings") return settingsPage(p);
    return contentPage(p);
  }

  function updateChrome() {
    var sb = sidebar(); els.sidebar.replaceWith(sb); els.sidebar = sb;
    var tb = topbar(); els.topbar.replaceWith(tb); els.topbar = tb;
  }

  function render() {
    var scroll = els.content ? els.content.scrollTop : 0;
    var samePage = els.lastPage === state.page;
    els.content.innerHTML = "";
    if (state.mode !== "server") {
      els.content.appendChild(h("div", { class: "local-banner" }, icon("alert"),
        h("span", { text: "You are not signed in. Changes are saved only in this browser and are not on the live website." }),
        h("button", { type: "button", class: "btn btn-sm btn-dark", text: "Sign in", onClick: function () { lsDel(STORE.mode); showLogin(); } })));
    }
    els.content.appendChild(renderPage());
    els.content.scrollTop = samePage ? scroll : 0;
    els.lastPage = state.page;
    updateChrome();
  }

  function startApp(live, mode) {
    state.mode = mode;
    state.live = clone(live);
    state.content = clone(live);

    var draft = lsGet(STORE.draft, null);
    if (draft && draft.content && !same(draft.content, live)) {
      // Keep sections that exist in the live content but not in an older draft.
      var merged = {};
      Object.keys(live).forEach(function (k) { merged[k] = draft.content[k] !== undefined ? draft.content[k] : clone(live[k]); });
      state.content = merged;
      setTimeout(function () { toast("Restored your unpublished changes.", "warn"); }, 300);
    }
    state.page = lsGet("gadur_admin_page", "dashboard");
    if (!PAGE[state.page]) state.page = "dashboard";

    els.sidebar = h("aside");
    els.topbar = h("header");
    els.content = h("div", { class: "content" });
    els.preview = previewPanel();
    var app = document.getElementById("app");
    app.innerHTML = "";
    app.appendChild(h("div", { class: "shell" }, els.sidebar,
      h("div", { class: "main" }, els.topbar, h("div", { class: "workspace" }, els.content, els.preview))));
    render();
  }

  function signOut() {
    modal({ title: "Sign out?", text: "Unpublished changes stay saved in this browser.", ok: "Sign out" })
      .then(function (yes) {
        if (!yes) return;
        lsDel(STORE.mode);
        var done = function () { state.user = null; showLogin(); toast("Signed out.", ""); };
        if (state.mode === "server") api("auth", { action: "logout" }).then(done, done);
        else done();
      });
  }

  /* ================= Login ================= */
  function showLogin() {
    var app = document.getElementById("app");
    app.innerHTML = "";
    app.appendChild(h("div", { class: "login" },
      h("div", { class: "login-side" },
        h("div", { class: "brand" }, h("img", { src: "../images/logo-white.png", alt: "" }), "Gadur"),
        h("div", null, h("h1", { text: "Manage your website in one place." }),
          h("p", { text: "Edit text, team, services and photos, preview every change, and publish to your live website in one click." })),
        h("small", { text: "© " + new Date().getFullYear() + " Gadur" })),
      h("div", { class: "login-main" }, h("div", { class: "login-card" },
        h("h2", { text: "Sign in to Admin" }),
        h("p", { text: "Enter your username and password to manage the website." }),
        loginForm(function (live) { startApp(live, "server"); toast("Welcome, " + state.user.name + "!", "ok"); }),
        h("p", { class: "login-help", text: "Forgot your password? Ask another admin to remove and re-add your account, or reset it in Vercel (see README)." }),
        h("div", { class: "divider", text: "or" }),
        h("button", { type: "button", class: "btn", style: "width:100%;justify-content:center", onClick: function () {
          if (!window.SITE_CONTENT) { toast("Could not load content.js", "err"); return; }
          lsSet(STORE.mode, "local");
          startApp(window.SITE_CONTENT, "local");
        } }, icon("download"), "Continue without signing in"),
        h("p", { class: "login-help", text: "Without signing in you can edit and download content.js, but not publish directly." })))));
  }

  /* ================= Boot ================= */
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && state.content) { e.preventDefault(); doPublish(); }
  });
  window.addEventListener("beforeunload", function (e) {
    if (state.content && isDirty() && state.mode === "server") { e.preventDefault(); e.returnValue = ""; }
  });

  if (lsGet(STORE.mode, null) === "local" && window.SITE_CONTENT) {
    startApp(window.SITE_CONTENT, "local");
  } else if (location.protocol === "file:") {
    showLogin();
  } else {
    // Already signed in? (session cookie)
    api("auth")
      .then(function (j) { state.user = j.user; return loadContent(); })
      .then(function (live) { startApp(live, "server"); })
      .catch(function (e) {
        if (e.status && e.status !== 401) toast(e.message, "err");
        showLogin();
      });
  }
})();
