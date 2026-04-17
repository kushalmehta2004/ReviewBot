const { createAppAuth } = require("@octokit/auth-app");

function createGitHubAppAuth() {
  return createAppAuth({
    appId: process.env.GITHUB_APP_ID,
    privateKey: (process.env.GITHUB_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
  });
}

module.exports = { createGitHubAppAuth };
