const { classify } = require("./ai");

const ORDER = { urgent: 0, important: 1, normal: 2 };

async function fetchEmails(fetchImpl = fetch) {
  const baseUrl = process.env.CONNECTOR_URL || "http://localhost:5000";
  const res = await fetchImpl(`${baseUrl}/emails`, {
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`connector returned ${res.status}`);
  return res.json();
}

async function triage({ fetchEmailsImpl = fetchEmails, classifyImpl = classify } = {}) {
  const emails = await fetchEmailsImpl();
  const results = [];

  for (const email of emails) {
    const verdict = await classifyImpl({ subject: email.subject, body: email.body });
    results.push({
      id: email.id,
      from: email.from,
      subject: email.subject,
      category: verdict.category,
      reason: verdict.reason,
      source: verdict.source,
      alarm: verdict.category === "urgent" && verdict.source === "ai",
    });
  }

  results.sort((a, b) => ORDER[a.category] - ORDER[b.category]);
  return results;
}

module.exports = { triage };