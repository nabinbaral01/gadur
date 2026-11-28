// GET  /api/auth                      -> current user, or 401
// POST /api/auth {action:"login", username, password}
// POST /api/auth {action:"logout"}
const L = require("./_lib");

module.exports = L.handler(async (req, res) => {
  if (req.method === "GET") {
    const { user } = await L.requireUser(req);
    return L.send(res, 200, { user: L.publicUser(user) });
  }
  if (req.method !== "POST") throw L.httpError(405, "Method not allowed");

  const body = await L.readBody(req);

  if (body.action === "logout") {
    L.clearSession(res);
    return L.send(res, 200, { ok: true });
  }

  if (body.action === "login") {
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const { users } = await L.loadUsers();
    const user = users.find((u) => u.username === username);
    if (!user || !L.checkPassword(password, user)) {
      await new Promise((r) => setTimeout(r, 1000)); // slow down guessing
      throw L.httpError(401, "Wrong username or password.");
    }
    L.setSession(res, user);
    return L.send(res, 200, { user: L.publicUser(user) });
  }

  throw L.httpError(400, "Unknown action");
});
