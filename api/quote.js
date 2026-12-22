// Emails quote requests to Rapidito through Resend.
// Needs RESEND_API_KEY in Vercel. Without a verified domain, Resend only delivers to
// the address that owns the Resend account, so create it with rapidito.produce@gmail.com.
const TO = process.env.QUOTE_TO || "rapidito.produce@gmail.com";
const FROM = process.env.QUOTE_FROM || "Rapidito website <onboarding@resend.dev>";
const hits = new Map(); // light per-instance limit
const clean = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const line = (v, n) => clean(v, n).replace(/[\r\n]+/g, " ");

module.exports = async (req, res) => {
  const key = process.env.RESEND_API_KEY;
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.status(200).json({ ready: Boolean(key) });
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!key) return res.status(503).json({ error: "not_configured" });

  let b;
  try { b = req.body; } catch { b = null; }
  if (!b || typeof b !== "object") return res.status(400).json({ error: "bad_request" });
  if (b.website) return res.status(200).json({ ok: true }); // hidden field: only bots fill it

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0], now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (recent.length >= 5) return res.status(429).json({ error: "too_many" });
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...recent, now]);

  const name = line(b.name, 100), business = line(b.business, 150), phone = line(b.phone, 40), email = line(b.email, 200), message = clean(b.message, 2000);
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!name || !message || (!phone && !email) || (email && !okEmail)) return res.status(400).json({ error: "missing_fields" });

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM, to: [TO], ...(email ? { reply_to: email } : {}),
        subject: `Quote request from ${business || name}`,
        text: `Name: ${name}\nBusiness: ${business || "-"}\nPhone: ${phone || "-"}\nEmail: ${email || "-"}\n\n${message}`,
      }),
    });
    if (!r.ok) throw new Error(`Resend answered ${r.status}`);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("quote email failed:", e.message);
    return res.status(502).json({ error: "send_failed" });
  }
};
