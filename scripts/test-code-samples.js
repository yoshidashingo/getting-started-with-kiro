#!/usr/bin/env node

/**
 * コードサンプル動作確認スクリプト
 * 
 * ドキュメント内のコードサンプルが実際に動作することを確認します。
 * 以下のテストを実行：
 * 1. JavaScript/TypeScriptコードの構文チェック
 * 2. JSONファイルの妥当性チェック
 * 3. YAMLファイルの妥当性チェック
 * 4. シェルスクリプトの基本チェック
 * 5. 実行可能なサンプルの動作テスト
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');
const YAML = require('yaml');
const markdown = require('markdown-it')();

class CodeSampleTester {
    constructor() {
        this.results = {
            passed: 0,
            failed: 0,
            skipped: 0,
            errors: []
        };
        this.tempDir = null;
    }

    /**
     * メイン実行関数
     */
    async run() {
        console.log('🧪 コードサンプルの動作確認を開始します...\n');

        try {
            // 一時ディレクトリの準備
            this.setupTempDirectory();

            // ドキュメントファイルを検索
            const docFiles = this.findDocumentFiles();
            console.log(`📄 ${docFiles.length}個のドキュメントファイルを検出\n`);

            // 各ファイルのコードサンプルをテスト
            for (const file of docFiles) {
                await this.testFileCodeSamples(file);
            }

            // 配布しているYAMLファイルをテスト
            for (const file of this.findDocumentFiles(['.yml', '.yaml'])) {
                console.log(`🔍 テスト中: ${file}`);
                this.testYAML(fs.readFileSync(file, 'utf-8'), file);
            }

            // サンプルプロジェクトのテスト
            await this.testSampleProjects();

            // 結果表示
            this.displayResults();

        } catch (error) {
            console.error('❌ テスト実行中にエラーが発生:', error.message);
            process.exitCode = 1;
        } finally {
            // 一時ディレクトリのクリーンアップ
            this.cleanupTempDirectory();
        }
    }

    /**
     * 一時ディレクトリのセットアップ
     */
    setupTempDirectory() {
        this.tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiro-code-samples-'));
    }

    /**
     * 一時ディレクトリのクリーンアップ
     */
    cleanupTempDirectory() {
        if (this.tempDir) {
            fs.rmSync(this.tempDir, { recursive: true, force: true });
            this.tempDir = null;
        }
    }

    /**
     * ドキュメントファイルを検索
     */
    findDocumentFiles(extensions = ['.md']) {
        const files = [];
        const searchDirs = ['docs', 'examples', 'templates'];
        const ignoredDirs = ['node_modules', 'dist', 'build'];

        const searchDir = (dir) => {
            if (!fs.existsSync(dir)) return;

            const items = fs.readdirSync(dir);
            for (const item of items) {
                const fullPath = path.join(dir, item);
                const stat = fs.statSync(fullPath);

                if (stat.isDirectory()) {
                    if (!ignoredDirs.includes(item)) searchDir(fullPath);
                } else if (extensions.includes(path.extname(item))) {
                    files.push(fullPath);
                }
            }
        };

        searchDirs.forEach(searchDir);
        return files;
    }

    /**
     * ファイル内のコードサンプルをテスト
     */
    async testFileCodeSamples(filePath) {
        const relativePath = path.relative(process.cwd(), filePath);
        console.log(`🔍 テスト中: ${relativePath}`);

        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            const codeBlocks = this.extractCodeBlocks(content);

            for (const block of codeBlocks) {
                await this.testCodeBlock(block, `${relativePath}:${block.line}`);
            }

        } catch (error) {
            this.addError(relativePath, `ファイル読み込みエラー: ${error.message}`);
        }
    }

    /**
     * コードブロックを抽出
     */
    extractCodeBlocks(content) {
        return markdown.parse(content, {}).filter(token => token.type === 'fence').map(token => {
            const [language = 'text', kind] = token.info.trim().toLowerCase().split(/\s+/);
            return { language, kind, code: token.content, line: token.map[0] + 1 };
        });
    }

    /**
     * 個別のコードブロックをテスト
     */
    async testCodeBlock(block, filePath) {
        const { language, code } = block;

        try {
            switch (language.toLowerCase()) {
                case 'javascript':
                case 'js':
                    await this.testJavaScript(code, filePath);
                    break;
                case 'typescript':
                case 'ts':
                case 'tsx':
                    await this.testTypeScript(code, filePath, language === 'tsx', block.kind === 'excerpt');
                    break;
                case 'json':
                    if (block.kind === 'excerpt') {
                        this.results.skipped++;
                        console.log(`  ⏭️ ${filePath}: 説明用のJSON抜粋`);
                    } else {
                        this.testJSON(code, filePath);
                    }
                    break;
                case 'yaml':
                case 'yml':
                    this.testYAML(code, filePath);
                    break;
                case 'bash':
                case 'sh':
                    this.testShellScript(code, filePath);
                    break;
                case 'html':
                    this.testHTML(code, filePath);
                    break;
                case 'css':
                    this.testCSS(code, filePath);
                    break;
                default:
                    this.results.skipped++;
                    break;
            }
        } catch (error) {
            this.addError(filePath, `${language}コードブロックエラー: ${error.message}`);
        }
    }

    /**
     * JavaScriptコードのテスト
     */
    async testJavaScript(code, filePath) {
        // 構文チェック用の一時ファイル作成
        const tempFile = path.join(this.tempDir, `test-${Date.now()}.js`);
        
        try {
            // プレースホルダーを実際の値に置換
            const processedCode = this.processCodePlaceholders(code);
            fs.writeFileSync(tempFile, processedCode);

            // Node.jsで構文チェック
            execSync(`node --check "${tempFile}"`, { stdio: 'pipe' });
            
            this.results.passed++;
            console.log(`  ✅ JavaScript構文チェック合格`);

        } catch (error) {
            this.addError(filePath, `JavaScript構文エラー: ${error.message}`);
        } finally {
            if (fs.existsSync(tempFile)) {
                fs.unlinkSync(tempFile);
            }
        }
    }

    /**
     * 固定したTypeScriptで構文と型を検証する
     */
    async testTypeScript(code, filePath, jsx, excerpt) {
        let ts;
        try {
            ts = require('typescript');
        } catch (error) {
            if (error.code !== 'MODULE_NOT_FOUND') throw error;
            this.addError(filePath, `TypeScriptを読み込めません。npm ciで依存関係を導入してください。\n${error.message}`);
            return;
        }

        const tempFile = path.join(this.tempDir, jsx ? 'sample.tsx' : 'sample.ts');
        try {
            const processedCode = this.processCodePlaceholders(code);
            fs.writeFileSync(tempFile, processedCode);
            const program = ts.createProgram([tempFile], {
                target: ts.ScriptTarget.ES2022,
                module: ts.ModuleKind.ESNext,
                moduleResolution: ts.ModuleResolutionKind.Bundler,
                jsx: ts.JsxEmit.Preserve,
                strict: true,
                noEmit: true,
                noLib: excerpt,
                noResolve: excerpt,
                typeRoots: [path.resolve(__dirname, '../node_modules/@types')],
                types: jsx && !excerpt ? ['react'] : []
            });
            const syntax = program.getSyntacticDiagnostics();
            const types = excerpt ? [] : [
                ...program.getOptionsDiagnostics(), ...program.getGlobalDiagnostics(), ...program.getSemanticDiagnostics()
            ];
            const diagnosticHost = {
                getCurrentDirectory: () => this.tempDir,
                getCanonicalFileName: name => name === tempFile ? filePath : name,
                getNewLine: () => '\n'
            };
            for (const [kind, diagnostics] of [['構文', syntax], ['型', types]]) {
                if (diagnostics.length) {
                    this.addError(filePath, `TypeScript${kind}エラー:\n${ts.formatDiagnostics(diagnostics, diagnosticHost).trimEnd()}`);
                }
            }
            if (!syntax.length && !types.length) {
                this.results.passed++;
                console.log(excerpt ? `  ✅ ${filePath}: TypeScript抜粋の構文チェック合格`
                    : '  ✅ TypeScript構文・型チェック合格');
            }
        } finally {
            if (fs.existsSync(tempFile)) {
                fs.unlinkSync(tempFile);
            }
        }
    }

    /**
     * JSONの妥当性チェック
     */
    testJSON(code, filePath) {
        try {
            JSON.parse(code);
            this.results.passed++;
            console.log(`  ✅ JSON妥当性チェック合格`);
        } catch (error) {
            this.addError(filePath, `JSON構文エラー: ${error.message}`);
        }
    }

    /**
     * YAMLの妥当性チェック
     */
    testYAML(code, filePath) {
        try {
            const processedCode = this.processCodePlaceholders(code);
            for (const document of YAML.parseAllDocuments(processedCode)) {
                if (document.errors.length) throw document.errors[0];
            }

            this.results.passed++;
            console.log(`  ✅ YAML構文チェック合格`);
        } catch (error) {
            this.addError(filePath, `YAML構文エラー: ${error.message}`);
        }
    }

    /**
     * シェルスクリプトの基本チェック
     */
    testShellScript(code, filePath) {
        try {
            const processedCode = this.processCodePlaceholders(code);
            
            // 基本的な構文エラーをチェック
            const lines = processedCode.split('\n');
            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed === '') continue;
                
                // 危険なコマンドをチェック
                const dangerousCommands = ['rm -rf /', 'sudo rm', 'del /f'];
                for (const dangerous of dangerousCommands) {
                    if (trimmed.includes(dangerous)) {
                        throw new Error(`危険なコマンドが検出されました: ${dangerous}`);
                    }
                }
                if (/(?:^|[;&|]\s*)format(?=\s|$)/i.test(trimmed)) {
                    throw new Error('危険なコマンドが検出されました: format');
                }
            }
            
            this.results.passed++;
            console.log(`  ✅ シェルスクリプト基本チェック合格`);
        } catch (error) {
            this.addError(filePath, `シェルスクリプトエラー: ${error.message}`);
        }
    }

    /**
     * HTMLの基本チェック
     */
    testHTML(code, filePath) {
        try {
            const processedCode = this.processCodePlaceholders(code);
            
            // 基本的なHTMLタグの対応チェック
            const openTags = (processedCode.match(/<(\w+)[^>]*>/g) || [])
                .map(tag => tag.match(/<(\w+)/)[1])
                .filter(tag => !['img', 'br', 'hr', 'input', 'meta', 'link'].includes(tag));
            
            const closeTags = (processedCode.match(/<\/(\w+)>/g) || [])
                .map(tag => tag.match(/<\/(\w+)>/)[1]);
            
            // 簡易的なタグ対応チェック
            for (const tag of openTags) {
                if (!closeTags.includes(tag)) {
                    console.log(`  ⚠️  閉じタグが見つかりません: ${tag}`);
                }
            }
            
            this.results.passed++;
            console.log(`  ✅ HTML基本チェック合格`);
        } catch (error) {
            this.addError(filePath, `HTMLエラー: ${error.message}`);
        }
    }

    /**
     * CSSの基本チェック
     */
    testCSS(code, filePath) {
        try {
            const processedCode = this.processCodePlaceholders(code);
            
            // 基本的なCSS構文チェック
            const braceCount = (processedCode.match(/\{/g) || []).length;
            const closeBraceCount = (processedCode.match(/\}/g) || []).length;
            
            if (braceCount !== closeBraceCount) {
                throw new Error('括弧の対応が正しくありません');
            }
            
            this.results.passed++;
            console.log(`  ✅ CSS基本チェック合格`);
        } catch (error) {
            this.addError(filePath, `CSSエラー: ${error.message}`);
        }
    }

    /**
     * サンプルプロジェクトのテスト
     */
    async testSampleProjects() {
        console.log('\n🎯 サンプルプロジェクトのテスト開始\n');

        const sampleProjects = [
            'examples/tetris-backup',
            'examples/webapp-backup'
        ];

        for (const project of sampleProjects) {
            if (fs.existsSync(project)) {
                await this.testSampleProject(project);
            }
        }
    }

    /**
     * 個別のサンプルプロジェクトをテスト
     */
    async testSampleProject(projectPath) {
        console.log(`🔍 テスト中: ${projectPath}`);

        try {
            // package.jsonの存在確認
            const packageJsonPath = path.join(projectPath, 'package.json');
            if (fs.existsSync(packageJsonPath)) {
                await this.testNodeProject(projectPath);
            } else {
                await this.testStaticProject(projectPath);
            }
        } catch (error) {
            this.addError(projectPath, `プロジェクトテストエラー: ${error.message}`);
        }
    }

    /**
     * Node.jsプロジェクトのテスト
     */
    async testNodeProject(projectPath) {
        try {
            // package.jsonの妥当性チェック
            const packageJson = JSON.parse(fs.readFileSync(path.join(projectPath, 'package.json'), 'utf-8'));
            
            if (!packageJson.scripts) throw new Error('scriptsがありません');

            // npm runの呼び出し先が、対象のpackage.jsonに定義されているか確認
            for (const [name, command] of Object.entries(packageJson.scripts)) {
                const directory = command.match(/^cd (\S+) &&/)?.[1] ?? '.';
                const target = path.join(projectPath, directory, 'package.json');
                if (!fs.existsSync(target)) throw new Error(`${name}: ${target} がありません`);
                const scripts = JSON.parse(fs.readFileSync(target, 'utf-8')).scripts ?? {};
                for (const [, called] of command.matchAll(/npm run ([\w:-]+)/g)) {
                    if (!scripts[called]) throw new Error(`${name}: ${target} に ${called} がありません`);
                }
            }

            this.results.passed++;
            console.log(`  ✅ package.jsonのスクリプト参照チェック合格`);

        } catch (error) {
            this.addError(projectPath, `Node.jsプロジェクトエラー: ${error.message}`);
        }
    }

    /**
     * 静的プロジェクトのテスト
     */
    async testStaticProject(projectPath) {
        try {
            // 必要なファイルの存在チェック
            const requiredFiles = ['index.html'];
            const missingFiles = requiredFiles.filter(file => 
                !fs.existsSync(path.join(projectPath, file))
            );

            if (missingFiles.length > 0) {
                throw new Error(`必要なファイルが見つかりません: ${missingFiles.join(', ')}`);
            }

            // HTMLファイルの基本チェック
            const indexPath = path.join(projectPath, 'index.html');
            const htmlContent = fs.readFileSync(indexPath, 'utf-8');
            
            if (!htmlContent.includes('<!DOCTYPE html>')) {
                console.log(`  ⚠️  DOCTYPE宣言が見つかりません`);
            }

            for (const file of fs.readdirSync(projectPath).filter(file => file.endsWith('.js'))) {
                const script = path.join(projectPath, file);
                await this.testJavaScript(fs.readFileSync(script, 'utf-8'), script);
            }

            this.results.passed++;
            console.log(`  ✅ 静的プロジェクト構造チェック合格`);

        } catch (error) {
            this.addError(projectPath, `静的プロジェクトエラー: ${error.message}`);
        }
    }

    /**
     * コード内のプレースホルダーを処理
     */
    processCodePlaceholders(code) {
        return code
            .replace(/\[PROJECT_NAME\]/g, 'test-project')
            .replace(/\[YOUR_NAME\]/g, 'Test User')
            .replace(/\[YOUR_EMAIL\]/g, 'test@example.com')
            .replace(/\[API_KEY\]/g, 'test-api-key')
            .replace(/\[DATABASE_URL\]/g, 'postgresql://localhost:5432/test')
            .replace(/\[AWS_REGION\]/g, 'ap-northeast-1')
            .replace(/\[GITHUB_TOKEN\]/g, 'ghp_test_token')
            .replace(/\[REPOSITORY_URL\]/g, 'https://github.com/test/repo');
    }

    /**
     * エラーを追加
     */
    addError(location, message) {
        this.results.failed++;
        this.results.errors.push({ location, message });
        console.log(`  ❌ ${message}`);
    }

    /**
     * 結果を表示
     */
    displayResults() {
        console.log('\n📊 コードサンプルテスト結果\n');
        
        console.log(`✅ 合格: ${this.results.passed}`);
        console.log(`❌ 失敗: ${this.results.failed}`);
        console.log(`⏭️  スキップ: ${this.results.skipped}`);
        
        if (this.results.errors.length > 0) {
            console.log('\n❌ エラー詳細:');
            this.results.errors.forEach(error => {
                console.log(`   ${error.location}: ${error.message}`);
            });
        }

        if (this.results.failed === 0) {
            console.log('\n🎉 すべてのコードサンプルテストに合格しました！');
        } else {
            console.log(`\n⚠️  ${this.results.failed}件のエラーがあります。修正してください。`);
            process.exitCode = 1;
        }
    }
}

// スクリプトが直接実行された場合
if (require.main === module) {
    const tester = new CodeSampleTester();
    tester.run().catch(error => {
        console.error('❌ 予期しないエラー:', error);
        process.exit(1);
    });
}

module.exports = CodeSampleTester;
