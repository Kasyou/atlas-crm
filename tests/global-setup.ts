import { execSync } from "node:child_process";

export default async function globalSetup() {
  execSync("npx prisma db seed", {
    stdio: "inherit",
    env: process.env,
  });
}
