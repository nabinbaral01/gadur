// POST /api/upload {data: "data:image/jpeg;base64,..."} -> { path, sha }
// Stores the image in GitHub (not committed yet). /api/content commits it on publish.
const crypto = require("crypto");
const L = require("./_lib");

const MAX_BYTES = 3 * 1024 * 1024;

module.exports = L.handler(async (req, res) => {
  await L.requireUser(req);
  if (req.method !== "POST") throw L.httpError(405, "Method not allowed");

  const body = await L.readBody(req);
  const m = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ""));
  if (!m) throw L.httpError(400, "Not a supported image.");
  const b64 = m[2];
  if (Buffer.byteLength(b64, "base64") > MAX_BYTES) throw L.httpError(413, "Image is too large (max 3 MB).");

  const ext = m[1] === "jpeg" ? "jpg" : m[1];
  const name = crypto.createHash("sha1").update(b64).digest("hex").slice(0, 16);
  const sha = await L.createBlob(b64);
  return L.send(res, 200, { path: "images/uploads/" + name + "." + ext, sha });
});
