"use strict";
/* ws3-fca effect patch — author: Ry Samir
   Text effect: love/gift_wrap/celebration/fire (power_up_style 1-4)
   Avatar effect: avatar_love/anger/laugh/cry (1000-1003, send_type 9)
   Baki effect naam nearest animation-e map, na mille plain message. */
const fs = require("fs");
const path = require("path");

function patch(rel, fn) {
  const file = path.join(__dirname, rel);
  try {
    const before = fs.readFileSync(file, "utf8");
    const after = fn(before);
    if (after !== before) { fs.writeFileSync(file, after); console.log("[patch-ws3-effect] fixed", rel); }
  } catch (e) { console.log("[patch-ws3-effect] skip", rel, e.message); }
}

patch("node_modules/ws3-fca/src/deltas/apis/mqtt/sendMessageMqtt.js", s => {
  if (s.includes("RY_EFFECT_PATCH_V3")) {
    return s.replace("      if (msg.attachment) {\n        payload.send_type = 3;",
      "      if (msg.attachment) {\n        if (payload.send_type !== 9) payload.send_type = 3;");
  }
  if (s.includes("RY_EFFECT_PATCH")) return s.replace("payload.send_type = 9;","payload.send_type = 9; payload.source = 65556; // RY_EFFECT_PATCH_V3");
  return s.replace(
    `      if (msg.attachment) {
        if (payload.send_type !== 9) payload.send_type = 3;`,
    `      // RY_EFFECT_PATCH_V3
      if (msg.effect) {
        const IDS = { love: 1, gift_wrap: 2, celebration: 3, fire: 4, halloween: 4, nom_nom_dash: 3, new_years: 3, valentines_day: 1, anti_valentines: 4, avatar_love: 1000, avatar_anger: 1001, avatar_laugh: 1002, avatar_cry: 1003 };
        const NAMES = { 1000: "AVATAR_LOVE", 1001: "AVATAR_ANGER", 1002: "AVATAR_LAUGH", 1003: "AVATAR_CRY" };
        const eid = typeof msg.effect === "number" ? msg.effect : IDS[String(msg.effect).toLowerCase()];
        if (eid) {
          payload.power_up_style = eid;
          if (eid >= 1000) {
            payload.send_type = 9; payload.source = 65556;
            let meta = {};
            try { meta = JSON.parse(payload.metadata_dataclass || "{}"); } catch (_) {}
            if (!meta.media_accessibility_metadata) meta.media_accessibility_metadata = { alt_text: null };
            meta.power_up = { power_up_style: NAMES[eid] };
            payload.metadata_dataclass = JSON.stringify(meta);
          }
        }
      }
      if (msg.attachment) {
        if (payload.send_type !== 9) payload.send_type = 3;`
  );
});

patch("node_modules/ws3-fca/src/deltas/apis/messaging/sendMessage.js", s => {
  let out = s;
  if (!out.includes("effect: true"))
    out = out.replace("  location: true,\n};", "  location: true,\n  effect: true,\n};");
  if (!out.includes("ryUploadAttachment"))
    out = out.replace("  return async (msg, threadID, replyToMessage, isSingleUser = false) => {",
      "  api.ryUploadAttachment = uploadAttachment; // RY_EFFECT_PATCH_V3\n  return async (msg, threadID, replyToMessage, isSingleUser = false) => {");
  return out;
});
