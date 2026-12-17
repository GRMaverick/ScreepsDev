// Uploads dist/main.js to a Screeps server.
//
// Config comes from screeps.json (git-ignored, see screeps.example.json) and can be
// overridden by environment variables:
//   SCREEPS_TOKEN, SCREEPS_HOST, SCREEPS_BRANCH, SCREEPS_USERNAME, SCREEPS_PASSWORD
//
// Usage: npm run deploy [-- <target>]   (target is a key in screeps.json, default "main")
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const targetName = process.argv[2] ?? "main";
const fileConfig = existsSync("screeps.json")
  ? JSON.parse(await readFile("screeps.json", "utf8"))[targetName] ?? {}
  : {};

const cfg = {
  host: process.env.SCREEPS_HOST ?? fileConfig.host ?? "https://screeps.com",
  branch: process.env.SCREEPS_BRANCH ?? fileConfig.branch ?? "default",
  token: process.env.SCREEPS_TOKEN ?? fileConfig.token,
  username: process.env.SCREEPS_USERNAME ?? fileConfig.username,
  password: process.env.SCREEPS_PASSWORD ?? fileConfig.password,
};

async function getToken() {
  if (cfg.token) return cfg.token;
  if (!cfg.username || !cfg.password) {
    throw new Error("No token, or username + password, configured. See screeps.example.json.");
  }
  // Private servers (screepsmod-auth) issue a token from username/password.
  const res = await fetch(`${cfg.host}/api/auth/signin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: cfg.username, password: cfg.password }),
  });
  const body = await res.json();
  if (!body.token) throw new Error(`Sign-in failed: ${JSON.stringify(body)}`);
  return body.token;
}

const code = await readFile("dist/main.js", "utf8");
const token = await getToken();
const res = await fetch(`${cfg.host}/api/user/code`, {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-Token": token, "X-Username": token },
  body: JSON.stringify({ branch: cfg.branch, modules: { main: code } }),
});
const body = await res.json().catch(() => ({}));
if (!res.ok || body.ok !== 1) {
  console.error(`Upload failed (${res.status}):`, body);
  process.exit(1);
}
console.log(`Uploaded ${(code.length / 1024).toFixed(1)} KiB to ${cfg.host} branch "${cfg.branch}".`);
