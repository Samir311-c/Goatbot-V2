const effectNames = [
	"love", "gift_wrap", "celebration", "fire", "halloween",
	"nom_nom_dash", "new_years", "valentines_day", "anti_valentines",
	"avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"
];

async function sendEffect({ api, event, message, effect, body, getLang }) {
	api.setMessageReaction("⏳", event.messageID, () => { }, true);
	try {
		await message.reply({ body: body || " ", effect });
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
