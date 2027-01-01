# MCP設定例集

このディレクトリには、様々なMCPサーバーの設定例が含まれています。

## 利用可能な設定例

### 1. AWS Documentation MCP
- **ファイル**: `aws-documentation-mcp.json`
- **用途**: AWSサービスのドキュメント参照
- **必要な準備**: `uv`のインストール

### 2. Playwright MCP
- **ファイル**: `playwright-mcp.json`
- **用途**: ブラウザ自動テスト
- **必要な準備**: Node.js 20以上（`npx`で[公式パッケージ](https://github.com/microsoft/playwright-mcp)を起動）

### 3. GitHub MCP
- **ファイル**: `github-mcp.json`
- **用途**: GitHubリポジトリやIssueの参照（読み取り専用）
- **必要な準備**: GitHubの個人アクセストークン
- 接続先は[GitHub公式のリモートサーバー](https://github.com/github/github-mcp-server)です。

### 4. 複数MCP統合設定
- **ファイル**: `multiple-mcp-servers.json`
- **用途**: 複数のMCPサーバーを同時使用

## 使用方法

### 1. 設定ファイルのコピー

```bash
mkdir -p .kiro/settings
# 既存の設定がある場合は「n」と答え、mcpServersの中身だけを手で追加する
cp -i examples/mcp-examples/aws-documentation-mcp.json .kiro/settings/mcp.json
```

全プロジェクトで使うサーバーは、`~/.kiro/settings/mcp.json`に書きます。両方に同じ名前のサーバーがあれば、ワークスペース側が優先されます。

### 2. 必要に応じて編集

コマンドパレットで「Kiro: Open workspace MCP config (JSON)」を実行すると、設定ファイルが開きます。

### 3. Kiroで確認

設定ファイルを保存すると、Kiroが自動的に設定を読み込みます。

## 前提条件

### uvのインストール

AWS Documentation MCPは`uvx`コマンドで起動します。Playwright MCPとGitHub MCPには不要です。

```bash
# macOS / Linux
curl -LsSf https://astral.sh/uv/install.sh | sh

# Homebrew
brew install uv

# インストール確認
uv --version
uvx --version
```

### 環境変数の設定

GitHub MCPには個人アクセストークンが必要です。[fine-grained token](https://github.com/settings/personal-access-tokens/new)を、対象リポジトリと読み取り権限だけに絞って作成してください。

1. 環境変数`GITHUB_PERSONAL_ACCESS_TOKEN`に設定し、その環境からKiroを起動します。
2. Kiroの設定で「Mcp Approved Env Vars」を検索し、この変数名を許可します。許可していない変数は展開されません。

トークンを設定ファイルに直接書いたり、コミットしたりしないでください。

## トラブルシューティング

### MCPサーバーが起動しない

```bash
# 1. uvのインストール確認
uv --version

# 2. MCPサーバーの手動実行テスト（入力待ちになれば起動成功。Ctrl+Cで終了）
uvx awslabs.aws-documentation-mcp-server@latest

# 3. 設定ファイルの構文確認
python3 -m json.tool .kiro/settings/mcp.json
```

### ツールが認識されない

1. KiroパネルのMCPサーバー一覧で接続状態を確認
2. `disabled`が`false`になっているか確認
3. `disabledTools`に対象のツールが入っていないか確認
4. 出力パネルの「Kiro - MCP Logs」でエラーを確認

`autoApprove`は承認を省くツールの一覧です。空でもツールは認識されます。

## 詳細情報

各MCPサーバーの詳細な使用方法については、以下を参照してください：

- [MCP設定完全ガイド](../../docs/features/mcp-configuration.md)
- [AWS MCP設定](../../docs/chapter2/aws-mcp-setup.md)
- [Playwright MCPテスト](../../docs/chapter1/playwright-mcp-testing.md)
