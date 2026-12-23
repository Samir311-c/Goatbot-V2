
// RY_AVATAR_EFFECT: Messenger avatar effect asol-e animated transparent
// 400x400 image attachment, app nije banay. Bot-e same vabe compose kori.
const RY_COLORS = { avatar_love: "#ff2e7e", avatar_anger: "#e62117", avatar_laugh: "#ff7a00", avatar_cry: "#1877f2" };
async function ryAvatarGif(effect, text) {
	const { createCanvas, loadImage } = require("canvas");
	const GIFEncoder = require("gif-encoder-2");
	const axios = require("axios");
	const { Readable } = require("stream");
	const res = await axios.get("https://ry-avatar-laugh.vercel.app/avatar.png", { responseType: "arraybuffer" });
	const img = await loadImage(Buffer.from(res.data));
	const S = 400, frames = 12;
	const canvas = createCanvas(S, S);
	const ctx = canvas.getContext("2d");
	const enc = new GIFEncoder(S, S, "octree", true);
	enc.setDelay(90); enc.setRepeat(0); enc.setTransparent(0x000000);
	enc.start();
	const words = String(text || " ").split(/\s+/);
	const lines = []; let line = "";
	for (const w of words) { if ((line + " " + w).trim().length > 16) { lines.push(line.trim()); line = w; } else line += " " + w; }
	if (line.trim()) lines.push(line.trim());
	const shown = lines.slice(0, 3);
	for (let f = 0; f < frames; f++) {
		ctx.clearRect(0, 0, S, S);
		const bounce = Math.abs(Math.sin((f / frames) * Math.PI * 2)) * 26;
		const iw = 310, ih = iw * (img.height / img.width || 1);
		ctx.drawImage(img, (S - iw) / 2, bounce, iw, Math.min(ih, 300));
		const bh = 64 + shown.length * 34, by = S - bh - 12;
		ctx.fillStyle = RY_COLORS[effect] || "#e62117";
		ctx.beginPath(); ctx.roundRect(28, by, S - 56, bh, 34); ctx.fill();
		ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
		ctx.font = "bold 30px sans-serif";
		shown.forEach((l, i) => ctx.fillText(l, S / 2, by + 46 + i * 34, S - 90));
		enc.addFrame(ctx);
	}
	enc.finish();
	const buf = enc.out.getData();
	const stream = Readable.from(buf);
	stream.path = "avatar-effect.gif";
	return stream;
}

const effectNames = [
	"love", "gift_wrap", "celebration", "fire", "halloween",
	"nom_nom_dash", "new_years", "valentines_day", "anti_valentines",
	"avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"
];

async function sendEffect({ api, event, message, effect, body, getLang }) {
	const isAvatar = effect.startsWith("avatar_");
	api.setMessageReaction("⏳", event.messageID, () => { }, true);
	try {
		if (isAvatar) {
				const gif = await ryAvatarGif(effect, body || " ");
				await api.sendMessage({ body: "", attachment: gif, effect }, event.threadID);
			} else {
				await message.reply({ body: body || " ", effect });
			}
		api.setMessageReaction("✅", event.messageID, () => { }, true);
	}
	catch (err) {
		api.setMessageReaction("❌", event.messageID, () => { }, true);
		return message.reply(getLang("error", err.message || JSON.stringify(err)));
	}
}

module.exports = {
	config: {
		name: "alleffect",
		version: "1.1",
		author: "Neoaz 🐊",
		countDown: 5,
		role: 0,
		description: {
			en: "Send a message with a Messenger effect (works in all chats, no prefix needed)"
		},
		category: "fun",
		guide: {
			en: "   {pn} <effect> <message>"
				+ "\n   {pn} list: show all available effects"
				+ "\n   Example: {pn} fire hello"
				+ "\n   No prefix: fire hello"
		}
	},

	langs: {
		en: {
			list: "Available effects:\n%1",
			missingText: "Please enter the message to send with the effect",
			unknownEffect: "Unknown effect \"%1\", use {pn} list to view available effects",
			error: "An error occurred: %1"
		}
	},

	// Command mode: {prefix}alleffect <effect> <message>
	onStart: async function ({ api, args, event, message, getLang }) {
		if (!args[0] || args[0] == "list")
			return message.reply(getLang("list", effectNames.join(", ")));

		const effect = args[0].toLowerCase();
		if (!effectNames.includes(effect))
			return message.reply(getLang("unknownEffect", effect));

		const isAvatar = effect.startsWith("avatar_");
		const body = args.slice(1).join(" ");
		if (!body && !isAvatar)
			return message.reply(getLang("missingText"));

		return sendEffect({ api, event, message, effect, body, getLang });
	},

	// Chat mode: works in every chat when a message starts with an effect name
	onChat: async function ({ api, event, message, getLang }) {
		if (!event.body) return;
		if (event.senderID == api.getCurrentUserID()) return;

		const parts = event.body.trim().split(/\s+/);
		const effect = parts[0].toLowerCase();
		if (!effectNames.includes(effect)) return;

		const isAvatar = effect.startsWith("avatar_");
		const body = parts.slice(1).join(" ");
		if (!body && !isAvatar) return;

		return sendEffect({ api, event, message, effect, body, getLang });
	}
};
