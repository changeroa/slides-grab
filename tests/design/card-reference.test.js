import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import {
  buildCardReferenceDesignMarkdown,
  detectReferenceSourceType,
  resolveCardReferenceOutputPath,
  saveCardReferenceDesign,
} from '../../src/card-reference.js';
import { parseDesignMarkdown } from '../../src/design-md-parser.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const cliPath = path.join(repoRoot, 'bin', 'ppt-agent.js');

test('detectReferenceSourceType recognizes social URLs and local references', () => {
  assert.equal(detectReferenceSourceType('https://www.instagram.com/p/demo/'), 'instagram-url');
  assert.equal(detectReferenceSourceType('https://www.threads.net/@demo/post/demo'), 'threads-url');
  assert.equal(detectReferenceSourceType('https://example.com/post'), 'url');
  assert.equal(detectReferenceSourceType('./reference.png'), 'local-reference');
});

test('buildCardReferenceDesignMarkdown creates parser-compatible card-news design markdown', () => {
  const markdown = buildCardReferenceDesignMarkdown({
    source: 'https://www.instagram.com/p/demo/',
    title: 'Reference Cards',
    createdAt: '2026-06-09T00:00:00.000Z',
  });

  assert.match(markdown, /mode: card-news/);
  assert.match(markdown, /instagram-url/);
  assert.match(markdown, /720pt × 720pt/);
  assert.match(markdown, /## Typography/);
  assert.match(markdown, /## Signature Elements/);
  assert.match(markdown, /Do not copy original text verbatim/);

  const style = parseDesignMarkdown(markdown, { idHint: 'reference-cards' });
  assert.equal(style.source.type, 'design-md');
  assert.ok(style.colors.some((entry) => entry.hex === '#F7F3EA'));
  assert.ok(style.layout.some((entry) => entry.includes('720pt × 720pt')));
  assert.ok(style.avoid.some((entry) => entry.includes('Do not copy original text')));
});

test('saveCardReferenceDesign creates parent directories and protects existing files', () => {
  const workspace = mkdtempSync(path.join(tmpdir(), 'slides-grab-card-reference-'));
  try {
    const outputPath = path.join(workspace, 'cards', 'DESIGN.card-news.md');
    const savedPath = saveCardReferenceDesign({ outputPath, markdown: '# Reference\n' });
    assert.equal(savedPath, outputPath);
    assert.equal(readFileSync(outputPath, 'utf8'), '# Reference\n');
    assert.throws(
      () => saveCardReferenceDesign({ outputPath, markdown: '# Replace\n' }),
      /already exists/,
    );
    saveCardReferenceDesign({ outputPath, markdown: '# Replace\n', force: true });
    assert.equal(readFileSync(outputPath, 'utf8'), '# Replace\n');
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
});

test('resolveCardReferenceOutputPath defaults under slides directory', () => {
  const workspace = mkdtempSync(path.join(tmpdir(), 'slides-grab-card-output-'));
  try {
    const outputPath = resolveCardReferenceOutputPath({ slidesDir: path.join(workspace, 'cards') });
    assert.equal(outputPath, path.join(workspace, 'cards', 'DESIGN.card-news.md'));
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
});

test('slides-grab import-card-reference initializes a card-news design file', () => {
  const workspace = mkdtempSync(path.join(tmpdir(), 'slides-grab-cli-card-reference-'));
  try {
    const output = execFileSync(
      process.execPath,
      [cliPath, 'import-card-reference', 'https://www.threads.net/@demo/post/demo', '--slides-dir', 'cards'],
      { cwd: workspace, encoding: 'utf-8' },
    );
    const designPath = path.join(workspace, 'cards', 'DESIGN.card-news.md');
    assert.ok(existsSync(designPath));
    assert.match(output, /Saved card-news reference design/);

    const markdown = readFileSync(designPath, 'utf8');
    assert.match(markdown, /threads-url/);
    assert.match(output, /style: \.\/DESIGN\.card-news\.md/);

    const showOutput = execFileSync(process.execPath, [cliPath, 'show-design', designPath], {
      cwd: workspace,
      encoding: 'utf-8',
    });
    assert.match(showOutput, /Design System: card-news-reference-style/);
    assert.match(showOutput, /#E6502E/);
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
});
