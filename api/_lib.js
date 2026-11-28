// Shared helpers for the admin API (Vercel serverless functions).
// Files starting with "_" are not deployed as their own endpoint.
//
// Environment variables (Vercel -> Project -> Settings -> Environment Variables):
//   GITHUB_TOKEN    fine-grained token, this repo only, "Contents: Read and write"
//   GITHUB_REPO     "owner/repo", e.g. "gadur/gadur-website"
//   GITHUB_BRANCH   optional, default "main"
//   SESSION_SECRET  long random text used to sign login cookies
//   ADMIN_USERNAME  first admin username (used until users are saved from the admin page)
//   ADMIN_PASSWORD  first admin password (change it after the first login)

const crypto = require("crypto");

const USERS_FILE = "data/admin.json";
const COOKIE = "gadur_session";
const SESSION_DAYS = 7;

function env(name, fallback) {
  const v = process.env[name];
  return v && v.trim() ? v.trim() : fallback;
}

function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

function checkConfig() {
  const missing = ["GITHUB_TOKEN", "GITHUB_REPO", "SESSION_SECRET"].filter((n) => !env(n));
  if (missing.length) throw httpError(500, "Server is not set up. Missing: " + missing.join(", "));
}

/* ---------------- HTTP helpers ---------------- */

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

// Wraps a handler: config check, CSRF check, JSON errors.
function handler(fn) {
  return async (req, res) => {
    try {
      checkConfig();
      if (req.method !== "GET" && req.headers["x-requested-with"] !== "gadur-admin") {
        throw httpError(403, "Bad request");
      }
      await fn(req, res);
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error(e);
      send(res, status, { error: e.message || "Server error" });
    }
  };
}

/* ---------------- GitHub ---------------- */

function repoUrl(path) {
  return "https://api.github.com/repos/" + env("GITHUB_REPO") + path;
}
function branch() { return env("GITHUB_BRANCH", "main"); }

async function gh(path, opts = {}) {
  const r = await fetch(repoUrl(path), {
    method: opts.method || "GET",
    headers: {
      Authorization: "Bearer " + env("GITHUB_TOKEN"),
      Accept: "application/vnd.github+json",
      "User-Agent": "gadur-admin",
      "Content-Type": "application/json",
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (opts.allow404 && r.status === 404) return null;
  if (!r.ok) {
    const text = await r.text();
    let msg = "GitHub error " + r.status;
    if (r.status === 401) msg = "GitHub token is invalid or expired (check GITHUB_TOKEN).";
    if (r.status === 403) msg = "GitHub token has no write access to the repository.";
    if (r.status === 404) msg = "Repository or branch not found (check GITHUB_REPO / GITHUB_BRANCH).";
    console.error(msg, text.slice(0, 300));
    throw httpError(502, msg);
  }
  return r.json();
}

function contentsPath(path) {
  return "/contents/" + path.split("/").map(encodeURIComponent).join("/");
}

async function readFile(path) {
  const j = await gh(contentsPath(path) + "?ref=" + encodeURIComponent(branch()), { allow404: true });
  if (!j) return null;
  return { text: Buffer.from(j.content, "base64").toString("utf8"), sha: j.sha };
}

async function writeFile(path, text, sha, message) {
  const body = { message, content: Buffer.from(text, "utf8").toString("base64"), branch: branch() };
  if (sha) body.sha = sha;
  return gh(contentsPath(path), { method: "PUT", body });
}

// One commit that writes several files. Each file: { path, content } or { path, sha } (existing blob).
async function commitFiles(files, message) {
  const ref = await gh("/git/ref/heads/" + encodeURIComponent(branch()));
  const parent = ref.object.sha;
  const commit = await gh("/git/commits/" + parent);
  const tree = await gh("/git/trees", {
    method: "POST",
    body: {
      base_tree: commit.tree.sha,
      tree: files.map((f) => f.sha
        ? { path: f.path, mode: "100644", type: "blob", sha: f.sha }
        : { path: f.path, mode: "100644", type: "blob", content: f.content }),
    },
  });
  const next = await gh("/git/commits", { method: "POST", body: { message, tree: tree.sha, parents: [parent] } });
  await gh("/git/refs/heads/" + encodeURIComponent(branch()), { method: "PATCH", body: { sha: next.sha } });
  return next.sha;
}

async function createBlob(base64) {
  const j = await gh("/git/blobs", { method: "POST", body: { content: base64, encoding: "base64" } });
  return j.sha;
}

/* ---------------- Passwords & users ---------------- */

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

function checkPassword(password, user) {
  const a = crypto.scryptSync(String(password), user.salt, 64);
  const b = Buffer.from(user.hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function newVersion() { return crypto.randomBytes(8).toString("hex"); }

// Users are stored (hashed) in data/admin.json in the repo. That folder is excluded
// from the public website by .vercelignore. Until the file exists, the first admin
// comes from ADMIN_USERNAME / ADMIN_PASSWORD.
async function loadUsers() {
  const f = await readFile(USERS_FILE);
  if (f) return { users: JSON.parse(f.text).users || [], sha: f.sha };
  const username = env("ADMIN_USERNAME");
  const password = env("ADMIN_PASSWORD");
  if (!username || !password) throw httpError(500, "Server is not set up. Missing: ADMIN_USERNAME, ADMIN_PASSWORD");
  return {
    users: [Object.assign({ username: username.toLowerCase(), name: "Administrator", v: "initial" }, hashPassword(password))],
    sha: null,
  };
}

async function saveUsers(users, sha, message) {
  return writeFile(USERS_FILE, JSON.stringify({ users }, null, 2) + "\n", sha, message);
}

function publicUser(u) { return { username: u.username, name: u.name || u.username }; }

function validUsername(u) { return /^[a-z0-9._-]{3,32}$/.test(u); }
function validPassword(p) { return typeof p === "string" && p.length >= 8 && p.length <= 200; }

/* ---------------- Sessions (signed cookie) ---------------- */

function b64url(buf) { return Buffer.from(buf).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }
function sign(data) { return b64url(crypto.createHmac("sha256", env("SESSION_SECRET")).update(data).digest()); }

function setSession(res, user) {
  const payload = b64url(JSON.stringify({ u: user.username, v: user.v, exp: Date.now() + SESSION_DAYS * 864e5 }));
  const token = payload + "." + sign(payload);
  res.setHeader("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`);
}

function clearSession(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
}

function readSession(req) {
  const cookie = req.headers.cookie || "";
  const m = cookie.match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([^;]+)"));
  if (!m) return null;
  const [payload, sig] = m[1].split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const s = JSON.parse(Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    return s.exp > Date.now() ? s : null;
  } catch (e) {
    return null;
  }
}

// Returns { user, users, sha } or throws 401.
async function requireUser(req) {
  const s = readSession(req);
  if (!s) throw httpError(401, "Please sign in.");
  const data = await loadUsers();
  const user = data.users.find((u) => u.username === s.u && u.v === s.v);
  if (!user) throw httpError(401, "Your session has ended. Please sign in again.");
  return Object.assign({ user }, data);
}

module.exports = {
  send, readBody, handler, httpError,
  readFile, writeFile, commitFiles, createBlob,
  hashPassword, checkPassword, newVersion, loadUsers, saveUsers, publicUser, validUsername, validPassword,
  setSession, clearSession, requireUser,
};
