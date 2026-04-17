const { createAppAuth } = require("@octokit/auth-app");
const { Octokit } = require("@octokit/rest");

function getInstallationOctokit(installationId) {
  return new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: process.env.GITHUB_APP_ID,
      privateKey: (process.env.GITHUB_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
      installationId,
    },
  });
}

module.exports = { getInstallationOctokit };
