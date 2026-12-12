(async () => {
  // Only show the chatbot to logged-in users
  let token;
  try {
    const res = await fetch("/api/chatbot/token");
    if (!res.ok) return;
    ({ token } = await res.json());
  } catch { return; }

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text; // textContent prevents XSS
    return node;
  };

  const toggle = el("button", "cb-toggle", "Help");
  const panel = el("section", "cb-panel");
  const log = el("div", "cb-log");
  const row = el("form", "cb-row");
  const input = el("input");
  const send = el("button", "", "Send");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  panel.hidden = true;
  panel.setAttribute("aria-label", "Placement assistant");
  log.setAttribute("aria-live", "polite");
  input.placeholder = "Ask a question";
  input.setAttribute("aria-label", "Your question");
  input.maxLength = 500;
  row.append(input, send);
  panel.append(el("header", "cb-head", "Placement assistant"), log, row);
  document.body.append(panel, toggle);

  const history = [];
  const add = (from, text, links = []) => {
    const msg = el("div", `cb-msg cb-${from}`, text);
    links.forEach(l => {
      const a = el("a", "", l.label);
      a.href = l.href;
      msg.append(a);
    });
    log.append(msg);
    log.scrollTop = log.scrollHeight;
    return msg;
  };
  add("bot", "Hi! How can I help with your placement work?");

  const open = show => {
    panel.hidden = !show;
    toggle.textContent = show ? "Close" : "Help";
    toggle.setAttribute("aria-expanded", String(show));
    if (show) input.focus();
  };
  toggle.addEventListener("click", () => open(panel.hidden));
  panel.addEventListener("keydown", e => { if (e.key === "Escape") open(false); });

  row.addEventListener("submit", async e => {
    e.preventDefault();
    const message = input.value.trim();
    if (!message || send.disabled) return;
    input.value = "";
    send.disabled = true;
    add("user", message);
    const waiting = add("bot", "Typing…");
    try {
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": token },
        body: JSON.stringify({ message, history }),
      });
      const data = await res.json();
      waiting.remove();
      if (!res.ok) add("bot", data.message || "Something went wrong. Try again.");
      else {
        add("bot", data.reply, data.links);
        history.push({ from: "user", text: message }, { from: "bot", text: data.reply });
      }
    } catch {
      waiting.textContent = "Could not reach the server. Check your connection and try again.";
    }
    send.disabled = false;
  });
})();
