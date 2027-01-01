const assert = require('assert').strict;
const { spawnSync } = require('child_process');
const { once } = require('events');
const fs = require('fs');
const http = require('http');
const Module = require('module');
const os = require('os');
const path = require('path');

const CodeSampleTester = require('./test-code-samples');
const DocumentValidator = require('./validate-docs');

async function checkCodeSamples() {
    const tester = new CodeSampleTester();
    tester.setupTempDirectory();
    try {
        const examples = [
            ['typescript', 'const count: number = 1;', null],
            ['typescript', 'const count: number = "1";', /型エラー:[\s\S]*TS2322/],
            ['typescript', 'const count: = 1;', /構文エラー:[\s\S]*TS1110/],
            ['typescript excerpt', 'const item: ExistingAppType = createItem();', null],
            ['typescript excerpt', 'const item: = createItem();', /構文エラー:[\s\S]*TS1110/],
            ['json', '{"value": 1}', null],
            ['json', '{"value": }', /JSON構文エラー/],
            ['json excerpt', '{"value": 1 // 補足\n}', null],
            ['yaml', 'steps:\n   - run: npm test', null],
            ['yaml', 'on: push\non: pull_request', /YAML構文エラー.*unique/],
            ['yaml', 'on: [push', /YAML構文エラー/]
        ];
        for (const [info, code, expected] of examples) {
            const [block] = tester.extractCodeBlocks(`\`\`\`${info}\n${code}\n\`\`\``);
            const previous = tester.results.errors.length;
            await tester.testCodeBlock(block, 'fixture.md:1');
            if (expected) {
                assert.match(tester.results.errors[previous].message, expected);
            } else {
                assert.equal(tester.results.errors.length, previous);
            }
        }
        assert.equal(tester.results.passed, 4);
        assert.equal(tester.results.skipped, 1);

        const beforeShell = tester.results.errors.length;
        tester.testShellScript('git log --pretty=format:"%h %s"', 'fixture.md:8');
        assert.equal(tester.results.errors.length, beforeShell);
        tester.testShellScript('echo test && format C:', 'fixture.md:9');
        assert.match(tester.results.errors[beforeShell].message, /危険なコマンド.*format/);

        const project = path.join(tester.tempDir, 'project');
        fs.mkdirSync(path.join(project, 'node_modules'), { recursive: true });
        const packagePath = path.join(project, 'package.json');
        fs.writeFileSync(packagePath, '{"scripts": {"build": "tsc", "test": "npm run build"}}');
        const beforeProject = tester.results.errors.length;
        await tester.testNodeProject(project);
        assert.equal(tester.results.errors.length, beforeProject);
        fs.writeFileSync(packagePath, '{"scripts": {"test": "npm run build"}}');
        await tester.testNodeProject(project);
        assert.match(tester.results.errors[beforeProject].message, /build がありません/);

        const load = Module._load;
        Module._load = function (name, ...args) {
            if (name === 'typescript') {
                const error = new Error('Cannot find module typescript');
                error.code = 'MODULE_NOT_FOUND';
                throw error;
            }
            return load.call(this, name, ...args);
        };
        try {
            await tester.testCodeBlock({ language: 'ts', code: 'const count = 1;' }, 'fixture.md:10');
            assert.match(tester.results.errors.at(-1).message, /TypeScriptを読み込めません/);
        } finally {
            Module._load = load;
        }
    } finally {
        tester.cleanupTempDirectory();
    }
}

async function checkDocumentation(tempDir) {
    const server = http.createServer((request, response) => {
        if (request.url === '/timeout') return;
        if (request.url === '/redirect') response.writeHead(302, { Location: '/missing' });
        else if (request.url === '/missing') response.writeHead(404);
        else if (request.url === '/busy') response.writeHead(503);
        response.end();
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
        const url = `http://127.0.0.1:${server.address().port}`;
        const target = path.join(tempDir, 'target file.md');
        fs.writeFileSync(target, '# 設定方法\n\n## 再開\n\n## 再開\n');
        const source = path.join(tempDir, 'source.md');
        fs.writeFileSync(source, [
            '[正しい節](target%20file.md#設定方法)',
            '[重複見出しの2件目](target%20file.md#再開-1)',
            '[存在しない節](target%20file.md#未定義)',
            '[存在しないファイル](missing.md#未定義)',
            `[正常](${url}/ok)`,
            `[リンク切れ](${url}/redirect)`,
            `[一時的な障害](${url}/busy)`,
            `[タイムアウト](${url}/timeout)`,
            '```json excerpt\n{"value": 1 // 説明\n}\n```',
            '```json\n{"value": }\n```'
        ].join('\n\n'));

        const validator = new DocumentValidator();
        validator.baseDir = tempDir;
        await validator.validateFile(source);
        const errors = validator.errors.map(({ location, message }) => `${location}: ${message}`);
        assert.equal(errors.length, 4);
        assert(errors.some(error => /source\.md:5: アンカーリンク.*未定義/.test(error)));
        assert(errors.some(error => /source\.md:7: 内部リンク.*missing\.md/.test(error)));
        assert(errors.some(error => /外部リンクが無効.*HTTP 404/.test(error)));
        assert(errors.some(error => /JSONコードブロックの構文エラー/.test(error)));
        assert.equal(validator.warnings.length, 2);
        assert(validator.warnings.some(({ message }) => /確認できません.*HTTP 503/.test(message)));
        assert(validator.warnings.some(({ message }) => /確認できません.*タイムアウト/.test(message)));
    } finally {
        server.close();
        await once(server, 'close');
    }
}

function checkProcedures(tempDir) {
    const root = path.join(__dirname, '..');
    for (const directory of ['docs', 'examples', 'templates']) {
        fs.cpSync(path.join(root, directory), path.join(tempDir, directory), { recursive: true });
    }
    const validate = () => spawnSync(process.execPath, [path.join(__dirname, 'validate-procedures.js')], {
        cwd: tempDir, encoding: 'utf8'
    });
    const complete = validate();
    assert.equal(complete.status, 0, complete.stdout + complete.stderr);
    const dependency = path.join(tempDir, 'examples', 'node_modules', 'dependency');
    fs.mkdirSync(dependency, { recursive: true });
    fs.writeFileSync(path.join(dependency, 'README.md'), '# 依存パッケージ');
    assert.doesNotMatch(validate().stdout, /node_modules/);
    fs.unlinkSync(path.join(tempDir, 'examples', 'tetris-backup', 'script.js'));
    const missing = validate();
    assert.equal(missing.status, 1, missing.stdout + missing.stderr);
    assert.match(missing.stdout, /サンプルファイルが見つかりません: examples\/tetris-backup\/script\.js/);
}

async function main() {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiro-validator-tests-'));
    try {
        await checkCodeSamples();
        await checkDocumentation(tempDir);
        checkProcedures(tempDir);
        console.log('検証器の回帰テストに合格しました。');
    } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
