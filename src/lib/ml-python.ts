import { spawn } from "node:child_process";
import { resolve } from "node:path";
import type { ReviewRecord, SubmissionInput } from "@/lib/types";
import { generateFallbackScore } from "@/lib/ml";

type PythonScore = {
  authenticity_score: number;
  usefulness_score: number;
  spam_score: number;
  duplicate_cluster_id: string | null;
  model_version: string;
  explanation: string[];
};

export async function scoreReviewWithMl(input: SubmissionInput, existingReviews: ReviewRecord[]) {
  const payload = {
    title: input.title,
    body: input.body,
    rating: input.rating,
    existing_reviews: existingReviews
      .filter((review) => review.product_id === input.product_id)
      .map((review) => ({
        title: review.title,
        body: review.body,
        product_id: review.product_id,
        duplicate_cluster_id: review.duplicate_cluster_id,
      })),
  };

  try {
    return await runPythonScorer(payload);
  } catch {
    return generateFallbackScore(input, existingReviews);
  }
}

async function runPythonScorer(payload: object): Promise<PythonScore> {
  const scriptPath = resolve(process.cwd(), "ml/score_cli.py");
  const pythonPath = resolve(process.cwd(), ".venv/bin/python");

  return new Promise((resolvePromise, reject) => {
    const child = spawn(pythonPath, [scriptPath], {
      cwd: process.cwd(),
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `Python scorer exited with code ${code}`));
        return;
      }

      try {
        resolvePromise(JSON.parse(stdout) as PythonScore);
      } catch (error) {
        reject(error);
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}
