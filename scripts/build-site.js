#!/usr/bin/env node

/**
 * GitHub Pagesで公開するHTMLを_site/に作ります。
 * GitHubはMarkdown内のCSSを取り除くため、見た目の調整はsite-assets/style.cssで行います。
 *
 *   node scripts/build-site.js
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const GithubSlugger = require('github-slugger');
const markdown = require('markdown-it')({ html: true, linkify: true });

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const { repository } = require('../package.json');
const REPO = repository.url.replace(/\.git$/, '');
const MERMAID = 'https://cdn.jsdelivr.net/npm/mermaid@13.0.0/dist/mermaid.esm.min.mjs';

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' })
    .split('\0').filter(Boolean);
const pages = new Set(tracked.filter(file => file.endsWith('.md') && !file.startsWith('.')));
const outputPath = file => file.replace(/(^|\/)README\.md$/, '$1index.html').replace(/\.md$/, '.html');
const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// ページ間のリンクはHTMLへ、それ以外のファイルはGitHubの画面へ向ける
function rewriteLink(href, from) {
    if (!href || href.startsWith('#') || /^([a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return href;
    const [location, fragment] = href.split('#', 2);
    let target = path.posix.join(path.posix.dirname(from), decodeURIComponent(location)).replace(/\/$/, '');
    if (target === '.') target = 'README.md';
    else if (pages.has(`${target}/README.md`)) target = `${target}/README.md`;
    const suffix = fragment === undefined ? '' : `#${fragment}`;
    if (pages.has(target)) {
        return path.posix.relative(path.posix.dirname(outputPath(from)), outputPath(target)) + suffix;
    }
    const stat = fs.statSync(path.join(ROOT, target), { throwIfNoEntry: false });
    if (!stat) throw new Error(`${from}: リンク先がありません: ${href}`);
    return `${REPO}/${stat.isDirectory() ? 'tree' : 'blob'}/main/${encodeURI(target)}${suffix}`;
}

function render(file) {
    let source = fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
    source = source
        .replace(/<!-- footer:start[^\n]*-->\n\n---\n/, '<nav class="doc-footer" aria-label="ページ移動">\n')
        .replace('<!-- footer:end -->', '\n</nav>');

    const tokens = markdown.parse(source, {});
    const slugger = new GithubSlugger();
    let title = file;
    let mermaid = false;
    tokens.forEach((token, index) => {
        if (token.type === 'heading_open') {
            const text = tokens[index + 1].children.filter(part => part.type !== 'html_inline')
                .map(part => part.content).join('');
            token.attrSet('id', slugger.slug(text));
            if (token.tag === 'h1' && title === file) title = text;
        }
        if (token.type === 'fence' && token.info.trim() === 'mermaid') {
            mermaid = true;
            token.type = 'html_block';
            token.content = `<pre class="mermaid">${escapeHtml(token.content)}</pre>\n`;
        }
        if (token.type !== 'inline') return;
        for (const child of token.children) {
            if (child.type === 'link_open') child.attrSet('href', rewriteLink(child.attrGet('href'), file));
        }
        const first = token.children[0];
        if (tokens[index - 2]?.type === 'list_item_open' && first?.type === 'text' && /^\[[ x]\] /i.test(first.content)) {
            const checked = first.content[1] === ' ' ? '' : ' checked';
            const box = new token.constructor('html_inline', '', 0);
            box.content = `<input type="checkbox" disabled${checked} aria-label="チェック項目"> `;
            first.content = first.content.slice(4);
            token.children.unshift(box);
            tokens[index - 2].attrSet('class', 'task');
        }
    });

    const up = path.posix.relative(path.posix.dirname(outputPath(file)), '.') || '.';
    const script = mermaid
        ? `<script type="module">import mermaid from '${MERMAID}';
mermaid.initialize({ theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'default' });</script>\n`
        : '';
    return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(title)} | Getting Started with Kiro</title>
<link rel="stylesheet" href="${up}/style.css">
</head>
<body>
<a class="skip" href="#content">本文へ移動</a>
<header class="site-header">
<a href="${up}/index.html">Getting Started with Kiro</a>
<a href="${REPO}/blob/main/${file}">GitHubで見る</a>
</header>
<main id="content">
${markdown.renderer.render(tokens, markdown.options, {})}</main>
${script}</body>
</html>
`;
}

fs.rmSync(OUT, { recursive: true, force: true });
for (const file of pages) {
    const destination = path.join(OUT, outputPath(file));
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, render(file));
}
fs.copyFileSync(path.join(ROOT, 'site-assets/style.css'), path.join(OUT, 'style.css'));
console.log(`✅ ${pages.size}ページを_site/に作りました`);
