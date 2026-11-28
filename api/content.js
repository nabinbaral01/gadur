// GET  /api/content                  -> { content } (latest from GitHub)
// POST /api/content {content, images} -> publishes content.js (+ uploaded images) in one commit
const L = require("./_lib");

const PREFIX = "window.SITE_CONTENT = ";

module.exports = L.handler(async (req, res) => {
  const { user } = await L.requireUser(req);

  if (req.method === "GET") {
    const f = await L.readFile("content.js");
    if (!f) throw L.httpError(404, "content.js not found in the repository.");
    const json = f.text.trim().replace(/^window\.SITE_CONTENT\s*=\s*/, "").replace(/;\s*$/, "");
    return L.send(res, 200, { content: JSON.parse(json) });
  }

  if (req.method !== "POST") throw L.httpError(405, "Method not allowed");

  const body = await L.readBody(req);
  const content = body.content;
  if (!content || typeof content !== "object" || Array.isArray(content) || !content.site) {
    throw L.httpError(400, "Invalid content.");
  }
  const text = PREFIX + JSON.stringify(content, null, 2) + ";\n";
  if (/data:image\//.test(text)) throw L.httpError(400, "Images must be uploaded before publishing.");

  const images = Array.isArray(body.images) ? body.images : [];
  const files = [{ path: "content.js", content: text }];
  images.forEach((img) => {
    if (!/^images\/uploads\/[a-f0-9]{16}\.(jpg|png|webp|gif)$/.test(img.path) || !/^[a-f0-9]{40}$/.test(img.sha)) {
      throw L.httpError(400, "Invalid image.");
    }
    files.push({ path: img.path, sha: img.sha });
  });

  const commit = await L.commitFiles(files, "Update website content (by " + user.username + ")");
  return L.send(res, 200, { ok: true, commit });
});
