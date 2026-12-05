import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { basename, join, resolve } from "node:path";

interface Compiler {
  name: string;
  args: (file: string, outDir: string) => string[];
}

const ROOT = process.cwd();
const CV_SRC_DIR = resolve(ROOT, "src", "content", "cv");
const CV_OUT_DIR = resolve(ROOT, "public", "cv");

const COMPILERS: Compiler[] = [
  {
    name: "tectonic",
    args: (file, outDir) => ["-X", "compile", file, "--outdir", outDir],
  },
  {
    name: "pdflatex",
    args: (file, outDir) => [
      "-interaction=nonstopmode",
      "-halt-on-error",
      `-output-directory=${outDir}`,
      file,
    ],
  },
  {
    name: "xelatex",
    args: (file, outDir) => [
      "-interaction=nonstopmode",
      "-halt-on-error",
      `-output-directory=${outDir}`,
      file,
    ],
  },
  {
    name: "lualatex",
    args: (file, outDir) => [
      "-interaction=nonstopmode",
      "-halt-on-error",
      `-output-directory=${outDir}`,
      file,
    ],
  },
];

function findCompiler(): Compiler | null {
  const probe = process.platform === "win32" ? "where" : "which";
  for (const compiler of COMPILERS) {
    try {
      execFileSync(probe, [compiler.name], { stdio: "ignore" });
      return compiler;
    } catch {
      // try next
    }
  }
  return null;
}

function cleanAuxFiles(outDir: string, baseName: string): void {
  const auxExts = [".aux", ".log", ".out", ".fls", ".fdb_latexmk", ".synctex.gz"];
  for (const ext of auxExts) {
    const filePath = join(outDir, `${baseName}${ext}`);
    if (existsSync(filePath)) {
      rmSync(filePath, { force: true });
    }
  }
}

function main(): void {
  if (!existsSync(CV_SRC_DIR)) {
    console.error(`Pasta de origem não encontrada: ${CV_SRC_DIR}`);
    process.exit(1);
  }

  const texFiles = readdirSync(CV_SRC_DIR).filter((f) => f.endsWith(".tex"));
  if (texFiles.length === 0) {
    console.log("Nenhum ficheiro .tex encontrado em cv/.");
    return;
  }

  const compiler = findCompiler();
  if (!compiler) {
    console.error(
      [
        "Nenhum compilador LaTeX encontrado no PATH (tectonic, pdflatex, xelatex ou lualatex).",
        "",
        "Instale um compilador (ex: MiKTeX para usar também com o TeXstudio, ou Tectonic):",
        "  winget install -e --id MiKTeX.MiKTeX",
        "  winget install -e --id Tectonic.Tectonic",
      ].join("\n"),
    );
    process.exit(1);
  }

  mkdirSync(CV_OUT_DIR, { recursive: true });
  console.log(`Compilando CVs com ${compiler.name}...`);

  for (const file of texFiles) {
    const inputPath = join(CV_SRC_DIR, file);
    const baseName = basename(file, ".tex");

    console.log(`  -> ${file}`);
    execFileSync(compiler.name, compiler.args(inputPath, CV_OUT_DIR), {
      stdio: "inherit",
    });

    cleanAuxFiles(CV_OUT_DIR, baseName);
  }

  console.log(`PDFs gerados com sucesso em ${CV_OUT_DIR}`);
}

main();
