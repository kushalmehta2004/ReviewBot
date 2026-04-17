const { Octokit } = require("@octokit/rest");

function createGitHubClient(authToken) {
  return new Octokit({ auth: authToken });
}

async function getPullRequest(octokit, owner, repo, pullNumber) {
  const { data } = await octokit.rest.pulls.get({
    owner,
    repo,
    pull_number: pullNumber,
  });
  return data;
}

module.exports = {
  createGitHubClient,
  getPullRequest,
};
