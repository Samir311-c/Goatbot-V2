"use strict";

const { config } = global.GoatBot;
const { writeFileSync } = require("fs-extra");

// =============================================
// RANDOM AVATAR EFFECT SYSTEM
// =============================================

const avatarEffects = [
	"avatar_love",
	"avatar_anger",
	"avatar_laugh",
	"avatar_cry"
];

function withEffect(body) {
	return {
		body: body,
		effect: avatarEffects[
			Math.floor(Math.random() * avatarEffects.length)
		]
	};
}

async function sendFx(message, body) {
	try {
		return await message.reply(withEffect(body));
	}
	catch (error) {
		try {
			return await message.reply(body);
		}
		catch (error2) {
			return null;
		}
	}
}

// =============================================
// DEVELOPER COMMAND
// =============================================

module.exports = {
	config: {
		name: "developer",
		aliases: ["dev"],
		version: "2.1",
		author: "NeoKEX",
		countDown: 5,
		role: 4,

		description: {
			vi: "Thêm, xóa, sửa quyền developer",
			en: "Add, remove, edit developer role"
		},

		category: "owner",

		guide: {
			vi:
				"   {pn} [add | -a] <uid | @tag>: Thêm quyền developer cho người dùng" +
				"\n     {pn} [remove | -r] <uid | @tag>: Xóa quyền developer của người dùng" +
				"\n     {pn} [list | -l]: Liệt kê danh sách developers",

			en:
				"   {pn} [add | -a] <uid | @tag>: Add developer role for user" +
				"\n     {pn} [remove | -r] <uid | @tag>: Remove developer role of user" +
				"\n     {pn} [list | -l]: List all developers"
		}
	},

	// =============================================
	// LANGUAGES
	// =============================================

	langs: {
		vi: {
			added: "✓ | Đã thêm quyền developer cho %1 người dùng:\n%2",
			alreadyDev: "\n⚠ | %1 người dùng đã có quyền developer từ trước rồi:\n%2",
			missingIdAdd: "⚠ | Vui lòng nhập ID hoặc tag người dùng muốn thêm quyền developer",
			removed: "✓ | Đã xóa quyền developer của %1 người dùng:\n%2",
			notDev: "⚠ | %1 người dùng không có quyền developer:\n%2",
			missingIdRemove: "⚠ | Vui lòng nhập ID hoặc tag người dùng muốn xóa quyền developer",
			listDev: "⚙ | Danh sách developers:\n%1"
		},

		en: {
			added: "✓ | Added developer role for %1 users:\n%2",
			alreadyDev: "\n⚠ | %1 users already have developer role:\n%2",
			missingIdAdd: "⚠ | Please enter ID or tag user to add developer role",
			removed: "✓ | Removed developer role of %1 users:\n%2",
			notDev: "⚠ | %1 users don't have developer role:\n%2",
			missingIdRemove: "⚠ | Please enter ID or tag user to remove developer role",
			listDev: "⚙ | List of developers:\n%1"
		}
	},

	// =============================================
	// MAIN HANDLER
	// =============================================

	onStart: async function ({
		message,
		args,
		usersData,
		event,
		getLang
	}) {

		if (!config.devUsers)
			config.devUsers = [];

		switch (args[0]) {

			// =====================================
			// ADD DEVELOPER
			// =====================================

			case "add":
			case "-a": {

				if (!args[1])
					return sendFx(
						message,
						getLang("missingIdAdd")
					);

				let uids = [];

				if (Object.keys(event.mentions).length > 0) {
					uids = Object.keys(event.mentions);
				}
				else if (event.messageReply) {
					uids.push(event.messageReply.senderID);
				}
				else {
					uids = args.filter(arg => !isNaN(arg));
				}

				if (uids.length === 0)
					return sendFx(
						message,
						getLang("missingIdAdd")
					);

				const notDevIds = [];
				const devIds = [];

				for (const uid of uids) {
					if (config.devUsers.includes(uid))
						devIds.push(uid);
					else
						notDevIds.push(uid);
				}

				config.devUsers.push(...notDevIds);

				const getNames = await Promise.all(
					notDevIds.map(async uid => ({
						uid,
						name: await usersData.getName(uid)
					}))
				);

				writeFileSync(
					global.client.dirConfig,
					JSON.stringify(config, null, 2)
				);

				const addedMessage = notDevIds.length > 0
					? getLang(
						"added",
						notDevIds.length,
						getNames.map(
							({ uid, name }) =>
								`• ${name} (${uid})`
						).join("\n")
					)
					: "";

				const alreadyMessage = devIds.length > 0
					? getLang(
						"alreadyDev",
						devIds.length,
						devIds.map(uid => `• ${uid}`).join("\n")
					)
					: "";

				return sendFx(
					message,
					addedMessage + alreadyMessage
				);
			}

			// =====================================
			// REMOVE DEVELOPER
			// =====================================

			case "remove":
			case "-r": {

				if (!args[1])
					return sendFx(
						message,
						getLang("missingIdRemove")
					);

				let uids = [];

				if (Object.keys(event.mentions).length > 0) {
					uids = Object.keys(event.mentions);
				}
				else if (event.messageReply) {
					uids.push(event.messageReply.senderID);
				}
				else {
					uids = args.filter(arg => !isNaN(arg));
				}

				if (uids.length === 0)
					return sendFx(
						message,
						getLang("missingIdRemove")
					);

				const notDevIds = [];
				const devIds = [];

				for (const uid of uids) {
					if (config.devUsers.includes(uid))
						devIds.push(uid);
					else
						notDevIds.push(uid);
				}

				for (const uid of devIds) {
					const index = config.devUsers.indexOf(uid);

					if (index !== -1)
						config.devUsers.splice(index, 1);
				}

				const getNames = await Promise.all(
					devIds.map(async uid => ({
						uid,
						name: await usersData.getName(uid)
					}))
				);

				writeFileSync(
					global.client.dirConfig,
					JSON.stringify(config, null, 2)
				);

				const removedMessage = devIds.length > 0
					? getLang(
						"removed",
						devIds.length,
						getNames.map(
							({ uid, name }) =>
								`• ${name} (${uid})`
						).join("\n")
					)
					: "";

				const notDevMessage = notDevIds.length > 0
					? getLang(
						"notDev",
						notDevIds.length,
						notDevIds.map(uid => `• ${uid}`).join("\n")
					)
					: "";

				return sendFx(
					message,
					removedMessage + notDevMessage
				);
			}

			// =====================================
			// LIST DEVELOPERS
			// =====================================

			case "list":
			case "-l": {

				const getNames = await Promise.all(
					config.devUsers.map(async uid => ({
						uid,
						name: await usersData.getName(uid)
					}))
				);

				return sendFx(
					message,
					getLang(
						"listDev",
						getNames.length > 0
							? getNames.map(
								({ uid, name }) =>
									`• ${name} (${uid})`
							).join("\n")
							: "No developers found."
					)
				);
			}

			// =====================================
			// DEFAULT
			// =====================================

			default:
				return message.SyntaxError();
		}
	}
};
