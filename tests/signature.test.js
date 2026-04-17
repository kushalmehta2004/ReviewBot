const crypto = require("crypto");
const { validateWebhookSignature } = require("../src/utils/signature");

describe("validateWebhookSignature", () => {
  const secret = "test_webhook_secret";
  const rawBody = Buffer.from(JSON.stringify({ hello: "world" }));

  it("returns true for a valid signature", () => {
    const digest = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const signature = `sha256=${digest}`;

    expect(validateWebhookSignature(rawBody, signature, secret)).toBe(true);
  });

  it("returns false for an invalid signature", () => {
    const invalidSignature = "sha256=deadbeef";

    expect(validateWebhookSignature(rawBody, invalidSignature, secret)).toBe(false);
  });

  it("returns false when signature is missing", () => {
    expect(validateWebhookSignature(rawBody, undefined, secret)).toBe(false);
  });
});
