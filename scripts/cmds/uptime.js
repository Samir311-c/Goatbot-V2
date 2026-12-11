const os = require("os");

// ---------- Avatar effect helpers ----------
const avatarEffects = ["avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"];
const withEffect = (body) => ({
  body,
  effect: avatarEffects[Math.floor(Math.random() * avatarEffects.length)]
});

// Sends with effect; falls back to a plain message if the effect fails
const sendFx = async (message, body) => {
  try {
    return await message.reply(withEffect(body));
  } catch (e) {
    try {
      return await message.reply(body);
    } catch (e2) {
      return null;
    }
  }
};

// ---------- Look helpers ----------
const bar = (percent, size = 12) => {
  const filled = Math.round((percent / 100) * size);
  return "█".repeat(filled) + "░".repeat(size - filled);
};

const statusIcon = (p) => (p < 60 ? "🟢" : p < 85 ? "🟡" : "🔴");

const formatUptime = (sec) => {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return `${d}d ${h}h ${m}m ${s}s`;
};

module.exports = {
  config: {
    name: "uptime",
    aliases: ["up", "upt", "status"],
    version: "3.0",
    author: "xnil6x",
    role: 0,
    shortDescription: "Show bot uptime & system stats",
    longDescription: "Stylish uptime card with RAM/CPU bars, ping, prefix, threads and commands.",
    category: "system",
    guide: "{pn}"
  },

  onStart: async function ({ message, threadsData }) {
    const start = Date.now();

    // Uptime
    const uptimeString = formatUptime(process.uptime());

    // System info
    const cpus = os.cpus();
    const cpu = (cpus[0] && cpus[0].model ? cpus[0].model : "Unknown").replace(/\s+/g, " ").trim();
    const cores = cpus.length;
    const load = os.loadavg()[0];
    const cpuPercent = Math.min(100, Math.round((load / cores) * 100)) || 0;

    // RAM (system)
    const totalMem = os.totalmem() / 1024 / 1024;
    const usedMem = totalMem - os.freemem() / 1024 / 1024;
    const ramPercent = Math.round((usedMem / totalMem) * 100);

    // RAM (bot process)
    const botMem = process.memoryUsage().rss / 1024 / 1024;

    // Bot info (safe fallbacks so it never crashes)
    const gb = global.GoatBot || {};
    const prefix = (gb.config && gb.config.PREFIX) || "/";
    const totalCommands = gb.commands ? gb.commands.size : "N/A";

    let totalThreads = "N/A";
    try {
      totalThreads = (await threadsData.getAll()).length;
    } catch (e) {}

    const ping = Date.now() - start;

    const body =
`╭━━━━━━━━━━━━━━━━━━━━━━━╮
   🐐  𝗚𝗢𝗔𝗧𝗕𝗢𝗧  𝗦𝗧𝗔𝗧𝗨𝗦
╰━━━━━━━━━━━━━━━━━━━━━━━╯

⏳ 𝗨𝗽𝘁𝗶𝗺𝗲
   ➤ ${uptimeString}

┏━━━━━ 💻 𝗦𝗬𝗦𝗧𝗘𝗠 ━━━━━┓
┃ ⚙️ CPU    : ${cpu}
┃ 🧵 Cores  : ${cores}
┃ ${statusIcon(cpuPercent)} Load   : ${bar(cpuPercent)} ${cpuPercent}%
┃ ${statusIcon(ramPercent)} RAM    : ${bar(ramPercent)} ${ramPercent}%
┃ 📊 Used   : ${usedMem.toFixed(0)} / ${totalMem.toFixed(0)} MB
┃ 🤖 Bot    : ${botMem.toFixed(1)} MB
┃ 🖥️ OS     : ${os.platform()} (${os.arch()})
┃ 🏷️ Host   : ${os.hostname()}
┗━━━━━━━━━━━━━━━━━━━━┛

┏━━━━━ 🤖 𝗕𝗢𝗧 ━━━━━┓
┃ 🪄 Prefix   : ${prefix}
┃ 🧩 Commands : ${totalCommands}
┃ 🔢 Threads  : ${totalThreads}
┃ 🧪 Node.js  : ${process.version}
┃ 📶 Ping     : ${ping}ms
┗━━━━━━━━━━━━━━━━┛

👑 𝗗𝗲𝘃𝗲𝗹𝗼𝗽𝗲𝗿 : Ry Samir
✨ 𝗣𝗼𝘄𝗲𝗿𝗲𝗱 𝗯𝘆 𝗚𝗼𝗮𝘁𝗕𝗼𝘁`;

    return sendFx(message, body);
  }
};
