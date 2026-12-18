import fs from "fs";
import path from "path";

const root = process.cwd();
const dist = path.resolve(root, process.env.NEXT_DIST_DIR || ".next");
const staticDir = path.join(dist, "static");

const bundleRules = [
  { name: "Bangladeshi mobile number", pattern: /\b8801\d{8,9}\b/ },
  { name: "personal email address", pattern: /[A-Za-z0-9._%+-]+@gmail\.com/i },
  { name: "default session secret", pattern: /dev-session-secret-change-me/i },
  { name: "default admin password", pattern: /\badmin123\b/i },
  { name: "server env assignment", pattern: /(SESSION_SECRET|ADMIN_PASSWORD|SMTP_PASS|DATABASE_URL)\s*=\s*["'`]?[^\s"'`]+/i },
];

const sourceRules = [{ name: "console.log in client source", pattern: /console\.log\s*\(/ }];

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return /\.(js|mjs|css|tsx?)$/.test(entry.name) ? [full] : [];
  });
}

const findings = [];
if (!fs.existsSync(staticDir)) {
  console.error(`No build output at ${staticDir}. Run npm run build first.`);
  process.exit(1);
}

for (const file of walk(staticDir)) {
  const text = fs.readFileSync(file, "utf8");
  for (const rule of bundleRules) {
    if (rule.pattern.test(text)) findings.push(`${path.relative(root, file)}: ${rule.name}`);
  }
}

for (const dir of ["app", "components", "lib"]) {
  for (const file of walk(path.join(root, dir))) {
    const text = fs.readFileSync(file, "utf8");
    for (const rule of sourceRules) {
      if (rule.pattern.test(text)) findings.push(`${path.relative(root, file)}: ${rule.name}`);
    }
  }
}

if (findings.length) {
  console.error("Privacy check failed. Confidential-looking values found in browser code:");
  for (const finding of [...new Set(findings)]) console.error(` - ${finding}`);
  process.exit(1);
}

console.log(`Privacy check passed: no personal-contact or secret patterns in ${path.relative(root, staticDir)} or client source.`);
