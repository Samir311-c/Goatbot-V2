const avatarEffects = ["avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"];

const withEffect = (body) => ({
  body,
  effect: avatarEffects[Math.floor(Math.random() * avatarEffects.length)]
});

// Sends with effect; falls back to a plain message only if the effect fails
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

module.exports.config = {
  name: "daily",
  aliases: ["claim"],
  version: "1.1",
  author: "MOHAMMAD AKASH",
  countDown: 5,
  role: 0,
  shortDescription: "Claim daily reward",
  category: "economy"
};

module.exports.onStart = async function ({ message, event, usersData }) {
  const { senderID } = event;

  const cooldown = 24 * 60 * 60 * 1000; // 24h
  const reward = Math.floor(Math.random() * 5000) + 1000;

  const userData = await usersData.get(senderID);
  if (!userData.data) userData.data = {};

  const lastClaim = userData.data.lastDaily || 0;
  const now = Date.now();

  if (now - lastClaim < cooldown) {
    const remaining = cooldown - (now - lastClaim);
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));

    return sendFx(
      message,
      `⏳ You already claimed your daily reward!\n🕒 Come back after ${hours}h ${minutes}m`
    );
  }

  const currentMoney = userData.data.money || 0;
  const newBalance = currentMoney + reward;

  await usersData.set(senderID, {
    data: {
      ...userData.data,
      money: newBalance,
      lastDaily: now
    }
  });

  return sendFx(
    message,
    `🎁 Daily Reward Claimed!\n\n💵 Reward: ${reward}$\n🏦 New Balance: ${newBalance}$`
  );
};
