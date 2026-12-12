const router = require("express").Router();
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const link = (label, href) => ({ label, href });

// Built-in answers. First match wins. Add your college's FAQs here.
// role: "student" or "admin" limits a rule to that role.
const rules = [
  { test: /^\s*(hi|hii+|hello|hey)\b[\s!.]*$/i,
    reply: "Hi! Ask me about jobs, applications, your resume or your profile." },
  { test: /password/i,
    reply: "You can change your password on the Profile page.", links: [link("Open Profile", "/profile.html")] },
  { role: "student", test: /status|track|shortlist|selected|rejected|my applications?/i,
    reply: "My Applications shows each job you applied to and its current status.",
    links: [link("My Applications", "/my-applications.html")] },
  { role: "student", test: /(upload|delete|replace|download|size|format).*\b(resume|cv)\b|\b(resume|cv)\b.*(upload|delete|replace|download|size|format)|^\s*(resume|cv)\s*\??$/i,
    reply: "Upload a PDF or DOCX up to 5 MB on the Resume page. You can also download, replace or delete it there.",
    links: [link("Open Resume", "/resume.html")] },
  { role: "student", test: /cgpa|eligib/i,
    reply: "You enter your CGPA when applying, and it is compared with the job's minimum CGPA.",
    links: [link("View Jobs", "/jobs.html")] },
  { role: "student", test: /how.*apply|apply.*(job|company)|\b(jobs?|openings?|vacanc)/i,
    reply: "Open Jobs, search the listings, choose one and apply with your CGPA. Closed or expired jobs and duplicate applications are not accepted.",
    links: [link("View Jobs", "/jobs.html")] },
  { role: "admin", test: /applications?|status|shortlist/i,
    reply: "Review applications and update their status on the Applications page.",
    links: [link("Applications", "/admin-applications.html")] },
  { role: "admin", test: /students?/i,
    reply: "The Students page lists students and their details.", links: [link("Students", "/students.html")] },
  { role: "admin", test: /\b(jobs?|listing)/i,
    reply: "Admins can add, edit and close job listings. Closing a job keeps its existing applications.",
    links: [link("Jobs", "/jobs.html")] },
  { test: /statistic|stats|report/i,
    reply: "The Statistics page shows live placement numbers.", links: [link("Statistics", "/statistics.html")] },
];

async function askGemini(message, history, role) {
  const system = `You are the help assistant of a college Placement Tracker and Portal. The user is a ${role}.
Help with placement preparation (resumes, aptitude, interviews) and portal usage. Keep answers short, in plain text.
Pages: Jobs, Profile, Statistics; students also have My Applications and Resume (PDF/DOCX, 5 MB).
You cannot see the database. Never invent jobs, deadlines, statuses or college rules; say where to check.`;

  const past = (Array.isArray(history) ? history.slice(-6) : [])
    .filter(h => h && typeof h.text === "string")
    .map(h => ({ role: h.from === "bot" ? "model" : "user", parts: [{ text: h.text.slice(0, 1000) }] }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [...past, { role: "user", parts: [{ text: message }] }],
      }),
      signal: AbortSignal.timeout(20000),
    }
  );
  if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return (data.candidates?.[0]?.content?.parts || [])
    .filter(p => !p.thought).map(p => p.text || "").join("").trim();
}

router.get("/token", (req, res) => {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  res.set("Cache-Control", "no-store").json({ token: req.session.csrfToken });
});

const limiter = rateLimit({
  windowMs: 60 * 1000, limit: 10, keyGenerator: req => req.sessionID,
  message: { message: "Too many messages. Wait a minute and try again." },
});

router.post("/", limiter, async (req, res) => {
  const message = String(req.body?.message || "").trim();
  if (!message || message.length > 500)
    return res.status(400).json({ message: "Enter a question of up to 500 characters." });
  const role = req.session.user.role;

  const rule = rules.find(r => (!r.role || r.role === role) && r.test.test(message));
  if (rule) return res.json({ reply: rule.reply, links: rule.links || [] });

  if (process.env.GEMINI_API_KEY) {
    try {
      const reply = await askGemini(message, req.body.history, role);
      if (reply) return res.json({ reply, links: [] });
    } catch (err) {
      console.error(err.message);
    }
  }
  res.json({ reply: "I can't answer that yet. Try asking about jobs, applications, your resume or your password.", links: [] });
});

module.exports = router;
