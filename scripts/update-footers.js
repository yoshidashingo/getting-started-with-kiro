#!/usr/bin/env node

/**
 * ドキュメントの末尾に、進み具合・読む時間の目安・前後のページへのリンクを付けます。
 *
 *   node scripts/update-footers.js          フッターを更新する
 *   node scripts/update-footers.js --check  更新が必要なら失敗する
 *
 * ページの追加や並べ替えは、下のGROUPSを編集します。
 */

const fs = require('fs');
const path = require('path');
const GithubSlugger = require('github-slugger');

const GROUPS = [
    { name: '第1章', course: true, pages: [
        ['docs/chapter1/kiro-introduction.md', 'Kiro解説'],
        ['docs/chapter1/tetris-tutorial.md', 'テトリス作成'],
        ['docs/chapter1/playwright-mcp-testing.md', 'Playwright MCP']
    ] },
    { name: '第2章', course: true, pages: [
        ['docs/chapter2/ai-consultation.md', 'AI相談'],
        ['docs/chapter2/aws-mcp-setup.md', 'AWS MCP設定'],
        ['docs/chapter2/steering-design-principles.md', 'Steering設計原則'],
        ['docs/chapter2/pattern-language.md', 'パターン言語解説'],
        ['docs/chapter2/design-review-implementation.md', '設計・レビュー・実装'],
        ['docs/chapter2/implementation-testing.md', '実装とテスト'],
        ['docs/chapter2/git-pr-workflow.md', 'Git連携とPR']
    ] },
    { name: '第3章', course: true, pages: [
        ['docs/chapter3/team-development-setup.md', 'チーム開発セットアップ'],
        ['docs/chapter3/steering-management.md', 'Steering管理戦略'],
        ['docs/chapter3/context-memory-management.md', 'コンテキスト管理']
    ] },
    { name: '機能リファレンス', pages: [
        ['docs/features/autonomy-modes.md', '権限モード'],
        ['docs/features/chat-context.md', 'Chat Context'],
        ['docs/features/specs-workflow.md', 'Specs'],
        ['docs/features/steering-advanced.md', 'Steering'],
        ['docs/features/hooks-guide.md', 'Hooks'],
        ['docs/features/mcp-configuration.md', 'MCP設定']
    ] },
    { name: '困ったとき', pages: [
        ['docs/troubleshooting/common-issues.md', 'よくある問題'],
        ['docs/troubleshooting/faq.md', 'FAQ']
    ] }
];

const ROOT = path.resolve(__dirname, '..');
const START = '<!-- footer:start 自動生成。変更は scripts/update-footers.js -->';
const END = '<!-- footer:end -->';
const CHARS_PER_MINUTE = 500;

const bar = (done, total) => '■'.repeat(done) + '□'.repeat(total - done);

function splitFooter(text, file) {
    const start = text.indexOf(START);
    const end = text.indexOf(END);
    if (start === -1 && end === -1) return text.trimEnd();
    if (start === -1 || end < start || text.slice(end + END.length).trim()) {
        throw new Error(`${file}: フッターの目印が壊れているか、フッターの後に本文があります`);
    }
    return text.slice(0, start).trimEnd();
}

function readingMinutes(body) {
    const prose = body
        .replace(/^ *(`{3,})[^\n]*\n[\s\S]*?^ *\1`* *$/gm, '')
        .replace(/\]\([^)]*\)/g, ']')
        .replace(/\s/g, '');
    return Math.max(1, Math.ceil(prose.length / CHARS_PER_MINUTE));
}

function buildFooter(body, page, group, course) {
    const sequence = group.course ? course : group.pages;
    const index = sequence.indexOf(page);
    const inGroup = group.pages.indexOf(page) + 1;
    const link = ([file, title], before, after) =>
        `[${before}${title}${after}](${path.posix.relative(path.posix.dirname(page[0]), file)})`;

    const status = [`**${group.name}** ${inGroup} / ${group.pages.length} ${bar(inGroup, group.pages.length)}`];
    if (group.course) status.push(`**全体** ${index + 1} / ${course.length} ${bar(index + 1, course.length)}`);
    status.push(`**読む時間の目安** 約${readingMinutes(body)}分（演習を除く）`);

    const heading = body.match(/^# (.+)$/m)[1];
    return [
        START,
        '',
        '---',
        '',
        status.map(item => `- ${item}`).join('\n'),
        '',
        '| 前のページ | 目次 | 次のページ |',
        '|:---|:---:|---:|',
        `| ${index > 0 ? link(sequence[index - 1], '← ', '') : 'なし'} ` +
            `| ${link(['README.md', '目次'], '🏠 ', '')} ` +
            `| ${index < sequence.length - 1 ? link(sequence[index + 1], '', ' →') : 'なし'} |`,
        '',
        `[↑ このページの先頭へ戻る](#${new GithubSlugger().slug(heading)})`,
        '',
        END
    ].join('\n');
}

function main() {
    const check = process.argv.includes('--check');
    const course = GROUPS.filter(group => group.course).flatMap(group => group.pages);
    const listed = new Set(GROUPS.flatMap(group => group.pages.map(([file]) => file)));
    const outdated = [];

    for (const entry of fs.readdirSync(path.join(ROOT, 'docs'), { recursive: true })) {
        const file = path.posix.join('docs', entry.split(path.sep).join('/'));
        if (file.endsWith('.md') && !listed.has(file)) {
            throw new Error(`${file}: GROUPSに登録されていません`);
        }
    }

    for (const group of GROUPS) {
        for (const page of group.pages) {
            const fullPath = path.join(ROOT, page[0]);
            // Windowsで改行がCRLFになっていても、同じ内容として比べる
            const text = fs.readFileSync(fullPath, 'utf8').replace(/\r\n/g, '\n');
            const body = splitFooter(text, page[0]);
            const updated = `${body}\n\n${buildFooter(body, page, group, course)}\n`;
            if (updated === text) continue;
            outdated.push(page[0]);
            if (!check) fs.writeFileSync(fullPath, updated);
        }
    }

    if (check && outdated.length > 0) {
        console.error(`フッターが古いページがあります。npm run docs:footer を実行してください。\n${outdated.join('\n')}`);
        process.exit(1);
    }
    console.log(check ? '✅ フッターは最新です' : `✅ ${outdated.length}件のフッターを更新しました`);
}

main();
