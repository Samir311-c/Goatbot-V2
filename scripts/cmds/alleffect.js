
const AllEffect = (() => {
  const colors = {
    success: "#22c55e", error: "#ef4444",
    warning: "#f59e0b", info: "#3b82f6"
  };
  const effects = {
    fade:   [{ opacity: 0 }, { opacity: 1 }],
    slide:  [{ transform: "translateY(-60px)", opacity: 0 }, { transform: "none", opacity: 1 }],
    zoom:   [{ transform: "scale(0)" }, { transform: "scale(1)" }],
    bounce: [{ transform: "translateY(-80px)" }, { transform: "translateY(10px)" }, { transform: "none" }],
    shake:  [{ transform: "translateX(-15px)" }, { transform: "translateX(15px)" },
             { transform: "translateX(-8px)" }, { transform: "none" }],
    flip:   [{ transform: "rotateX(90deg)", opacity: 0 }, { transform: "none", opacity: 1 }]
  };

  let box;
  function container() {
    if (!box) {
      box = document.createElement("div");
      Object.assign(box.style, {
        position: "fixed", top: "16px", left: 0, right: 0, zIndex: 9999,
        display: "flex", flexDirection: "column", alignItems: "center",
        gap: "8px", pointerEvents: "none"
      });
      document.body.appendChild(box);
    }
    return box;
  }

  function show(text, type = "info", effect = "fade", ms = 3000) {
    const el = document.createElement("div");
    el.textContent = text;
    Object.assign(el.style, {
      padding: "12px 20px", borderRadius: "8px", color: "#fff",
      background: colors[type] || colors.info, fontFamily: "sans-serif",
      boxShadow: "0 4px 12px rgba(0,0,0,.25)"
    });
    container().appendChild(el);
    el.animate(effects[effect] || effects.fade, { duration: 450, easing: "ease-out" });
    setTimeout(() => {
      el.animate([{ opacity: 1 }, { opacity: 0 }], 300).onfinish = () => el.remove();
    }, ms);
  }

  // Shortcuts: AllEffect.success("Saved!", "bounce")
  const api = { show, effects: Object.keys(effects) };
  Object.keys(colors).forEach(t => api[t] = (msg, eff, ms) => show(msg, t, eff, ms));
  // Demo: play every type with every effect
  api.all = () => {
    let i = 0;
    Object.keys(colors).forEach(t =>
      api.effects.forEach(e => setTimeout(() => show(`${t} + ${e}`, t, e), i++ * 400)));
  };
  return api;
})();
