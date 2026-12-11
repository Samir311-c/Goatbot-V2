"use strict";

const { config } = global.GoatBot;
const { writeFileSync } = require("fs-extra");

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

// Send message with random avatar effect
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

module.exports = {
    config: {
        name: "dev",
        aliases: ["developer"],
        version: "2.0",
        author: "MahMUD",
        countDown: 5,
        role: 3,
        description: {
            bn: "বোট ডেভেলপার যোগ, অপসারণ বা তালিকা দেখুন",
            en: "Add, remove, or list bot developers",
            vi: "Thêm, xóa, liệt kê người phát triển bot"
        },
        category: "owner",
        guide: {
            bn: "   {pn} add [ID | @tag]: ডেভেলপার যোগ করতে\n   {pn} remove [ID | @tag]: ডেভেলপার সরাতে\n   {pn} list: ডেভেলপার তালিকা দেখতে",
            en: "   {pn} add [ID | @tag]: Add developer role\n   {pn} remove [ID | @tag]: Remove developer role\n   {pn} list: List all developers"
        }
    },

    langs: {
        bn: {
            added: "✅ | সফলভাবে %1 জনকে ডেভেলপার রোল দেওয়া হয়েছে:\n%2",
            already: "\n⚠️ | %1 জন আগে থেকেই ডেভেলপার তালিকায় ছিল:\n%2",
            missingAdd: "⚠️ | ডেভেলপার করতে আইডি দিন অথবা কাউকে ট্যাগ করুন!",
            removed: "✅ | সফলভাবে %1 জনের ডেভেলপার রোল সরানো হয়েছে:\n%2",
            notIn: "⚠️ | %1 জন ডেভেলপার তালিকায় ছিল না:\n%2",
            missingRemove: "⚠️ | ডেভেলপার সরাতে আইডি দিন অথবা কাউকে ট্যাগ করুন!",
            list: "💻 | বোট ডেভেলপার তালিকা:\n\n%1",
            empty: "⚠️ | ডেভেলপার তালিকা খালি!"
        },

        en: {
            added: "✅ | Added developer role for %1 users:\n%2",
            already: "\n⚠️ | %1 users already have developer role:\n%2",
            missingAdd: "⚠️ | Please enter an ID or tag a user to add developer role.",
            removed: "✅ | Removed developer role of %1 users:\n%2",
            notIn: "⚠️ | %1 users don't have developer role:\n%2",
            missingRemove: "⚠️ | Please enter an ID or tag a user to remove developer role.",
            list: "💻 | List of developers:\n\n%1",
            empty: "⚠️ | Developer list is empty!"
        }
    },

    onStart: async function ({
        api,
        message,
        args,
        usersData,
        event,
        getLang
    }) {
        const action = args[0]?.toLowerCase();
        const { threadID, messageID } = event;

        if (!config.devUser)
            config.devUser = [];

        // Get user IDs from mentions, reply, or arguments
        const getUIDs = () => {
            const mentions = Object.keys(event.mentions || {});

            if (mentions.length > 0)
                return [...new Set(mentions)];

            if (event.messageReply)
                return [event.messageReply.senderID];

            return [...new Set(
                args.slice(1).filter(arg => /^\d+$/.test(arg))
            )];
        };

        // Save configuration
        const saveConfig = () => {
            writeFileSync(
                global.client.dirConfig,
                JSON.stringify(config, null, 2)
            );
        };

        // Get user names
        const getUserNames = async (uids) => {
            return Promise.all(
                uids.map(async uid => {
                    let name = uid;

                    try {
                        name = await usersData.getName(uid);
                    } catch (e) {}

                    return { uid, name };
                })
            );
        };

        switch (action) {

            // ADD DEVELOPERS
            case "add": {
                const uids = getUIDs();

                if (uids.length === 0)
                    return sendFx(message, getLang("missingAdd"));

                const added = [];
                const already = [];

                for (const uid of uids) {
                    if (config.devUser.includes(uid)) {
                        already.push(uid);
                    } else {
                        config.devUser.push(uid);
                        added.push(uid);
                    }
                }

                saveConfig();

                const names = await getUserNames(uids);

                const format = ids => names
                    .filter(user => ids.includes(user.uid))
                    .map(({ uid, name }) => `• ${name} (${uid})`)
                    .join("\n");

                const response =
                    (added.length
                        ? getLang("added", added.length, format(added))
                        : "") +
                    (already.length
                        ? getLang("already", already.length, format(already))
                        : "");

                return sendFx(message, response);
            }

            // REMOVE DEVELOPERS
            case "remove": {
                const uids = getUIDs();

                if (uids.length === 0)
                    return sendFx(message, getLang("missingRemove"));

                const removed = [];
                const notIn = [];

                for (const uid of uids) {
                    const index = config.devUser.indexOf(uid);

                    if (index !== -1) {
                        config.devUser.splice(index, 1);
                        removed.push(uid);
                    } else {
                        notIn.push(uid);
                    }
                }

                saveConfig();

                const names = await getUserNames(uids);

                const format = ids => names
                    .filter(user => ids.includes(user.uid))
                    .map(({ uid, name }) => `• ${name} (${uid})`)
                    .join("\n");

                const response =
                    (removed.length
                        ? getLang("removed", removed.length, format(removed))
                        : "") +
                    (notIn.length
                        ? getLang("notIn", notIn.length, format(notIn))
                        : "");

                return sendFx(message, response);
            }

            // LIST DEVELOPERS
            case "list": {
                if (config.devUser.length === 0)
                    return sendFx(message, getLang("empty"));

                const names = await getUserNames(config.devUser);

                const list = names
                    .map(({ uid, name }) =>
                        `• ${name}\n  └ ID: ${uid}`
                    )
                    .join("\n\n");

                return sendFx(message, getLang("list", list));
            }

            // INVALID COMMAND
            default:
                return message.SyntaxError();
        }
    }
};
