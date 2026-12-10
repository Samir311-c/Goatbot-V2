const avatarEffects = ["avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"];
const withEffect = (body) => ({
    body,
    effect: avatarEffects[Math.floor(Math.random() * avatarEffects.length)]
});

// Sends with an effect; falls back to a plain message only if the effect fails
const sendFx = async (api, body, threadID, replyTo) => {
    const attempt = (form) => new Promise((resolve, reject) => {
        api.sendMessage(form, threadID, (err, info) => err ? reject(err) : resolve(info), replyTo);
    });
    try {
        return await attempt(withEffect(body));
    } catch (e) {
        try {
            return await attempt(body);
        } catch (e2) {
            return null;
        }
    }
};

module.exports = {
  config: {
    name: "pending",
    version: "2.7",
    author: "Neoaz 🐊",
    countDown: 5,
    role: 2,
    shortDescription: { en: "Manage pending group requests" },
    longDescription: { en: "Approve or refuse groups waiting for bot permission" },
    category: "owner"
  },

  langs: {
    en: {
      invalid: "❌ Invalid selection: %1",
      refused: "🚫 %1 group request refused",
      approved: "✅ %1 group successfully approved",
      fetchFail: "❌ Unable to load pending groups",
      list: "PENDING GROUPS (%1)\n\n%2\n• Reply with number(s) to approve\n• Reply `c <number>` to cancel",
      empty: "✅ No pending groups found"
    }
  },

  onReply: async ({ api, event, Reply, getLang }) => {
    if (event.senderID != Reply.author) return;

    const input = event.body.trim();
    const { threadID, messageID } = event;
    const prefix = global.GoatBot?.config?.prefix || "/";
    const botNickname = global.GoatBot?.config?.nickNameBot || "GOAT BOT";
    let done = 0;

    if (/^(c|cancel)/i.test(input)) {
      const nums = input.replace(/^(c|cancel)/i, "").trim().split(/\s+/);

      for (const n of nums) {
        if (!Number(n) || n < 1 || n > Reply.queue.length)
          return sendFx(api, getLang("invalid", n), threadID, messageID);

        const targetThreadID = Reply.queue[n - 1].threadID;

        try {
          await api.handleMessageRequest(targetThreadID, false);
        } catch (e) {
          console.log(`Failed to decline pending request for ${targetThreadID}: `, e);
        }

        await sendFx(api, "Group Request Refused ❌", targetThreadID);

        try {
          await api.removeUserFromGroup(api.getCurrentUserID(), targetThreadID);
        } catch (e) {
          console.log(`Failed to leave group ${targetThreadID}: `, e);
        }

        done++;
      }

      return sendFx(api, getLang("refused", done), threadID, messageID);
    }

    const nums = input.split(/\s+/);
    for (const n of nums) {
      if (!Number(n) || n < 1 || n > Reply.queue.length)
        return sendFx(api, getLang("invalid", n), threadID, messageID);

      const targetThreadID = Reply.queue[n - 1].threadID;
      const botID = api.getCurrentUserID();

      try {
        await api.handleMessageRequest(targetThreadID, true);
      } catch (e) {
        console.log(`Failed to accept pending request for ${targetThreadID}: `, e);
      }

      await sendFx(
        api,
        `• Group Approved ✅\n• Prefix: ${prefix}\n• Type ${prefix}help to see all available commands.`,
        targetThreadID
      );

      try {
        await api.changeNickname(botNickname, targetThreadID, botID);
      } catch (e) {
        console.log(`Nickname set error for ${targetThreadID}: `, e);
      }

      done++;
    }

    return sendFx(api, getLang("approved", done), threadID, messageID);
  },

  onStart: async ({ api, event, getLang, commandName }) => {
    const { threadID, messageID, senderID } = event;
    let text = "";
    let i = 1;

    try {
      const other = await api.getThreadList(100, null, ["OTHER"]) || [];
      const pending = await api.getThreadList(100, null, ["PENDING"]) || [];

      const groups = [...other, ...pending].filter(
        t => t.isGroup && t.isSubscribed
      );

      if (!groups.length)
        return sendFx(api, getLang("empty"), threadID, messageID);

      for (const g of groups)
        text += `• ${i++}. ${g.name || "Unnamed Group"} → ${g.threadID}\n`;

      const info = await sendFx(api, getLang("list", groups.length, text), threadID, messageID);

      if (info?.messageID) {
        global.GoatBot.onReply.set(info.messageID, {
          commandName,
          author: senderID,
          queue: groups
        });
      }
    } catch (err) {
      return sendFx(api, getLang("fetchFail"), threadID, messageID);
    }
  }
};
