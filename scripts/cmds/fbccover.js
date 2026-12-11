const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");

const COLOR_THEMES = {
  white: {
    bgTop: "#f8fafc",
    bgBottom: "#e2e8f0",
    accent: "#2563eb",
    accentSoft: "rgba(37, 99, 235, 0.14)",
    cardBg: "rgba(255, 255, 255, 0.92)",
    textPrimary: "#0f172a",
    textSecondary: "#334155",
    border: "#cbd5e1"
  },
  red: {
    bgTop: "#7f1d1d",
    bgBottom: "#dc2626",
    accent: "#fca5a5",
    accentSoft: "rgba(252, 165, 165, 0.18)",
    cardBg: "rgba(15, 23, 42, 0.72)",
    textPrimary: "#ffffff",
    textSecondary: "#fee2e2",
    border: "rgba(254, 202, 202, 0.35)"
  },
  blue: {
    bgTop: "#1e3a8a",
    bgBottom: "#2563eb",
    accent: "#93c5fd",
    accentSoft: "rgba(147, 197, 253, 0.18)",
    cardBg: "rgba(15, 23, 42, 0.72)",
    textPrimary: "#ffffff",
    textSecondary: "#dbeafe",
    border: "rgba(191, 219, 254, 0.35)"
  },
  green: {
    bgTop: "#14532d",
    bgBottom: "#16a34a",
    accent: "#86efac",
    accentSoft: "rgba(134, 239, 172, 0.18)",
    cardBg: "rgba(15, 23, 42, 0.72)",
    textPrimary: "#ffffff",
    textSecondary: "#dcfce7",
    border: "rgba(187, 247, 208, 0.35)"
  },
  black: {
    bgTop: "#090d16",
    bgBottom: "#1e293b",
    accent: "#38bdf8",
    accentSoft: "rgba(56, 189, 248, 0.16)",
    cardBg: "rgba(17, 24, 39, 0.85)",
    textPrimary: "#f8fafc",
    textSecondary: "#cbd5e1",
    border: "rgba(148, 163, 184, 0.3)"
  },
  orange: {
    bgTop: "#7c2d12",
    bgBottom: "#ea580c",
    accent: "#fdba74",
    accentSoft: "rgba(253, 186, 116, 0.18)",
    cardBg: "rgba(15, 23, 42, 0.72)",
    textPrimary: "#ffffff",
    textSecondary: "#ffedd5",
    border: "rgba(254, 215, 170, 0.35)"
  },
  purple: {
    bgTop: "#4c1d95",
    bgBottom: "#7c3aed",
    accent: "#d8b4fe",
    accentSoft: "rgba(216, 180, 254, 0.18)",
    cardBg: "rgba(15, 23, 42, 0.72)",
    textPrimary: "#ffffff",
    textSecondary: "#f3e8ff",
    border: "rgba(233, 213, 255, 0.35)"
  },
  pink: {
    bgTop: "#831843",
    bgBottom: "#db2777",
    accent: "#f9a8d4",
    accentSoft: "rgba(249, 168, 212, 0.18)",
    cardBg: "rgba(15, 23, 42, 0.72)",
    textPrimary: "#ffffff",
    textSecondary: "#fce7f3",
    border: "rgba(251, 207, 232, 0.35)"
  },
  yellow: {
    bgTop: "#713f12",
    bgBottom: "#eab308",
    accent: "#fde047",
    accentSoft: "rgba(253, 224, 71, 0.2)",
    cardBg: "rgba(15, 23, 42, 0.78)",
    textPrimary: "#ffffff",
    textSecondary: "#fef9c3",
    border: "rgba(254, 240, 138, 0.35)"
  },
  cyan: {
    bgTop: "#164e63",
    bgBottom: "#0891b2",
    accent: "#67e8f9",
    accentSoft: "rgba(103, 232, 249, 0.18)",
    cardBg: "rgba(15, 23, 42, 0.72)",
    textPrimary: "#ffffff",
    textSecondary: "#cffafe",
    border: "rgba(165, 243, 252, 0.35)"
  }
};

function drawRoundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth, startSize, minSize, fontWeight = "bold") {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${fontWeight} ${size}px Sans`;
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 2;
  }
  return minSize;
}

function drawBackground(ctx, width, height, theme, style) {
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.fillStyle = theme.accentSoft;

  if (style === "v1") {
    ctx.beginPath();
    ctx.arc(width * 0.86, height * 0.18, 220, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(width * 0.12, height * 0.92, 160, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === "v2") {
    ctx.beginPath();
    ctx.moveTo(width * 0.45, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, height);
    ctx.lineTo(width * 0.25, height);
    ctx.closePath();
    ctx.fill();
  } else {
    for (let i = 0; i < 5; i++) {
      drawRoundRect(ctx, -80 + i * 210, height - 95 - i * 28, 170, 260, 24);
      ctx.fill();
    }
  }
  ctx.restore();
}

async function resolveAvatarImage(uid, usersData) {
  const sources = [];

  if (usersData && typeof usersData.getAvatarUrl === "function") {
    try {
      const url = await usersData.getAvatarUrl(uid);
      if (url) sources.push(url);
    } catch {}
  }

  sources.push(
    `https://graph.facebook.com/${uid}/picture?height=1500&width=1500&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`
  );

  for (const src of sources) {
    try {
      const res = await axios.get(src, {
        responseType: "arraybuffer",
        timeout: 15000
      });
      const buf = Buffer.from(res.data);
      if (buf.length > 0) {
        return await loadImage(buf);
      }
    } catch {}
  }

  return null;
}

async function drawCircularAvatar(ctx, avatarImg, x, y, radius, borderColor, fallbackLabel = "FB") {
  ctx.save();

  // Outer accent ring and subtle glow ring
  ctx.beginPath();
  ctx.arc(x, y, radius + 7, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
  ctx.fillStyle = borderColor;
  ctx.fill();

  // Circular clip strictly for the profile picture
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatarImg) {
    const size = radius * 2;
    const scale = Math.max(size / avatarImg.width, size / avatarImg.height);
    const drawW = avatarImg.width * scale;
    const drawH = avatarImg.height * scale;
    const drawX = x - drawW / 2;
    const drawY = y - drawH / 2;
    ctx.drawImage(avatarImg, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = "#334155";
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.round(radius * 0.72)}px Sans`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fallbackLabel, x, y);
  }

  ctx.restore();
  ctx.restore();
}

function drawContactList(ctx, items, startX, startY, lineHeight, color, accentColor) {
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  let currentY = startY;

  for (const item of items) {
    if (!item.value) continue;
    ctx.fillStyle = accentColor;
    ctx.font = "bold 18px Sans";
    ctx.fillText(`${item.label}:`, startX, currentY);

    ctx.fillStyle = color;
    ctx.font = "20px Sans";
    const labelWidth = ctx.measureText(`${item.label}: `).width;
    ctx.fillText(item.value, startX + labelWidth + 6, currentY);
    currentY += lineHeight;
  }
  ctx.restore();
}

async function renderCover(ctx, width, height, data, theme, style) {
  drawBackground(ctx, width, height, theme, style);

  const contacts = [
    { label: "Address", value: data.address },
    { label: "Email", value: data.email },
    { label: "Phone", value: data.phone }
  ];

  const initials = (data.name || "FB")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "FB";

  if (style === "v1") {
    drawRoundRect(ctx, 48, 42, width - 96, height - 84, 28);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.border;
    ctx.stroke();

    await drawCircularAvatar(ctx, data.avatarImg, 175, height / 2, 82, theme.accent, initials);

    const textX = 300;
    const maxTextWidth = width - textX - 80;

    const nameSize = fitText(ctx, data.name, maxTextWidth, 50, 28, "bold");
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `bold ${nameSize}px Sans`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(data.name, textX, 82);

    ctx.fillStyle = theme.accent;
    ctx.font = "bold 24px Sans";
    ctx.fillText(data.title, textX, 145);

    drawContactList(ctx, contacts, textX, 205, 34, theme.textSecondary, theme.accent);
  } else if (style === "v2") {
    await drawCircularAvatar(ctx, data.avatarImg, width - 175, height / 2, 92, theme.accent, initials);

    drawRoundRect(ctx, 48, 46, width - 340, height - 92, 24);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.border;
    ctx.stroke();

    const textX = 84;
    const maxTextWidth = width - 410;

    const nameSize = fitText(ctx, data.name, maxTextWidth, 48, 28, "bold");
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `bold ${nameSize}px Sans`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(data.name, textX, 76);

    ctx.fillStyle = theme.accent;
    ctx.font = "bold 23px Sans";
    ctx.fillText(data.title, textX, 136);

    drawContactList(ctx, contacts, textX, 194, 34, theme.textSecondary, theme.accent);
  } else {
    drawRoundRect(ctx, 56, 34, width - 112, height - 68, 26);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.border;
    ctx.stroke();

    await drawCircularAvatar(ctx, data.avatarImg, width / 2, 102, 56, theme.accent, initials);

    const nameSize = fitText(ctx, data.name, width - 160, 44, 26, "bold");
    ctx.fillStyle = theme.textPrimary;
    ctx.font = `bold ${nameSize}px Sans`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(data.name, width / 2, 172);

    ctx.fillStyle = theme.accent;
    ctx.font = "bold 22px Sans";
    ctx.fillText(data.title, width / 2, 224);

    const visibleContacts = contacts.filter((c) => c.value).map((c) => `${c.label}: ${c.value}`);
    if (visibleContacts.length > 0) {
      const line = visibleContacts.join("   |   ");
      ctx.fillStyle = theme.textSecondary;
      ctx.font = "18px Sans";
      ctx.fillText(line, width / 2, 276);
    }
  }
}

async function resolveTargetUid(api, event, args) {
  if (event.type === "message_reply" && event.messageReply?.senderID) {
    return String(event.messageReply.senderID);
  }

  if (event.mentions && Object.keys(event.mentions).length > 0) {
    return String(Object.keys(event.mentions)[0]);
  }

  const fbUrlMatch = args.join(" ").match(/https?:\/\/(?:www\.|m\.|mbasic\.)?facebook\.com\/\S+/i);
  if (fbUrlMatch && api && typeof api.getUID === "function") {
    try {
      const uid = await api.getUID(fbUrlMatch[0]);
      if (uid) return String(uid);
    } catch {}
  }

  const numericArg = args.find((token) => /^\d{5,20}$/.test(token));
  if (numericArg) {
    return numericArg;
  }

  return String(event.senderID);
}

module.exports = {
  config: {
    name: "fbcover",
    aliases: ["cover"],
    version: "1.2",
    author: "JABED",
    countDown: 5,
    role: 0,
    description: {
      en: "Generate stylish Facebook cover photo with circular profile picture",
      bn: "বৃত্তাকার প্রোফাইল ছবি সহ স্টাইলিশ ফেসবুক কভার ফটো তৈরি করুন"
    },
    category: "tools",
    guide: {
      en: "{pn} v1/v2/v3 - name - title - address - email - phone - color [@mention / reply / UID / fb link]\n   Example: {pn} v1 - Alex Rivera - Developer - New York - alex@example.com - +123456789 - blue @Alex",
      bn: "{pn} v1/v2/v3 - name - title - address - email - phone - color [@mention / reply / UID / fb link]\n   Example: {pn} v1 - Alex Rivera - Developer - New York - alex@example.com - +123456789 - blue"
    }
  },

  langs: {
    en: {
      missingArgs: "Please provide cover details.\nUsage: %1",
      invalidStyle: "Invalid style '%1'. Choose one of: v1, v2, v3.",
      invalidColor: "Invalid color '%1'. Available colors: %2",
      missingNameTitle: "Please provide at least a name and title.\nUsage: %1",
      generated: "Stylish Facebook cover (%1) generated with circular profile photo for %2.",
      error: "Failed to generate the Facebook cover photo. Please try again later."
    },
    bn: {
      missingArgs: "অনুগ্রহ করে কভারের তথ্য দিন।\nব্যবহার: %1",
      invalidStyle: "ভুল স্টাইল '%1'। v1, v2, অথবা v3 ব্যবহার করুন।",
      invalidColor: "ভুল রঙ '%1'। উপলব্ধ রঙসমূহ: %2",
      missingNameTitle: "অনুগ্রহ করে অন্তত নাম এবং টাইটেল দিন।\nব্যবহার: %1",
      generated: "%2 এর জন্য বৃত্তাকার প্রোফাইল ছবি সহ ফেসবুক কভার (%1) তৈরি করা হয়েছে।",
      error: "ফেসবুক কভার ফটো তৈরি করতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।"
    }
  },

  onStart: async function ({ api, event, args, message, usersData, getLang, commandName }) {
    const prefix = global.GoatBot?.config?.prefix || "/";
    const usageText = `${prefix}${commandName} v1/v2/v3 - name - title - address - email - phone - color`;

    if (!args || args.length === 0) {
      return message.reply(getLang("missingArgs", usageText));
    }

    const parts = args.join(" ").split("-").map((p) => p.trim());
    const style = (parts[0] || "").toLowerCase();
    const name = parts[1] || "";
    const title = parts[2] || "";
    const address = parts[3] || "";
    const email = parts[4] || "";
    const phone = parts[5] || "";
    const rawColor = (parts[6] || "blue").split(/\s+/)[0].toLowerCase();

    if (!["v1", "v2", "v3"].includes(style)) {
      return message.reply(getLang("invalidStyle", style || "none"));
    }

    if (!name || !title) {
      return message.reply(getLang("missingNameTitle", usageText));
    }

    const theme = COLOR_THEMES[rawColor];
    if (!theme) {
      return message.reply(getLang("invalidColor", rawColor, Object.keys(COLOR_THEMES).join(", ")));
    }

    const cacheDir = path.join(__dirname, "cache");
    const filePath = path.join(
      cacheDir,
      `fbcover_${event.senderID}_${Date.now()}_${global.utils.randomString(6)}.png`
    );

    try {
      await fs.ensureDir(cacheDir);

      const targetUid = await resolveTargetUid(api, event, args);
      const avatarImg = await resolveAvatarImage(targetUid, usersData);

      const width = 820;
      const height = 360;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      await renderCover(
        ctx,
        width,
        height,
        { name, title, address, email, phone, avatarImg },
        theme,
        style
      );

      const buffer = canvas.toBuffer("image/png");
      await fs.writeFile(filePath, buffer);

      await message.reply({
        body: getLang("generated", style, name),
        attachment: fs.createReadStream(filePath)
      });
    } catch (err) {
      await message.reply(getLang("error"));
    } finally {
      if (await fs.pathExists(filePath)) {
        await fs.remove(filePath).catch(() => {});
      }
    }
  }
};
