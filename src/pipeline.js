const { getInstallationOctokit } = require("./github/auth");
const { getPRFiles, postPRReview, postIssueComment } = require("./github/api");
const { reviewPRDiff } = require("./llm/reviewer");

function buildSummaryComment(reviewResult) {
  return `## 🤖 ReviewBot Analysis\n\n**Score:** ${reviewResult.score}/100\n**Verdict:** ${reviewResult.verdict}\n\n**Summary:**\n${reviewResult.summary}\n\n---\n*Powered by ReviewBot — AI Code Review*`;
}

async function runReviewPipeline(payload) {
  const installationId = payload?.installation?.id;
  const owner = payload?.repository?.owner?.login;
  const repo = payload?.repository?.name;
  const pullNumber = payload?.pull_request?.number;
  const prTitle = payload?.pull_request?.title;
  const prBody = payload?.pull_request?.body;

  if (!installationId || !owner || !repo || !pullNumber) {
    throw new Error("Missing required pull request payload fields.");
  }

  const octokit = getInstallationOctokit(installationId);
  const files = await getPRFiles(octokit, owner, repo, pullNumber);

  if (!files.length) {
    await postIssueComment(
      octokit,
      owner,
      repo,
      pullNumber,
      "ReviewBot: No reviewable code files found in this PR."
    );
    return;
  }

  const reviewResult = await reviewPRDiff(files, {
    pr_title: prTitle,
    pr_body: prBody,
  });

  const reviewableFileSet = new Set(files.map((file) => file.filename));
  const inlineComments = (reviewResult.inline_comments || [])
    .filter((comment) => reviewableFileSet.has(comment.file))
    .filter((comment) => Number.isInteger(comment.line) && comment.line > 0)
    .filter((comment) => typeof comment.comment === "string" && comment.comment.trim().length > 0)
    .map((comment) => ({
      path: comment.file,
      line: comment.line,
      body: comment.comment,
    }));

  if (inlineComments.length > 0) {
    await postPRReview(octokit, owner, repo, pullNumber, {
      body: "ReviewBot inline analysis",
      event: "COMMENT",
      comments: inlineComments,
    });
  }

  await postIssueComment(octokit, owner, repo, pullNumber, buildSummaryComment(reviewResult));

  console.log(
    `Review complete: ${owner}/${repo} PR #${pullNumber} | Score: ${reviewResult.score} | Verdict: ${reviewResult.verdict} | Comments: ${inlineComments.length}`
  );
}

module.exports = { runReviewPipeline };
