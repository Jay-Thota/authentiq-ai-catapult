import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const seedPath = resolve(process.cwd(), "data/seed/demo-seed.json");
const targetPath = resolve(process.cwd(), "data/demo-db.json");

await mkdir(dirname(targetPath), { recursive: true });
await copyFile(seedPath, targetPath);

console.log(`Demo data reset at ${targetPath}`);
