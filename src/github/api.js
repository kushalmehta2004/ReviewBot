const EXCLUDED_EXTENSIONS = [".md", ".txt", ".json", ".lock", ".png", ".jpg", ".svg", ".ico"];

function isReviewableFile(filename) {
  const lowerFilename = filename.toLowerCase();
  return !EXCLUDED_EXTENSIONS.some((ext) => lowerFilename.endsWith(ext));
}

async function getPRDiff(octokit, owner, repo, pull_number) {
  const { data } = await octokit.rest.pulls.get({
    owner,
    repo,
    pull_number,
    mediaType: { format: "diff" },
  });

  return data;
}

async function getPRFiles(octokit, owner, repo, pull_number) {
  const { data } = await octokit.rest.pulls.listFiles({
    owner,
    repo,
    pull_number,
    per_page: 100,
  });

  return data
    .filter((file) => isReviewableFile(file.filename))
    .map((file) => ({
      filename: file.filename,
      additions: file.additions,
      deletions: file.deletions,
      patch: file.patch,
    }));
}

async function postPRReview(octokit, owner, repo, pull_number, reviewData) {
  return octokit.rest.pulls.createReview({
    owner,
    repo,
    pull_number,
    body: reviewData.body,
    event: reviewData.event || "COMMENT",
    comments: reviewData.comments || [],
  });
}

async function postIssueComment(octokit, owner, repo, issue_number, body) {
  return octokit.rest.issues.createComment({
    owner,
    repo,
    issue_number,
    body,
  });
}

module.exports = {
  getPRDiff,
  getPRFiles,
  postPRReview,
  postIssueComment,
};
