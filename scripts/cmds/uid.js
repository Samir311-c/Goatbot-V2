"use strict";

const { findUid } = global.utils;

const regExCheckURL = /^(http|https):\/\/[^ "]+$/;

const avatarEffects = [
	"avatar_love",
	"avatar_anger",
	"avatar_laugh",
	"avatar_cry"
];

// Generate random avatar effect
const withEffect = (body) => ({
	body: String(body),
	effect: avatarEffects[
		Math.floor(Math.random() * avatarEffects.length)
	]
});

// Send message with effect, fallback to normal message
const sendFx = async (message, body) => {
	try {
		return await message.reply(withEffect(body));
	}
	catch (e) {
		try {
			return await message.reply(String(body));
		}
		catch (e2) {
			return null;
		}
	}
};

module.exports = {
	config: {
		name: "uid",
		version: "1.4",
		author: "NTKhang + Modified",
		countDown: 5,
		role: 0,

		description: {
			vi: "Xem user id facebook của người dùng",
			en: "View Facebook user ID of users"
		},

		category: "info",

		guide: {
			vi:
				"   {pn}: xem UID của bạn"
				+ "\n   {pn} @tag: xem UID người được tag"
				+ "\n   {pn} <profile link>: xem UID từ link profile"
				+ "\n   Reply tin nhắn người khác kèm lệnh để xem UID",

			en:
				"   {pn}: view your Facebook UID"
				+ "\n   {pn} @tag: view tagged user's UID"
				+ "\n   {pn} <profile link>: view UID from profile link"
				+ "\n   Reply to someone's message with the command to view their UID"
		}
	},

	langs: {
		vi: {
			syntaxError:
				"Vui lòng tag người muốn xem UID hoặc để trống để xem UID của bạn"
		},

		en: {
			syntaxError:
				"Please tag someone to view their UID or leave it blank to view your own UID"
		}
	},

	onStart: async function ({ message, event, args, getLang }) {

		// Reply UID
		if (event.messageReply) {
			return sendFx(message, event.messageReply.senderID);
		}

		// Own UID
		if (!args[0]) {
			return sendFx(message, event.senderID);
		}

		// Profile link UID
		if (args[0].match(regExCheckURL)) {

			let msg = "";

			for (const link of args) {
				try {
					const uid = await findUid(link);
					msg += `${link} => ${uid}\n`;
				}
				catch (e) {
					msg += `${link} (ERROR) => ${e.message}\n`;
				}
			}

			return sendFx(message, msg.trim());
		}

		// Tagged users UID
		let msg = "";
		const { mentions } = event;

		for (const id in mentions) {
			msg += `${mentions[id].replace("@", "")}: ${id}\n`;
		}

		return sendFx(
			message,
			msg.trim() || getLang("syntaxError")
		);
	}
};
