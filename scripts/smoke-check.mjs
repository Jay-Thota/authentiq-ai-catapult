import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const dbPath = resolve(root, "data/demo-db.json");
const artifactPath = resolve(root, "ml/artifacts/review_model.joblib");
const pythonPath = resolve(root, ".venv/bin/python");
const scoreScriptPath = resolve(root, "ml/score_cli.py");

if (!existsSync(dbPath)) {
  throw new Error("Missing demo database. Run `npm run seed` first.");
}

if (!existsSync(artifactPath)) {
  throw new Error("Missing ML artifact. Run `npm run train:ml` first.");
}

const db = JSON.parse(readFileSync(dbPath, "utf8"));

if (!Array.isArray(db.reviews) || db.reviews.length < 1) {
  throw new Error("Seeded reviews were not found.");
}

const payload = JSON.stringify({
  title: "Desk mug with useful details",
  body: "I use it during long calls. Setup was easy, the battery held up well, and the lid is the main weakness.",
  rating: 4,
  existing_reviews: db.reviews
    .filter((review) => review.product_id === "prod-echo-brew")
    .map((review) => ({
      title: review.title,
      body: review.body,
      product_id: review.product_id,
      duplicate_cluster_id: review.duplicate_cluster_id,
    })),
});

const result = spawnSync(pythonPath, [scoreScriptPath], {
  cwd: root,
  input: payload,
  encoding: "utf8",
});

if (result.status !== 0) {
  throw new Error(result.stderr || "Smoke scorer failed.");
}

const score = JSON.parse(result.stdout);

for (const field of ["authenticity_score", "usefulness_score", "spam_score", "model_version"]) {
  if (!(field in score)) {
    throw new Error(`Expected ${field} in ML output.`);
  }
}

console.log(
  JSON.stringify(
    {
      ok: true,
      review_count: db.reviews.length,
      model_version: score.model_version,
    },
    null,
    2,
  ),
);
