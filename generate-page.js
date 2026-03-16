#!/usr/bin/env node

/**
 * Design Automation - Page Generator
 *
 * 실행: node generate-page.js <project> <pageType>
 * 예시: node generate-page.js finance dashboard
 *
 * 흐름:
 *  1. Design System 로드  (projects/<project>/design-system.yaml)
 *  2. Component Registry 로드  (projects/<project>/registry.json)
 *  3. Page Request 로드  (projects/<project>/requests/<pageType>.json)
 *  4. AI로 레이아웃 생성
 *  5. Validation
 *  6. Page Spec 생성
 *  7. Figma Renderer 실행
 */

import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import yaml from "js-yaml";
import { generateLayout } from "./ai/layout-generator.js";
import { validateSchema, validateRegistry } from "./validation/schema-validator.js";
import { validateLayout, validateTokens } from "./validation/layout-validator.js";
import { renderToFigma } from "./figma/figma-renderer.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── 1. Load Design System ──────────────────────────
function loadDesignSystem(project) {
  const filePath = path.join(__dirname, "projects", project, "design-system.yaml");
  if (!fs.existsSync(filePath)) {
    throw new Error(`디자인 시스템 파일을 찾을 수 없습니다: ${filePath}`);
  }
  return yaml.load(fs.readFileSync(filePath, "utf-8"));
}

// ─── 2. Load Component Registry ─────────────────────
function loadComponentRegistry(project) {
  const filePath = path.join(__dirname, "projects", project, "registry.json");
  if (!fs.existsSync(filePath)) {
    throw new Error(`컴포넌트 레지스트리 파일을 찾을 수 없습니다: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

// ─── 3. Load Request ────────────────────────────────
function loadRequest(project, pageType) {
  const filePath = path.join(__dirname, "projects", project, "requests", `${pageType}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`요청 파일을 찾을 수 없습니다: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

// ─── 4. Validate ────────────────────────────────────
function validate(layout, designSystem, registry) {
  const schemaErrors = validateSchema(layout);
  const registryErrors = validateRegistry(layout, registry);
  const layoutErrors = validateLayout(layout, designSystem);
  const tokenErrors = validateTokens(layout, designSystem);

  const allErrors = [
    ...schemaErrors.map((e) => `[Schema] ${e}`),
    ...registryErrors.map((e) => `[Registry] ${e}`),
    ...layoutErrors.map((e) => `[Layout] ${e}`),
    ...tokenErrors.map((e) => `[Token] ${e}`),
  ];

  return allErrors;
}

// ─── 5. Save Output ─────────────────────────────────
function saveOutput(filename, data) {
  const outputDir = path.join(__dirname, "output");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  const filePath = path.join(outputDir, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  return filePath;
}

// ─── Main ───────────────────────────────────────────
async function main() {
  const project = process.argv[2];
  const pageType = process.argv[3];
  if (!project || !pageType) {
    console.error("사용법: node generate-page.js <project> <pageType>");
    console.error("예시:  node generate-page.js finance dashboard");
    process.exit(1);
  }

  // Step 1: Load
  console.log("[1/6] Design System 로드...");
  const designSystem = loadDesignSystem(project);

  console.log("[2/6] Component Registry 로드...");
  const registry = loadComponentRegistry(project);

  console.log("[3/6] Page Request 로드...");
  const request = loadRequest(project, pageType);
  console.log(`  → 페이지 타입: ${request.pageType}`);
  console.log(`  → 설명: ${request.description}`);

  // Step 2: AI Layout Generation (with retry)
  const MAX_RETRIES = 3;
  let layout;
  let errors = [];

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    console.log(`[4/6] AI 레이아웃 생성${attempt > 1 ? ` (재시도 ${attempt - 1}/${MAX_RETRIES - 1})` : ""}...`);
    layout = await generateLayout(designSystem, registry, request, errors);

    console.log("[5/6] 검증 중...");
    errors = validate(layout, designSystem, registry);

    if (errors.length === 0) {
      console.log("  ✓ 모든 검증 통과");
      break;
    }

    if (attempt < MAX_RETRIES) {
      console.log(`  ✗ 검증 실패 (${errors.length}개 오류) — 재시도 중...`);
      errors.forEach((e) => console.log(`    - ${e}`));
    } else {
      console.log(`  ⚠ 최대 재시도 횟수 초과. 마지막 결과를 사용합니다.`);
      errors.forEach((e) => console.log(`    - ${e}`));
    }
  }

  // Step 4: Save Page Spec (raw layout)
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const specFilename = `page-spec-${project}-${request.pageType}-${timestamp}.json`;
  const specPath = saveOutput(specFilename, layout);
  console.log(`[6/6] Page Spec 저장 완료`);
  console.log(`  → ${specPath}`);

  // Step 5: Figma Render
  console.log("");
  console.log("Figma Renderer 실행 중...");
  const figmaOutput = renderToFigma(layout, designSystem, registry);
  const figmaFilename = `figma-${project}-${request.pageType}-${timestamp}.json`;
  const figmaPath = saveOutput(figmaFilename, figmaOutput);
  console.log(`  → Figma JSON: ${figmaPath}`);

  // Also save a "latest" version for easy access
  saveOutput("page-spec.json", layout);
  saveOutput("figma-output.json", figmaOutput);

  console.log("");
  console.log("완료! Figma Plugin에서 figma-output.json을 import하면 디자인이 생성됩니다.");
  console.log("");
}

main().catch((err) => {
  console.error("");
  console.error("오류 발생:", err.message);
  process.exit(1);
});
