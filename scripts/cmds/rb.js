Cmd install rb.js 
"use strict";

const fs = require("fs-extra");
const path = require("path");
const os = require("os");
const vm = require("vm");
const Module = require("module");

// ================= SETTINGS =================
const AUTO_RAM_MB = 0;
const AUTO_ERROR_LIMIT = 4;
const AUTO_ERROR_WINDOW = 120000;
const AUTO_COOLDOWN = 180000;
const AUTO_MAX_PER_HOUR = 4;
const CHECK_EVERY = 15000;
const REBOOT_TIMEOUT = 45000;
const RELOGIN_TIMEOUT = 30000;
const KEEP_TIMER_FILES = true;
const SKIP_FILES = ["reboot.js"];
// ============================================

const DB = path.join(__dirname, "cache", "reboot.json");
const TIMER_RX = /setInterval\s*\(|cron\.schedule|scheduleJob\s*\(|new\s+CronJob/;

// ================= AVATAR EFFECTS =================

const avatarEffects = [
    "avatar_love",
    "avatar_anger",
    "avatar_laugh",
    "avatar_cry"
];

const withEffect = (body) => ({
    body,
    effect: avatarEffects[
        Math.floor(Math.random() * avatarEffects.length)
    ]
});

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

// ================= RAM LIMIT =================

function ramLimit() {
    if (AUTO_RAM_MB > 0) return AUTO_RAM_MB;

    const files = [
        "/sys/fs/cgroup/memory.max",
        "/sys/fs/cgroup/memory/memory.limit_in_bytes"
    ];

    for (const f of files) {
        try {
            const v = Number(fs.readFileSync(f, "utf8").trim());
            const mb = v / 1048576;

            if (
                isFinite(mb) &&
                mb > 64 &&
                mb < os.totalmem() / 1048576
            ) {
                return Math.round(mb * 0.8);
            }
        } catch (e) {}
    }

    return 1000;
}

// ================= STATE =================

const S = global.__rebootState || (
    global.__rebootState = {
        busy: false,
        errors: [],
        lastAuto: 0,
        autoLog: [],
        ctx: null,
        timer: null,
        hooked: false
    }
);

// ================= HELPERS =================

function readDB() {
    const def = {
        auto: false,
        threadID: null,
        count: 0,
        last: null,
        reason: null
    };

    try {
        return Object.assign(def, fs.readJsonSync(DB));
    } catch (e) {
        return def;
    }
}

function writeDB(d) {
    try {
        fs.ensureDirSync(path.dirname(DB));

        const tmp = DB + ".tmp";

        fs.writeJsonSync(tmp, d);
        fs.moveSync(tmp, DB, { overwrite: true });
    } catch (e) {}
}

function fmt(sec) {
    sec = Math.floor(sec);

    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;

    return (
        (d ? d + "d " : "") +
        h + "h " +
        m + "m " +
        s + "s"
    );
}

function withTimeout(promise, ms, label) {
    let t;

    const timeout = new Promise((_, rej) => {
        t = setTimeout(
            () => rej(new Error(label + " timed out")),
            ms
        );
    });

    return Promise.race([promise, timeout])
        .finally(() => clearTimeout(t));
}

const fallbackLang = k => k;

function syntaxError(file) {
    try {
        const src = fs.readFileSync(file, "utf8");

        new vm.Script(Module.wrap(src), {
            filename: file
        });

        return null;
    } catch (e) {
        return String(e && e.message ? e.message : e)
            .split("\n")[0]
            .slice(0, 80);
    }
}

function listFiles() {
    const out = [];

    for (const folder of ["cmds", "events"]) {
        const dir = path.join(
            process.cwd(),
            "scripts",
            folder
        );

        if (!fs.existsSync(dir)) continue;

        for (const f of fs.readdirSync(dir)) {
            if (
                !f.endsWith(".js") ||
                f.endsWith("eg.js") ||
                SKIP_FILES.includes(f)
            ) continue;

            out.push({
                folder,
                name: f.slice(0, -3),
                file: path.join(dir, f)
            });
        }
    }

    return out;
}

// ================= SOFT REBOOT =================

async function runReboot(opts) {
    const res = {
        ok: true,
        loaded: 0,
        kept: 0,
        broken: [],
        failed: [],
        relogin: null
    };

    const G = global.GoatBot || {};
    const U = global.utils || {};
    const c = S.ctx || {};

    const api = c.api || G.fcaApi;
    const getLang = c.getLang || fallbackLang;

    // Clear stuck states
    for (const k of ["onReply", "onReaction"]) {
        try {
            if (G[k] && typeof G[k].clear === "function") {
                G[k].clear();
            }
        } catch (e) {}
    }

    // Snapshot
    const snap = {};

    for (const k of [
        "comman
