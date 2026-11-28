const test = require("node:test");
const assert = require("node:assert");
const { triage } = require("../src/triage");

const emails = [
  { id: "1", from: "a@x.com", subject: "Lunch", body: "Pizza" },
  { id: "2", from: "b@x.com", subject: "Outage", body: "Down now" },
  { id: "3", from: "c@x.com", subject: "Contract", body: "Please review" },
];

const fakeFetchEmails = async () => emails;

function fakeClassify(source) {
  return async ({ subject }) => {
    if (subject === "Outage") return { category: "urgent", reason: "outage", source };
    if (subject === "Contract") return { category: "important", reason: "contract", source };
    return { category: "normal", reason: "chat", source };
  };
}

test("urgent emails come first, then important, then normal", async () => {
  const results = await triage({
    fetchEmailsImpl: fakeFetchEmails,
    classifyImpl: fakeClassify("ai"),
  });
  assert.deepStrictEqual(
    results.map((r) => r.category),
    ["urgent", "important", "normal"]
  );
});

test("alarm is true for urgent mail confirmed by the AI", async () => {
  const results = await triage({
    fetchEmailsImpl: fakeFetchEmails,
    classifyImpl: fakeClassify("ai"),
  });
  assert.strictEqual(results[0].alarm, true);
});

test("alarm is false for urgent mail decided only by the rules", async () => {
  const results = await triage({
    fetchEmailsImpl: fakeFetchEmails,
    classifyImpl: fakeClassify("rules"),
  });
  assert.strictEqual(results[0].category, "urgent");
  assert.strictEqual(results[0].alarm, false);
});

test("the email body is not included in the result", async () => {
  const results = await triage({
    fetchEmailsImpl: fakeFetchEmails,
    classifyImpl: fakeClassify("ai"),
  });
  assert.strictEqual(results[0].body, undefined);
});

test("fails clearly when the connector is down", async () => {
  await assert.rejects(
    triage({
      fetchEmailsImpl: async () => {
        throw new Error("connector down");
      },
    }),
    /connector down/
  );
});