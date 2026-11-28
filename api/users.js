// GET  /api/users -> { me, users }
// POST /api/users with one of:
//   {action:"password", current, next}          change my password
//   {action:"profile", name, username}          change my name / username
//   {action:"add", name, username, password}    add a user
//   {action:"delete", username}                 remove a user
const L = require("./_lib");

module.exports = L.handler(async (req, res) => {
  const { user, users, sha } = await L.requireUser(req);
  const list = () => users.map(L.publicUser);

  if (req.method === "GET") return L.send(res, 200, { me: L.publicUser(user), users: list() });
  if (req.method !== "POST") throw L.httpError(405, "Method not allowed");

  const b = await L.readBody(req);

  if (b.action === "password") {
    if (!L.checkPassword(b.current || "", user)) throw L.httpError(400, "Current password is wrong.");
    if (!L.validPassword(b.next)) throw L.httpError(400, "New password must be at least 8 characters.");
    Object.assign(user, L.hashPassword(b.next), { v: L.newVersion() }); // signs out other devices
    await L.saveUsers(users, sha, "Change password for " + user.username);
    L.setSession(res, user);
    return L.send(res, 200, { me: L.publicUser(user), users: list() });
  }

  if (b.action === "profile") {
    const username = String(b.username || "").trim().toLowerCase();
    const name = String(b.name || "").trim().slice(0, 60);
    if (!L.validUsername(username)) throw L.httpError(400, "Username: 3-32 characters, letters, numbers, . _ - only.");
    if (username !== user.username && users.some((u) => u.username === username)) throw L.httpError(400, "That username is taken.");
    user.username = username;
    user.name = name || username;
    await L.saveUsers(users, sha, "Update profile for " + username);
    L.setSession(res, user);
    return L.send(res, 200, { me: L.publicUser(user), users: list() });
  }

  if (b.action === "add") {
    const username = String(b.username || "").trim().toLowerCase();
    const name = String(b.name || "").trim().slice(0, 60);
    if (!L.validUsername(username)) throw L.httpError(400, "Username: 3-32 characters, letters, numbers, . _ - only.");
    if (users.some((u) => u.username === username)) throw L.httpError(400, "That username is taken.");
    if (!L.validPassword(b.password)) throw L.httpError(400, "Password must be at least 8 characters.");
    users.push(Object.assign({ username, name: name || username, v: L.newVersion() }, L.hashPassword(b.password)));
    await L.saveUsers(users, sha, "Add admin user " + username);
    return L.send(res, 200, { me: L.publicUser(user), users: list() });
  }

  if (b.action === "delete") {
    const username = String(b.username || "").toLowerCase();
    if (username === user.username) throw L.httpError(400, "You cannot delete your own account.");
    const i = users.findIndex((u) => u.username === username);
    if (i === -1) throw L.httpError(404, "User not found.");
    users.splice(i, 1);
    await L.saveUsers(users, sha, "Remove admin user " + username);
    return L.send(res, 200, { me: L.publicUser(user), users: list() });
  }

  throw L.httpError(400, "Unknown action");
});
