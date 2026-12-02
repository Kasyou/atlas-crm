import { readFileSync, writeFileSync } from "node:fs";

const sourcePath = "prisma/schema.prisma";
const outputPath = "prisma/schema.postgres.prisma";

let schema = readFileSync(sourcePath, "utf8");

schema = schema.replace(
  /provider\s*=\s*"sqlite"/,
  'provider = "postgresql"',
);

schema = schema.replace(
  /generator client \{\r?\n\s+provider = "prisma-client-js"\r?\n\}/,
  `generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "rhel-openssl-3.0.x"]
}`,
);

if (!schema.includes('provider = "postgresql"')) {
  throw new Error("Failed to switch datasource provider to postgresql");
}

if (!schema.includes("rhel-openssl-3.0.x")) {
  throw new Error("Failed to add the Netlify Prisma binary target");
}

writeFileSync(outputPath, schema);
console.log(`Generated ${outputPath}`);
