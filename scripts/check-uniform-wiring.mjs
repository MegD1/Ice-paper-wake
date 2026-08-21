#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

function usage() {
  return `Usage:
  node check-uniform-wiring.mjs --shader <file> [--shader <file> ...] \\
    --provider <file> [--provider <file> ...] [--json]

Checks that every GLSL uniform declaration has a textual provider in the
JavaScript or TypeScript pipeline files.`;
}

function parseArgs(argv) {
  const result = { shaders: [], providers: [], json: false };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === "--json") {
      result.json = true;
      continue;
    }

    if (token !== "--shader" && token !== "--provider") {
      throw new Error(`Unknown argument: ${token}`);
    }

    const value = argv[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing file after ${token}`);
    }

    if (token === "--shader") result.shaders.push(resolve(value));
    else result.providers.push(resolve(value));
    index += 1;
  }

  if (result.shaders.length === 0 || result.providers.length === 0) {
    throw new Error("At least one --shader and one --provider are required.");
  }

  return result;
}

async function loadFiles(paths) {
  return Promise.all(
    paths.map(async (path) => ({ path, source: await readFile(path, "utf8") })),
  );
}

function collectUniforms(shaderFiles) {
  const declarations = new Map();
  const pattern =
    /\buniform\s+(?:(?:lowp|mediump|highp)\s+)?[A-Za-z_]\w*\s+([A-Za-z_]\w*)\s*(?:\[[^\]]+\])?\s*;/g;

  for (const file of shaderFiles) {
    for (const match of file.source.matchAll(pattern)) {
      const name = match[1];
      if (!declarations.has(name)) declarations.set(name, []);
      declarations.get(name).push(file.path);
    }
  }

  return declarations;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasProvider(name, providerFiles) {
  const escaped = escapeRegExp(name);
  const patterns = [
    new RegExp(`\\b${escaped}\\s*:`),
    new RegExp(`["']${escaped}["']\\s*:`),
    new RegExp(`\\.${escaped}\\b`),
    new RegExp(`\\[\\s*["']${escaped}["']\\s*\\]`),
  ];

  return providerFiles.some((file) =>
    patterns.some((pattern) => pattern.test(file.source)),
  );
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    console.error(usage());
    process.exitCode = 2;
    return;
  }

  let shaderFiles;
  let providerFiles;
  try {
    [shaderFiles, providerFiles] = await Promise.all([
      loadFiles(options.shaders),
      loadFiles(options.providers),
    ]);
  } catch (error) {
    console.error(`Unable to read input: ${error.message}`);
    process.exitCode = 2;
    return;
  }

  const declarations = collectUniforms(shaderFiles);
  const missing = [...declarations.entries()]
    .filter(([name]) => !hasProvider(name, providerFiles))
    .map(([name, files]) => ({ name, declaredIn: [...new Set(files)] }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const report = {
    declaredUniforms: declarations.size,
    missing,
    shaderFiles: options.shaders,
    providerFiles: options.providers,
  };

  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
  } else if (missing.length === 0) {
    console.log(`OK: ${declarations.size} declared uniforms have textual providers.`);
  } else {
    console.error(`Missing providers for ${missing.length} uniform(s):`);
    for (const item of missing) {
      console.error(`- ${item.name} (${item.declaredIn.join(", ")})`);
    }
  }

  if (missing.length > 0) process.exitCode = 1;
}

await main();
