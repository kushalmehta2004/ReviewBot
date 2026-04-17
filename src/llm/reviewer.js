const { GoogleGenerativeAI } = require("@google/generative-ai");

const MAX_PROMPT_CHARS = 12000;

const SYSTEM_PROMPT = `You are a senior software engineer performing a code review.
Analyze the provided PR diff and respond ONLY with valid JSON — no markdown, no explanation, just raw JSON.
Use this exact schema:
{
  "inline_comments": [
    {
      "file": "filename.js",
      "line": 42,
      "comment": "explanation of the issue",
      "severity": "info|warning|error",
      "category": "bug|security|style|performance|logic"
    }
  ],
  "summary": "overall review summary in 2-3 sentences",
  "verdict": "APPROVED|NEEDS_CHANGES|CRITICAL_ISSUES",
  "score": 85
}
Rules:
- inline_comments must have line numbers that exist in the diff (lines starting with + or context lines)
- score is 0-100 where 100 is perfect code
- verdict APPROVED means score >= 80 and no error-severity comments
- verdict CRITICAL_ISSUES means at least one security issue or score < 40
- Be specific and actionable in comments, not generic`;

const FALLBACK_REVIEW = {
  inline_comments: [],
  summary: "Review failed to parse.",
  verdict: "NEEDS_CHANGES",
  score: 50,
};

function stripMarkdownFences(text) {
  if (!text) {
    return "";
  }

  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function buildPromptFiles(files) {
  const patchFiles = files.filter((file) => typeof file.patch === "string" && file.patch.length > 0);

  const totalPatchChars = patchFiles.reduce((acc, file) => acc + file.patch.length, 0);
  if (totalPatchChars <= MAX_PROMPT_CHARS) {
    return patchFiles;
  }

  return patchFiles.map((file) => {
    const proportionalLimit = Math.max(200, Math.floor((file.patch.length / totalPatchChars) * MAX_PROMPT_CHARS));
    return {
      ...file,
      patch: file.patch.slice(0, proportionalLimit),
    };
  });
}

function buildUserPrompt(files) {
  const promptFiles = buildPromptFiles(files);
  const diffText = promptFiles
    .map((file) => `File: ${file.filename}\nPatch:\n${file.patch}`)
    .join("\n\n");

  return `Review this PR diff:\n\n${diffText}`;
}

async function reviewPRDiff(files) {
  const gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = gemini.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-2.0-flash" });

  const userPrompt = buildUserPrompt(files);
  const response = await model.generateContent({
    generationConfig: { maxOutputTokens: 2000 },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    systemInstruction: { role: "system", parts: [{ text: SYSTEM_PROMPT }] },
  });

  const responseText = response.response.text().trim();

  try {
    return JSON.parse(stripMarkdownFences(responseText));
  } catch (_error) {
    return FALLBACK_REVIEW;
  }
}

module.exports = { reviewPRDiff };
