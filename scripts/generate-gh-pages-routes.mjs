import fs from "node:fs";
import path from "node:path";

const distDir = path.resolve("dist");
const indexHtmlPath = path.join(distDir, "index.html");

if (!fs.existsSync(indexHtmlPath)) {
  console.error("dist/index.html not found. Run `npm run build` first.");
  process.exit(1);
}

const html = fs.readFileSync(indexHtmlPath, "utf8");

// 1. Keep 404.html as SPA fallback for unknown paths
fs.writeFileSync(path.join(distDir, "404.html"), html, "utf8");

// 2. Collect known routes so GitHub Pages returns HTTP 200 instead of 404 on refresh
const langs = ["en", "pt"];
const chapters = ["about", "origin", "work", "skills"];

const projectsRoot = path.resolve("src/content/projects");
const projectIds = [];
if (fs.existsSync(projectsRoot)) {
  for (const entry of fs.readdirSync(projectsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith("_")) continue;
    const yamlPath = path.join(projectsRoot, entry.name, "project.yaml");
    if (!fs.existsSync(yamlPath)) continue;
    const content = fs.readFileSync(yamlPath, "utf8");
    const match = content.match(/^id:\s*([^\s#]+)/m);
    if (match?.[1]) {
      projectIds.push(match[1]);
    }
  }
}

const routePaths = [];
for (const lang of langs) {
  routePaths.push(lang);
  for (const chapter of chapters) {
    routePaths.push(path.join(lang, "chapter", chapter));
  }
  for (const projectId of projectIds) {
    routePaths.push(path.join(lang, "projects", projectId));
  }
}

for (const relPath of routePaths) {
  const targetDir = path.join(distDir, relPath);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, "index.html"), html, "utf8");
}

console.log(`Generated 404.html and ${routePaths.length} static route HTML files in dist/.`);
