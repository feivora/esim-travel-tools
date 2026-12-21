// One-step bot setup. Run from this folder: node setup-bot.mjs
// Asks for the BotFather token without echoing it, deploys the Worker,
// stores BOT_TOKEN + a random WEBHOOK_SECRET as Worker secrets, then points
// Telegram's webhook at the Worker and sets the command menu.
// The token is never printed, logged or written to disk.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const wrangler = resolve(here, "../../node_modules/wrangler/bin/wrangler.js");
const env = { ...process.env, WRANGLER_HIDE_BANNER: "true" };

function run(args, input) {
  const r = spawnSync(process.execPath, [wrangler, ...args], { cwd: here, env, input, encoding: "utf8" });
  return { ok: r.status === 0, out: `${r.stdout || ""}${r.stderr || ""}` };
}

function askHidden(q) {
  return new Promise((done) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(q)) process.stdout.write(s); };
    rl.question(q, (a) => { rl.close(); process.stdout.write("\n"); done(a.trim()); });
  });
}

const who = run(["whoami"]);
if (!who.ok || /not authenticated/i.test(who.out)) {
  console.log("先登录 Cloudflare：浏览器会弹出来，点 Allow。");
  const login = spawnSync(process.execPath, [wrangler, "login"], { cwd: here, env, stdio: "inherit" });
  if (login.status !== 0) { console.log("登录没成功，停下。"); process.exit(1); }
}

const token = await askHidden("把 BotFather 给的令牌粘贴进来（不会显示），回车：");
if (!/^\d+:[\w-]{30,}$/.test(token)) { console.log("这不像机器人令牌，停下。"); process.exit(1); }

const me = await fetch(`https://api.telegram.org/bot${token}/getMe`).then((r) => r.json()).catch(() => null);
if (!me?.ok) { console.log("Telegram 不认这个令牌，停下。"); process.exit(1); }
console.log(`机器人：@${me.result.username}`);

const dep = run(["deploy"]);
const url = dep.out.match(/https:\/\/[\w.-]+\.workers\.dev/)?.[0];
if (!dep.ok || !url) { console.log("部署失败：\n" + dep.out.replace(token, "***")); process.exit(1); }
console.log(`部署好了：${url}`);

const secret = randomBytes(24).toString("hex");
for (const [name, val] of [["BOT_TOKEN", token], ["WEBHOOK_SECRET", secret]]) {
  const r = run(["secret", "put", name], val);
  if (!r.ok) { console.log(`存 ${name} 失败：\n` + r.out.replace(token, "***")); process.exit(1); }
}

const api = (m, body) => fetch(`https://api.telegram.org/bot${token}/${m}`, {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
}).then((r) => r.json());

const hook = await api("setWebhook", { url: `${url}/`, secret_token: secret, allowed_updates: ["message"] });
if (!hook.ok) { console.log("接 Telegram 失败：" + hook.description); process.exit(1); }
await api("setMyCommands", { commands: [
  { command: "data", description: "How much data for my trip / 要多少流量" },
  { command: "phone", description: "Does my iPhone support eSIM / 手机能不能用" },
  { command: "esim", description: "eSIM plans for a country / 某国套餐" },
  { command: "help", description: "Help / 帮助" },
] });
console.log(`全部好了。去 Telegram 找 @${me.result.username} 发 /help 试试。`);
