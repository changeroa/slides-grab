import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const DEFAULT_CARD_REFERENCE_FILE = 'DESIGN.card-news.md';
export const DEFAULT_CARD_REFERENCE_MODE = 'card-news';

function yamlString(value) {
  return JSON.stringify(String(value ?? ''));
}

export function detectReferenceSourceType(source) {
  const trimmed = String(source || '').trim();
  if (!trimmed) return 'unknown';

  try {
    const url = new URL(trimmed);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      const host = url.hostname.toLowerCase();
      if (host.includes('instagram.com')) return 'instagram-url';
      if (host.includes('threads.net')) return 'threads-url';
      return 'url';
    }
  } catch {
    // Not a URL; treat it as a local screenshot/reference path.
  }

  return 'local-reference';
}

export function buildCardReferenceDesignMarkdown({
  source,
  title = 'Card News Reference Style',
  createdAt = new Date().toISOString(),
} = {}) {
  const normalizedSource = String(source || '').trim();
  if (!normalizedSource) {
    throw new Error('Reference source is required.');
  }

  const sourceType = detectReferenceSourceType(normalizedSource);

  return `---
name: card-news-reference-style
mode: ${DEFAULT_CARD_REFERENCE_MODE}
description: ${yamlString(title)}
source:
  type: ${yamlString(sourceType)}
  value: ${yamlString(normalizedSource)}
  capturedAt: ${yamlString(createdAt)}
frame:
  widthPt: 720
  heightPt: 720
  aspectRatio: "1:1"
---

# ${title}

## Overview

- Analyze the reference as a reusable square card-news visual system, not as content to copy.
- Mood:
- Content density:
- Visual rhythm:
- Image/text balance:

## Background

- Base background:
- Surface treatment:
- Texture/noise/gradient policy:

## Colors

| Role | Label | Hex |
|---|---|---|
| background |  | #F7F3EA |
| surface |  | #FFFFFF |
| text |  | #151515 |
| muted |  | #6E6A61 |
| accent |  | #E6502E |

## Typography

- Headline:
- Body:
- Caption/metadata:
- Numbering:

## Layout

- Use a 720pt × 720pt square frame.
- Cover card:
- Body card:
- Quote/stat card:
- Closing card:
- Margins:
- Grid/alignment:

## Components

- Page indicator:
- Eyebrow label:
- Dividers:
- Image frames:
- Callouts:

## Signature Elements

- 
- 
- 

## Avoid

- Do not copy original text verbatim.
- Do not reuse source logos, profile images, or copyrighted imagery unless the user owns them.
- Do not imitate a trademarked identity exactly.
- Do not leave remote image URLs in slide HTML; save required assets under ./assets/.
- Do not implement SNS/Instagram/Threads publishing automation.

## Agent Prompt Guide

Use this as a visual system for original square card-news slides. Preserve the reference mood, hierarchy, spacing, palette, component rhythm, and card pacing, but generate new content and compositions for the user's topic.
`;
}

export function resolveCardReferenceOutputPath({ slidesDir = 'slides', output = '' } = {}) {
  const baseOutput = String(output || '').trim() || `${String(slidesDir || 'slides').trim()}/${DEFAULT_CARD_REFERENCE_FILE}`;
  if (!baseOutput) {
    throw new Error('--output must be a non-empty path.');
  }
  return resolve(baseOutput);
}

export function saveCardReferenceDesign({ outputPath, markdown, force = false } = {}) {
  const absolutePath = resolve(outputPath || DEFAULT_CARD_REFERENCE_FILE);
  if (existsSync(absolutePath) && !force) {
    throw new Error(`${absolutePath} already exists. Pass --force to overwrite it.`);
  }
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, markdown, 'utf8');
  return absolutePath;
}
