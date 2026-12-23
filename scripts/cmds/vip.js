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
    effect: avatarEffects[Math.floor(Math.random() * avatarEffects.length)]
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

module.exports = {
    config: {
        name: "vip",
        version: "1.9",
        author: "MahMUD",
        countDown: 5,
        role: 2,
        description: {
            bn: "VIP ইউজার যোগ, অপসারণ বা তালিকা দেখুন",
            en: "Add, remove, or list VIP users"
        },
        category: "owner",
        guide: {
            bn: "{pn} add/remove/list [ID/@tag/reply]",
            en: "{pn} add/remove/list [ID/@tag/reply]"
        }
    },

    langs: {
        bn: {
            added: "🌟 | সফলভাবে %1 জনকে VIP রোল দেওয়া হয়েছে:\n%2",
            already: "\n⚠️ | %1 জন আগে থেকেই VIP ছিল:\n%2",
            missingAdd: "⚠️ | VIP করতে আইডি দিন, রিপ্লাই করুন অথবা ট্যাগ করুন!",
            removed: "🚫 | সফলভাবে %1 জনের VIP রোল সরানো হয়েছে:\n%2",
            notIn: "⚠️ | %1 জন VIP তালিকায় ছিল না:\n%2",
            list: "🌟 | VIP ইউজার তালিকা:\n\n%1",
            empty: "⚠️ | VIP তালিকা খালি!"
        },
        en: {
            added: "🌟 | Added VIP role for %1 users:\n%2",
            already: "\n⚠️ | %1 users already have VIP role:\n%2",
            missingAdd: "⚠️ | Provide ID, reply, or tag to add/remove VIP!",
            removed: "🚫 | Removed VIP role for %1 users:\n%2",
            notIn: "⚠️ | %1 users were not in VIP list:\n%2",
            list: "🌟 | VIP Users List:\n\n%1",
            empty: "⚠️ | VIP list is empty!"
        }
    },

    onStart: async function ({
        message,
        args,
        usersData,
        event,
        getLang
    }) {
        if (!Array.isArray(config.vipUser))
            config.vipUser = [];

        const action = args[0]?.toLowerCase();

        const getUids = () => {
            if (Object.keys(event.mentions || {}).length)
                return Object.keys(event.mentions);

            if (event.messageReply)
                return [String(event.messageReply.senderID)];

            return args.slice(1).filter(arg => /^\d+$/.test(arg)).map(String);
        };

        const unique = arr => [...new Set(arr)];

        const getNames = async uids => {
            return Promise.all(
                uids.map(async uid => ({
                    uid: String(uid),
                    name: await usersData.getName(uid).catch(() => "Unknown")
                }))
            );
        };

        const fmt = (list, names) => {
            const set = new Set(list.map(String));
            return names
                .filter(user => set.has(String(user.uid)))
                .map(user => `• ${user.name} (${user.uid})`)
                .join("\n");
        };

        switch (action) {
            case "add": {
                const uids = unique(getUids());

                if (!uids.length)
                    return sendFx(message, getLang("missingAdd"));

                const added = [];
                const already = [];

                for (const uid of uids) {
                    if (config.vipUser.map(String).includes(uid))
                        already.push(uid);
                    else {
                        config.vipUser.push(uid);
                        added.push(uid);
                    }
                }

                const names = await getNames(uids);

                if (global.client?.dirConfig) {
                    writeFileSync(
                        global.client.dirConfig,
                        JSON.stringify(config, null, 2)
                    );
                }

                const response =
                    (added.length
                        ? getLang("added", added.length, fmt(added, names))
                        : "") +
                    (already.length
                        ? getLang("already", already.length, fmt(already, names))
                        : "");

                return sendFx(message, response.trim());
            }

            case "remove": {
                const uids = unique(getUids());

                if (!uids.length)
                    return sendFx(message, getLang("missingAdd"));

                const removed = [];
                const notIn = [];

                for (const uid of uids) {
                    const strList = config.vipUser.map(String);
                    const index = strList.indexOf(uid);

                    if (index !== -1) {
                        config.vipUser.splice(index, 1);
                        removed.push(uid);
                    }
                    else
                        notIn.push(uid);
                }

                const names = await getNames(uids);

                if (global.client?.dirConfig) {
                    writeFileSync(
                        global.client.dirConfig,
                        JSON.stringify(config, null, 2)
                    );
                }

                const response =
                    (removed.length
                        ? getLang("removed", removed.length, fmt(removed, names))
                        : "") +
                    (notIn.length
                        ? getLang("notIn", notIn.length, fmt(notIn, names))
                        : "");

                return sendFx(message, response.trim());
            }

            case "list": {
                if (!config.vipUser.length)
                    return sendFx(message, getLang("empty"));

                const names = await getNames(config.vipUser.map(String));
                return sendFx(message, getLang("list", fmt(config.vipUser.map(String), names)));
            }

            default:
                return sendFx(message, getLang("missingAdd"));
        }
    }
};
