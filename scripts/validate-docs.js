#!/usr/bin/env node

/**
 * ドキュメント品質検証スクリプト
 * 
 * このスクリプトは以下の検証を行います：
 * 1. 内部リンクの検証
 * 2. 外部リンクの検証
 * 3. 画像リンクの検証
 * 4. コードブロックの構文チェック
 * 5. マークダウン構文の検証
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const GithubSlugger = require('github-slugger');
const markdown = require('markdown-it')({ html: true });

class DocumentValidator {
    constructor() {
        this.errors = [];
        this.warnings = [];
        this.checkedUrls = new Map();
        this.baseDir = process.cwd();
    }

    /**
     * メイン実行関数
     */
    async validate() {
        console.log('📚 ドキュメント品質検証を開始します...\n');

        try {
            // Markdownファイルを検索
            const markdownFiles = this.findMarkdownFiles();
            console.log(`📄 ${markdownFiles.length}個のMarkdownファイルを検出しました\n`);

            // 各ファイルを検証
            for (const file of markdownFiles) {
                await this.validateFile(file);
            }

            // 結果を表示
            this.displayResults();

        } catch (error) {
            console.error('❌ 検証中にエラーが発生しました:', error.message);
            process.exit(1);
        }
    }

    /**
     * Markdownファイルを再帰的に検索
     */
    findMarkdownFiles() {
        const files = [];
        
        const searchDir = (dir) => {
            const items = fs.readdirSync(dir);
            
            for (const item of items) {
                const fullPath = path.join(dir, item);
                const stat = fs.statSync(fullPath);
                
                if (stat.isDirectory()) {
                    // 除外ディレクトリをスキップ
                    if (!['node_modules', '.git', 'dist', 'build', '_site'].includes(item)) {
                        searchDir(fullPath);
                    }
                } else if (item.endsWith('.md')) {
                    files.push(fullPath);
                }
            }
        };

        searchDir(this.baseDir);
        return files;
    }

    /**
     * 単一ファイルの検証
     */
    async validateFile(filePath) {
        const relativePath = path.relative(this.baseDir, filePath);
        console.log(`🔍 検証中: ${relativePath}`);

        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            
            // 各種検証を実行
            this.validateMarkdownSyntax(filePath, content);
            const tokens = markdown.parse(content, {});
            await this.validateLinks(filePath, tokens);
            this.validateCodeBlocks(filePath, tokens);
            
        } catch (error) {
            this.addError(filePath, null, `ファイル読み込みエラー: ${error.message}`);
        }
    }

    /**
     * Markdown構文の検証
     */
    validateMarkdownSyntax(filePath, content) {
        const lines = content.split('\n');
        
        lines.forEach((line, index) => {
            const lineNum = index + 1;
            
            // 見出しレベルの検証
            const headingMatch = line.match(/^(#{1,6})\s/);
            if (headingMatch) {
                const level = headingMatch[1].length;
                if (level > 4) {
                    this.addWarning(filePath, lineNum, `見出しレベル${level}は推奨されません（h4以下を推奨）`);
                }
            }
            
            // リストのインデントチェック
            if (line.match(/^\s*[-*+]\s/) || line.match(/^\s*\d+\.\s/)) {
                const indent = line.match(/^(\s*)/)[1].length;
                if (indent % 2 !== 0) {
                    this.addWarning(filePath, lineNum, 'リストのインデントは2の倍数を推奨します');
                }
            }
            
            // 長すぎる行の検出
            if (line.length > 120) {
                this.addWarning(filePath, lineNum, `行が長すぎます (${line.length}文字)`);
            }
        });
    }

    /**
     * リンクの検証
     */
    async validateLinks(filePath, tokens) {
        const externalLinks = [];
        for (const token of tokens.filter(token => token.type === 'inline')) {
            const line = (token.map?.[0] ?? 0) + 1;
            for (const child of token.children) {
                const isImage = child.type === 'image';
                if (!isImage && child.type !== 'link_open') continue;
                const url = child.attrGet(isImage ? 'src' : 'href');
                if (isImage && !child.content.trim()) {
                    this.addWarning(filePath, line, `画像にalt属性がありません: ${url}`);
                }
                if (/^(https?:)?\/\//i.test(url)) {
                    const absoluteUrl = url.startsWith('//') ? `https:${url}` : url;
                    externalLinks.push(this.validateExternalLink(filePath, line, absoluteUrl));
                } else if (!/^[a-z][a-z\d+.-]*:/i.test(url)) {
                    this.validateInternalLink(filePath, line, url);
                }
            }
        }
        await Promise.all(externalLinks);
    }

    /**
     * 内部リンクの検証
     */
    validateInternalLink(filePath, line, linkUrl) {
        const [location, fragment] = linkUrl.split('#', 2);
        let targetPath;
        let anchor;
        let label;
        try {
            const target = decodeURIComponent(location.split('?')[0]);
            targetPath = target.startsWith('/') ? path.resolve(this.baseDir, `.${target}`)
                : target ? path.resolve(path.dirname(filePath), target) : filePath;
            anchor = fragment === undefined ? '' : decodeURIComponent(fragment);
            label = decodeURI(linkUrl);
        } catch (error) {
            this.addError(filePath, line, `内部リンクを解釈できません: ${linkUrl} (${error.message})`);
            return;
        }
        if (!fs.existsSync(targetPath)) {
            this.addError(filePath, line, `内部リンクが無効です: ${label}`);
            return;
        }
        if (anchor && fs.statSync(targetPath).isDirectory()) {
            targetPath = path.join(targetPath, 'README.md');
        }
        if (anchor && !this.hasAnchor(targetPath, anchor)) {
            this.addError(filePath, line, `アンカーリンクが無効です: ${label}`);
        }
    }

    /**
     * 外部リンクの検証
     */
    async validateExternalLink(filePath, line, url) {
        if (!this.checkedUrls.has(url)) {
            this.checkedUrls.set(url, this.checkUrl(url));
        }

        try {
            const status = await this.checkedUrls.get(url);
            if (status === 404 || status === 410) {
                this.addError(filePath, line, `外部リンクが無効です: ${url} (HTTP ${status})`);
            } else if (status < 200 || status >= 300) {
                this.addWarning(filePath, line, `外部リンクを確認できません: ${url} (HTTP ${status})`);
            }
        } catch (error) {
            this.addWarning(filePath, line, `外部リンクを確認できません: ${url} (${error.message || error.code || error.name})`);
        }
    }

    /**
     * アンカーリンクの検証
     */
    hasAnchor(targetPath, anchor) {
        if (!/\.(md|html?|svg)$/i.test(targetPath) || !fs.existsSync(targetPath)) return false;
        const content = fs.readFileSync(targetPath, 'utf-8');
        const isAnchor = html => [...html.matchAll(/<[^>]+\b(?:id|name)\s*=\s*["']([^"']+)["']/gi)]
            .some(match => match[1] === anchor);
        if (!/\.md$/i.test(targetPath)) return isAnchor(content);

        const tokens = markdown.parse(content, {});
        const slugger = new GithubSlugger();
        for (const [index, token] of tokens.entries()) {
            if (token.type === 'heading_open') {
                const heading = tokens[index + 1].children.filter(part => part.type !== 'html_inline')
                    .map(part => part.content).join('');
                if (slugger.slug(heading) === anchor) return true;
            }
            if (token.type === 'html_block' && isAnchor(token.content)) return true;
            if (token.type === 'inline' && token.children.some(child =>
                child.type === 'html_inline' && isAnchor(child.content))) return true;
        }
        return false;
    }

    /**
     * URLの有効性をチェック
     */
    checkUrl(url, redirects = 0) {
        return new Promise((resolve, reject) => {
            const client = url.startsWith('https:') ? https : http;
            const req = client.get(url, { timeout: 5000 }, res => {
                res.resume();
                const { statusCode, headers } = res;
                if (statusCode >= 300 && statusCode < 400 && headers.location) {
                    if (redirects >= 5) {
                        reject(new Error('リダイレクト先を確認できません'));
                        return;
                    }
                    try {
                        const next = new URL(headers.location, url);
                        if (!['http:', 'https:'].includes(next.protocol)) {
                            reject(new Error(`未対応のリダイレクト先: ${next.protocol}`));
                            return;
                        }
                        resolve(this.checkUrl(next.href, redirects + 1));
                    } catch (error) {
                        reject(error);
                    }
                    return;
                }
                resolve(statusCode);
            });
            req.on('error', reject);
            req.on('timeout', () => {
                req.destroy(new Error('タイムアウト'));
            });
        });
    }

    /**
     * コードブロックの検証
     */
    validateCodeBlocks(filePath, tokens) {
        const supportedLangs = [
            'javascript', 'js', 'typescript', 'ts', 'tsx', 'html', 'css',
            'json', 'yaml', 'yml', 'bash', 'sh', 'python', 'java',
            'markdown', 'md', 'sql', 'dockerfile', 'text', 'mermaid'
        ];
        for (const token of tokens.filter(token => token.type === 'fence' && token.info.trim())) {
            const line = token.map[0] + 1;
            const [language, kind] = token.info.trim().toLowerCase().split(/\s+/);
            if (!supportedLangs.includes(language)) {
                this.addWarning(filePath, line, `未知の言語指定: ${language}`);
            }
            if (language === 'json' && kind === 'excerpt') {
                console.log(`  ⏭️ ${path.relative(this.baseDir, filePath)}:${line}: 説明用のJSON抜粋`);
                continue;
            }
            this.validateCodeSyntax(filePath, line, language, token.content);
        }
    }

    /**
     * コード構文の基本チェック
     */
    validateCodeSyntax(filePath, line, language, code) {
        switch (language) {
            case 'json':
                try {
                    JSON.parse(code);
                } catch (error) {
                    this.addError(filePath, line, `JSONコードブロックの構文エラー: ${error.message}`);
                }
                break;
                
            case 'javascript':
            case 'js':
                // 基本的な構文チェック
                if (code.includes('console.log') && !code.includes(';')) {
                    this.addWarning(filePath, line, 'JSコードブロック: セミコロンの使用を推奨');
                }
                break;
        }
    }

    /**
     * エラーを追加
     */
    addError(filePath, lineNum, message) {
        const relativePath = path.relative(this.baseDir, filePath);
        const location = lineNum ? `${relativePath}:${lineNum}` : relativePath;
        this.errors.push({ location, message: message || lineNum });
    }

    /**
     * 警告を追加
     */
    addWarning(filePath, lineNum, message) {
        const relativePath = path.relative(this.baseDir, filePath);
        const location = lineNum ? `${relativePath}:${lineNum}` : relativePath;
        this.warnings.push({ location, message: message || lineNum });
    }

    /**
     * 結果を表示
     */
    displayResults() {
        console.log('\n📊 検証結果\n');
        
        if (this.errors.length === 0 && this.warnings.length === 0) {
            console.log('✅ すべての検証に合格しました！');
            return;
        }
        
        if (this.errors.length > 0) {
            console.log(`❌ エラー (${this.errors.length}件):`);
            this.errors.forEach(error => {
                console.log(`   ${error.location}: ${error.message}`);
            });
            console.log();
        }
        
        if (this.warnings.length > 0) {
            console.log(`⚠️  警告 (${this.warnings.length}件):`);
            this.warnings.forEach(warning => {
                console.log(`   ${warning.location}: ${warning.message}`);
            });
            console.log();
        }
        
        // 終了コードを設定
        if (this.errors.length > 0) {
            process.exit(1);
        }
    }
}

// スクリプトが直接実行された場合
if (require.main === module) {
    const validator = new DocumentValidator();
    validator.validate().catch(error => {
        console.error('❌ 予期しないエラー:', error);
        process.exit(1);
    });
}

module.exports = DocumentValidator;
