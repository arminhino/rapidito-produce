// Phone menu
const btn = document.querySelector(".menu-btn"), menu = document.getElementById("menu");
const setMenu = open => {
  menu.classList.toggle("open", open);
  btn.setAttribute("aria-expanded", open);
  btn.textContent = open ? "Close" : "Menu";
};
btn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.addEventListener("click", e => e.target.closest("a") && setMenu(false));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); btn.focus(); }
});

// Quote form. /api/quote sends the email once RESEND_API_KEY is set in Vercel.
// Until then, the form opens the visitor's own email app with the request filled in.
const TO = "rapidito.produce@gmail.com", CALL = "(956) 478-9458";
const form = document.getElementById("quote-form");
const status = form.querySelector(".status"), send = form.querySelector("[type=submit]");
let direct = false, label = "Send by email";
send.textContent = label;
fetch("/api/quote").then(r => r.json()).then(j => {
  direct = j.ready === true;
  if (direct) send.textContent = label = "Send request";
}).catch(() => {});

const say = (text, bad) => { status.hidden = false; status.className = bad ? "status bad" : "status"; status.textContent = text; };
const flag = (name, text) => {
  const f = form.elements[name];
  f.setAttribute("aria-invalid", "true"); f.focus(); say(text, true);
};
form.addEventListener("input", e => e.target.removeAttribute("aria-invalid"));

form.addEventListener("submit", async e => {
  e.preventDefault();
  const d = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
  for (const f of form.elements) f.removeAttribute?.("aria-invalid");
  if (!d.name) return flag("name", "Add your name.");
  if (!d.phone && !d.email) return flag("phone", "Add a phone number or an email so we can reply.");
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return flag("email", "Check the email address. It looks incomplete.");
  if (!d.message) return flag("message", "Tell us what produce you need.");

  if (!direct) {
    const body = `Name: ${d.name}\nBusiness: ${d.business}\nPhone: ${d.phone}\nEmail: ${d.email}\n\n${d.message}`;
    location.href = `mailto:${TO}?subject=${encodeURIComponent("Quote request from " + (d.business || d.name))}&body=${encodeURIComponent(body)}`;
    return say(`Your email app should open with the request filled in. Press send there. If nothing opens, call ${CALL}.`);
  }
  send.disabled = true; send.textContent = "Sending";
  try {
    const r = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
    if (!r.ok) throw 0;
    form.reset();
    say("We got your request and will reply within 24 hours.");
  } catch {
    say(`Your request didn't go through. Try again, or call ${CALL}.`, true);
  } finally { send.disabled = false; send.textContent = label; }
});
