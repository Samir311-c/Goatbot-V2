Cmd install vip.js const { config } = global.GoatBot;
const { writeFileSync } = require("fs-extra");

const avatarEffects = ["avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"];
const withEffect = (body) => ({
        body,
        effect: avatarEffects[Math.floor(Math.random() * avatarEffects.length)]
});

// ইফেক্টসহ পাঠায়; ইফেক্ট পাঠাতে fail করলেই শুধু সাধারণ মেসেজ যাবে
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
                version: "1.8",
                author: "MahMUD",
                countDown: 5,
                role: 2,
                description: {
                        bn: "VIP ইউজার যোগ, অপসারণ বা তালিকা দেখুন",
                        en: "Add, remove, or list VIP users"
                },
                category: "owner",
                guide: { bn: '{pn} add/remove/list [ID/@tag]', en: '{pn} add/remove/list [ID/@tag]' }
        },

        langs: {
                bn: {
                        added: "🌟 | সফলভাবে %1 জনকে VIP রোল দেওয়া হয়েছে:\n%2",
                        already: "\n⚠️ | %1 জন আগে থেকেই VIP ছিল:\n%2",
                        missingAdd: "⚠️ | বেবি, VIP করতে আইডি দিন অথবা ট্যাগ করুন!",
                        removed: "🚫 | সফলভাবে %1 জনের VIP রোল সরানো হয়েছে:\n%2",
                        notIn: "⚠️ | %1 জন VIP তালিকায় ছিল না:\n%2",
                        list: "🌟 | VIP ইউজার তালিকা:\n\n%1"
                },
                en: {
                        added: "🌟 | Added VIP role for %1 users:\n%2",
                        already: "\n⚠️ | %1 users already have VIP role:\n%2",
                        missingAdd: "⚠️ | Provide ID or tag to add VIP!",
                        removed: "🚫 | Removed VIP role for %1 users:\n%2",
                        notIn: "⚠️ | %1 users were not in VIP list:\n%2",
                        list: "🌟 | VIP Users List:\n\n%1"
                }
        },

        onStart: async function ({ message, args, usersData, event, getLang }) {
                const action = args[0]?.toLowerCase();
                if (!config.vipUser) config.vipUser = [];

                const getUids = () =>
                        Object.keys(event.mentions).length > 0 ? Object.keys(event.mentions)
                        : event.messageReply ? [event.messageReply.senderID]
                        : args.slice(1).filter(arg => !isNaN(arg));

                const fmt = (list, names) =>
                        names.filter(u => list.includes(u.uid)).map(({ uid, name }) => `• ${name} (${uid})`).join("\n");

                switch (action) {
                        case "add": {
                                const uids = (args[1] || event.messageReply) ? getUids() : [];
                                if (!uids.length) return sendFx(message, getLang("missingAdd"));

                                const notInIds = [], inIds = [];
                                for (const uid of uids) config.vipUser.includes(uid) ? inIds.push(uid) : notInIds.push(uid);

                                config.vipUser.push(...notInIds);
                                const names = await Promise.all(uids.map(uid => usersData.getName(uid).then(name => ({ uid, name }))));
                                writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));

                                const response = (notInIds.length ? getLang("added", notInIds.length, fmt(notInIds, names)) : "")
                                        + (inIds.length ? getLang("already", inIds.length, fmt(inIds, names)) : "");
                                return sendFx(message, response);
                        }

                        case "remove": {
                                const uids = (args[1] || event.messageReply) ? getUids() : [];
                                if (!uids.length) return sendFx(message, getLang("missingAdd"));

                                const inIds = [], notInIds = [];
                                for (const uid of uids) config.vipUser.includes(uid) ? inIds.push(uid) : notInIds.push(uid);

                                for (const uid of inIds) config.vipUser.splice(config.vipUser.indexOf(uid), 1);
                                const names = await Promise.all(uids.map(uid => usersData.getName(uid).then(name => ({ uid, name }))));
                                writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));

                                const response = (inIds.length ? getLang("removed", inIds.length, fmt(inIds, names)) : "")
                                        + (notInIds.length ? getLang("notIn", notInIds.length, fmt(notInIds, names)) : "");
