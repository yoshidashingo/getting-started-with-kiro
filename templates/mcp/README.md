# MCP設定テンプレート

Model Context Protocol（MCP）の設定テンプレート集です。プロジェクトの種類や開発環境に応じて適切なテンプレートを選択してください。

## 📁 テンプレート一覧

- [basic-mcp.json](basic-mcp.json) はAWSドキュメントを調べる最小構成です。
- [web-development.json](web-development.json) はWeb開発向けです。
- [basic-mcp-template.json](basic-mcp-template.json) は別のAPIやクラウドサービス向けに自分で設定を作るひな形です。

## 🚀 使用方法

### 1. テンプレートの選択

プロジェクトに最適なテンプレートを選択：

```bash
mkdir -p .kiro/settings
# 既存設定がある場合は上書きを断り、必要なサーバーだけを追加する
cp -i templates/mcp/web-development.json .kiro/settings/mcp.json
```

### 2. 設定のカスタマイズ

テンプレートをプロジェクトに合わせて調整：

```json
{
  "mcpServers": {
    "awslabs.aws-documentation-mcp-server": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"],
      "env": {
        "FASTMCP_LOG_LEVEL": "ERROR",
        "AWS_DOCUMENTATION_PARTITION": "aws"
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

### 3. 設定の確認

```bash
# 設定ファイルの構文チェック
python3 -m json.tool .kiro/settings/mcp.json
```

ファイルを保存すると、Kiroが自動で再接続します。

## 📋 テンプレート詳細

### basic-mcp.json
最小限の設定で、学習や小規模プロジェクトに適用。

**含まれるMCPサーバー:**
- AWS Documentation MCP

**適用場面:**
- Kiroの学習
- 個人プロジェクト
- プロトタイプ開発

### basic-mcp-template.json

サーバー名や起動コマンドを自分の環境に合わせます。認証情報はファイルに直書きせず、接続先と許可する操作を確認してから有効にします。

### web-development.json
Webアプリケーション開発に特化した設定。

**含まれるMCPサーバー:**
- AWS Documentation MCP
- GitHub MCP（公式リモートサーバー、読み取り専用）
- Playwright MCP（公式npmパッケージ、Node.js 20以上）

GitHub MCPには環境変数`GITHUB_PERSONAL_ACCESS_TOKEN`が必要です。Kiroの設定「Mcp Approved Env Vars」でこの変数名も許可します。データベースやDocker用のサーバーは、提供元と権限を確かめてから追加してください。

**適用場面:**
- フルスタックWeb開発
- SPA開発
- PWA開発

## 🔧 カスタマイズ方法

### 環境変数の設定

既存サーバーの`env`に取り込む設定の抜粋です。

```json excerpt
{
  "mcpServers": {
    "server-name": {
      "env": {
        "FASTMCP_LOG_LEVEL": "DEBUG",  // 調査時だけDEBUG、普段はERROR
        "AWS_REGION": "[AWS_REGION]",
        "CUSTOM_CONFIG": "[YOUR_VALUE]"
      }
    }
  }
}
```

### autoApproveの設定

既存サーバーの`autoApprove`に取り込む設定の抜粋です。

```json excerpt
{
  "mcpServers": {
    "server-name": {
      "autoApprove": [
        "safe_operation_1",
        "safe_operation_2"
      ]
    }
  }
}
```

### 条件付き有効化

設定例では架空の`development-only-server`を有効にし、`production-server`を無効にしています。

```json
{
  "mcpServers": {
    "development-only-server": {
      "disabled": false,
      "command": "uvx",
      "args": ["dev-server@latest"]
    },
    "production-server": {
      "disabled": true,
      "command": "uvx",
      "args": ["prod-server@latest"]
    }
  }
}
```

## 🛠️ トラブルシューティング

### よくある問題

#### 1. MCPサーバーが起動しない

**症状:**
```
Error: Failed to start MCP server 'server-name'
```

**解決方法:**
```bash
# uvの確認
uv --version

# 手動でサーバーを起動してテスト
uvx server-package@latest

# 設定ファイルの構文確認
python3 -m json.tool .kiro/settings/mcp.json
```

#### 2. 権限エラー

**症状:**
```
Permission denied when executing MCP server
```

**解決方法:**
```bash
# 実行権限の確認
which uvx
ls -la $(which uvx)

# パスの設定
export PATH="$HOME/.local/bin:$PATH"
```

#### 3. 設定が反映されない

**症状:**
MCPサーバーの変更が反映されない

**解決方法:**
JSONの構文を確認し、ファイルを保存し直します。反映されない場合は、KiroパネルのMCPサーバー一覧から再接続し、出力パネルの「Kiro - MCP Logs」を確認してください。

## 📚 関連ドキュメント

- [Kiro MCP公式ドキュメント](https://kiro.dev/docs/mcp)
- [AWS Documentation MCP](https://awslabs.github.io/mcp/servers/aws-documentation-mcp-server)
- [GitHub MCP](https://github.com/github/github-mcp-server)
- [Playwright MCP](https://github.com/microsoft/playwright-mcp)

---

<div align="center">

| [← テンプレート一覧](../README.md) | [🏠 目次](../../README.md) |
|:---:|:---:|

</div>

---

### 🔗 関連リソース
- [🧪 Playwright MCPテスト](../../docs/chapter1/playwright-mcp-testing.md)
- [⚙️ AWS MCP設定](../../docs/chapter2/aws-mcp-setup.md)
- [🛠️ トラブルシューティング](../../docs/troubleshooting/common-issues.md)
