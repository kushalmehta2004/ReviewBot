const express = require("express");
const { validateWebhookSignature } = require("./utils/signature");
const { runReviewPipeline } = require("./pipeline");

const router = express.Router();
const PR_ACTIONS = new Set(["opened", "synchronize", "reopened"]);

router.post("/", (req, res) => {
  const signatureHeader = req.get("X-Hub-Signature-256");
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  const isValid = validateWebhookSignature(req.rawBody, signatureHeader, secret);
  if (!isValid) {
    return res.status(401).json({ error: "Invalid signature" });
  }

  const event = req.get("X-GitHub-Event");
  const { action, repository, pull_request: pullRequest } = req.body || {};

  if (event === "pull_request" && PR_ACTIONS.has(action)) {
    const repoName = repository?.full_name || "unknown-repo";
    const prNumber = pullRequest?.number || "unknown";
    console.log(`PR event received: ${repoName} PR #${prNumber} - ${action}`);

    try {
      runReviewPipeline(req.body).catch((error) => {
        console.error("Review pipeline error:", error);
      });
    } catch (error) {
      console.error("Failed to start review pipeline:", error);
    }

    return res.status(200).json({ received: true });
  }

  return res.status(200).json({ ignored: true });
});

module.exports = router;
