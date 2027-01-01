# MCP設定完全ガイド

## 概要

**MCP (Model Context Protocol)** は、Kiroと外部ツールやサービスを連携させるための標準プロトコルです。AWS Documentation、Playwright、GitHubなど、様々なサービスとKiroを統合できます。

## MCPの基本概念

### MCPとは

MCPは、AIモデルが外部のツールやデータソースにアクセスするための標準化されたプロトコルです。

**主な特徴:**
- 🔌 プラグイン形式で機能拡張
- 🔒 ツールごとに実行を承認できる
- 🚀 簡単なセットアップ
- 🌐 豊富なエコシステム

### MCPサーバーの種類

```mermaid
graph TD
    A[Kiro] --> B[MCP Protocol]
    B --> C[AWS Docs MCP]
    B --> D[Playwright MCP]
    B --> E[GitHub MCP]
    B --> F[Custom MCP]
    
    C --> G[AWS Documentation]
    D --> H[Browser Automation]
    E --> I[GitHub API]
    F --> J[Your Service]
    
    style B fill:#ff9800
```

## MCP設定ファイル

### 設定ファイルの場所

Kiroは2つのレベルでMCP設定を管理します：

#### 1. ワークスペースレベル

```
.kiro/settings/mcp.json
```

**用途:**
- プロジェクト固有のMCPサーバー
- チーム全体で共有する設定
- Gitで管理される設定

#### 2. ユーザーレベル

```
~/.kiro/settings/mcp.json
```

**用途:**
- 個人的なMCPサーバー
- 複数プロジェクトで共通の設定
- 個人用のサーバー設定（認証情報は環境変数で渡す）

### 設定のマージ

両方の設定ファイルが存在する場合：

```
最終設定 = ユーザーレベル設定 + ワークスペースレベル設定
```

**優先順位:**
- サーバー名が競合する場合、**ワークスペースレベルが優先**
- 期待されるMCPサーバーがワークスペースに定義されていない場合、ユーザーレベルで定義されている可能性がある

## 基本的な設定

### 設定ファイルの構造

```json
{
  "mcpServers": {
    "server-name": {
      "command": "実行コマンド",
      "args": ["引数のリスト"],
      "env": {
        "環境変数名": "値"
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

### 最小限の設定例

```json
{
  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"]
    }
  }
}
```

## uvxコマンドの使用

### uvxとは

`uvx`は、Pythonパッケージマネージャー`uv`に含まれるツールで、Pythonで作られたMCPサーバーの実行に使います。Node.jsで作られたサーバーには`npx`を使います。

**重要な特徴:**
- ✅ パッケージを自動的にダウンロードして実行
- ✅ `uv`をインストールすれば自動的に使用可能
- ❌ `uvx install <package>`のようなコマンドは存在しない

### uvのインストール

```bash
# macOS / Linux
curl -LsSf https://astral.sh/uv/install.sh | sh

# Homebrew
brew install uv

# Windows (PowerShell)
# powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"

# インストール確認
uv --version
uvx --version
```

### uvxの使用例

```json
{
  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": [
        "awslabs.aws-documentation-mcp-server@latest"
      ]
    }
  }
}
```

## 詳細な設定オプション

### command（ローカルサーバーで必須）

実行するコマンドを指定します。URLで接続するリモートサーバーでは、代わりに`url`と`headers`を書きます。

```json excerpt
{
  "command": "uvx"
}
```

**一般的な値:**
- `"uvx"`: Python MCPサーバー
- `"node"`: Node.js MCPサーバー
- `"npx"`: npm パッケージ
- カスタムスクリプトのパス

### args

コマンドに渡す引数のリストです。

```json excerpt
{
  "args": [
    "awslabs.aws-documentation-mcp-server@latest"
  ]
}
```

固定バージョンと最新版の指定例です。どちらか一方を選び、対象サーバーの`args`に設定します。

```json excerpt
{
  "args": [
    "package-name@1.2.3"    // 特定バージョン
  ]
}

{
  "args": [
    "package-name@latest"   // 最新バージョン
  ]
}
```

### env（オプション）

環境変数を設定します。

```json excerpt
{
  "env": {
    "FASTMCP_LOG_LEVEL": "ERROR",
    "AWS_DOCUMENTATION_PARTITION": "aws",
    "API_KEY": "${API_KEY}"
  }
}
```

使える環境変数はサーバーごとに異なります。サーバーの説明書で確認してください。`FASTMCP_LOG_LEVEL`は、FastMCPで作られたサーバーのログレベルです。

秘密情報は`${API_KEY}`のように書き、値は環境変数で渡します。Kiroの設定で「Mcp Approved Env Vars」を検索し、変数名を許可すると展開されます。

### requestTimeout（オプション）

1回のツール呼び出しを待つ上限を、ミリ秒で指定します。省略すると長時間の呼び出しも待ちます。

```json excerpt
{
  "requestTimeout": 30000
}
```

### disabled（オプション）

MCPサーバーの有効/無効を切り替えます。

```json excerpt
{
  "disabled": false  // 有効（デフォルト）
}

{
  "disabled": true   // 無効
}
```

**使用シーン:**
- 一時的にMCPサーバーを無効化
- デバッグ時の切り分け
- パフォーマンステスト

### autoApprove（オプション）

自動承認するツール名のリストです。

```json excerpt
{
  "autoApprove": []  // 全て手動承認（デフォルト）
}

{
  "autoApprove": [
    "read_documentation",
    "search_documentation"
  ]  // 指定したツールは自動承認
}
```

**セキュリティ考慮事項:**
- 最初は空にし、動作を確かめたツールだけを追加する
- 読み取り専用のツールにも危険はある。取得した文章に悪意のある指示が含まれることや、検索語に含めた社内情報が外部に送られることがある
- 書き込みや実行を伴うツールは自動承認しない

### disabledTools（オプション）

使わせないツール名のリストです。

```json excerpt
{
  "disabledTools": ["create_issue"]
}
```

## 主要なMCPサーバー設定例

### AWS Documentation MCP

```json
{
  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"],
      "env": {
        "FASTMCP_LOG_LEVEL": "ERROR",
        "AWS_DOCUMENTATION_PARTITION": "aws"
      },
      "disabled": false,
      "autoApprove": [
        "read_documentation",
        "search_documentation"
      ]
    }
  }
}
```

**利用可能なツール:**
- `read_documentation`: ドキュメントページの読み込み
- `search_documentation`: ドキュメントの検索
- `recommend`: コンテンツ推奨

**使用例:**
```
search_documentationを使ってAmazon S3のベストプラクティスを調べ、
参照したページのURLも教えてください。
```

### Playwright MCP

Node.js 20以上が必要です。

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"],
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

**利用可能なツール:**
- `browser_navigate`: ページへの移動
- `browser_snapshot`: ページの構造の取得
- `browser_click`: 要素のクリック
- `browser_type`: 文字の入力
- `browser_take_screenshot`: スクリーンショットの取得

**使用例:**
```
http://localhost:3000 をbrowser_navigateで開き、
ログインフォームの動作を確認してください。
```

### GitHub MCP

[GitHub公式のリモートサーバー](https://github.com/github/github-mcp-server)に接続します。URLの末尾の`/readonly`は読み取り専用を表します。

1. [fine-grained token](https://github.com/settings/personal-access-tokens/new)を作ります。対象のリポジトリと権限は、必要なものだけに絞ります。
2. 環境変数`GITHUB_PERSONAL_ACCESS_TOKEN`に設定し、その環境からKiroを起動します。
3. Kiroの設定「Mcp Approved Env Vars」で、この変数名を許可します。

```json
{
  "mcpServers": {
    "github": {
      "url": "https://api.githubcopilot.com/mcp/readonly",
      "headers": {
        "Authorization": "Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}"
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

**利用可能なツール:**
- `search_repositories`: リポジトリ検索
- `get_file_contents`: ファイル内容取得

IssueやPRを作る場合は、URLを`https://api.githubcopilot.com/mcp/`に変え、トークンに書き込み権限を追加します。書き込むツールは自動承認しないでください。

> ⚠️ **パッケージ名に注意**: 似た名前の第三者のパッケージにトークンを渡すと、漏えいする危険があります。必ず公式の説明書に書かれた接続先を使ってください。

## 複数MCPサーバーの設定

### 基本的な複数設定

```json
{
  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"],
      "env": {
        "FASTMCP_LOG_LEVEL": "ERROR"
      }
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    },
    "github": {
      "url": "https://api.githubcopilot.com/mcp/readonly",
      "headers": {
        "Authorization": "Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}"
      }
    }
  }
}
```

## MCPサーバーの管理

### 設定の反映

MCPサーバーの設定変更は自動的に反映されます：

1. **自動再接続**: 設定ファイル変更時に自動的に再接続
2. **手動再接続**: KiroパネルのMCPサーバー一覧から再接続
3. **Kiro再起動**: 通常は不要

### サーバーの状態を確認する

KiroパネルのMCPサーバー一覧で、接続状態と利用できるツールを確認できます。エラーの詳細は、出力パネルで「Kiro - MCP Logs」を選ぶと表示されます。

### コマンドパレットから設定ファイルを開く

`Cmd/Ctrl + Shift + P`でコマンドパレットを開き、次のコマンドを実行します。

- `Kiro: Open workspace MCP config (JSON)`
- `Kiro: Open user MCP config (JSON)`

`.kiro/settings/`と`~/.kiro/settings/`は、エージェントからの書き込みが禁止されています。Kiroに頼まず、自分で編集してください。

## MCPサーバーのテスト

### 基本的なテスト方法

1. 設定ファイルを保存し、MCPサーバー一覧で接続済みになったことを確認します。
2. ツール名を挙げて頼みます。

```
aws-docsのsearch_documentationを使って、S3のバージョニングを調べてください。
参照したページのURLも教えてください。
```

3. チャットに`search_documentation`の実行が表示され、AWSのドキュメントのURLが返れば成功です。

「S3について教えて」とだけ頼むと、MCPを使わずに学習済みの知識で答えることがあります。回答の内容だけでは、接続できたかどうか判断できません。

### トラブルシューティング時のテスト

```bash
# 問題が発生した場合のみ設定を確認

# 1. 設定ファイルの構文確認
python3 -m json.tool .kiro/settings/mcp.json

# 2. MCPサーバーの手動実行テスト（入力待ちになれば起動成功。Ctrl+Cで終了）
uvx awslabs.aws-documentation-mcp-server@latest

# 3. 出力パネルの「Kiro - MCP Logs」を確認
```

## トラブルシューティング

### 問題1: MCPサーバーが起動しない

**症状:**
```
Error: Failed to start MCP server 'aws-docs'
```

**解決方法:**

```bash
# 1. uvとuvxのインストール確認
uv --version
uvx --version

# インストールされていない場合
curl -LsSf https://astral.sh/uv/install.sh | sh
# ターミナルとKiroを開き直す

# 2. MCPサーバーの手動実行テスト
uvx awslabs.aws-documentation-mcp-server@latest

# 3. 設定ファイルの構文確認
python3 -m json.tool .kiro/settings/mcp.json
```

### 問題2: ツールが認識されない

**症状:** AWS関連のツールが利用できない

**解決方法:**

1. MCPサーバー一覧で、サーバーが接続済みか確認します。
2. 設定の`disabled`が`true`になっていないか確認します。
3. `disabledTools`に対象のツールが入っていないか確認します。
4. 出力パネルの「Kiro - MCP Logs」でエラーを確認します。

`autoApprove`は承認を省くための設定です。空でもツールは認識されます。

### 問題3: 応答が遅い

**症状:** MCP情報の取得に時間がかかる

**解決方法:**

- 初回はパッケージのダウンロードに時間がかかります。2回目以降も遅いか確かめます。
- ネットワークやプロキシの状態を確認します。
- 使っていないサーバーを`disabled: true`にします。
- 応答を待ち続ける場合は、`requestTimeout`で待ち時間の上限を決めます。すでに短い値を設定していて時間切れになる場合は、値を大きくします。

### 問題4: 権限エラー

**症状:** MCPサーバーの実行権限がない

**解決方法:**

```bash
# 1. 実行権限の確認
which uvx
ls -la $(which uvx)

# 2. パスの確認
echo $PATH

# 3. 必要に応じてパスを追加
export PATH="$HOME/.local/bin:$PATH"

# 4. シェル設定ファイルに追加
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

## カスタムMCPサーバーの作成

### 基本的な構造

[FastMCP](https://gofastmcp.com/)を使う例です。

```python
# custom_mcp_server.py
from fastmcp import FastMCP

mcp = FastMCP("Custom MCP Server")

@mcp.tool()
def custom_tool(param: str) -> str:
    """カスタムツールの説明"""
    # ツールの実装
    return f"Result: {param}"

if __name__ == "__main__":
    mcp.run()
```

### Kiroでの設定

```json
{
  "mcpServers": {
    "custom-server": {
      "command": "uv",
      "args": ["run", "--with", "fastmcp", "/path/to/custom_mcp_server.py"]
    }
  }
}
```

## ベストプラクティス

### 1. 設定の分離

ワークスペース設定（`.kiro/settings/mcp.json`）はプロジェクトで共有します。

```json
{
  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"]
    }
  }
}
```

ユーザー設定（`~/.kiro/settings/mcp.json`）は個人で管理します。個人用の設定でも、トークンは直接書かずに環境変数で渡します。

```json
{
  "mcpServers": {
    "github": {
      "url": "https://api.githubcopilot.com/mcp/readonly",
      "headers": {
        "Authorization": "Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}"
      }
    }
  }
}
```

### 2. セキュリティ

APIキーは環境変数から渡し、自動承認するツールは名前で指定します。書き込むツールは手動で承認します。次の`secure-mcp-server`は架空の名前です。

```json
{
  "mcpServers": {
    "secure-server": {
      "command": "uvx",
      "args": ["secure-mcp-server@latest"],
      "env": {
        "API_KEY": "${API_KEY}"
      },
      "autoApprove": [
        "read_data",
        "search_data"
      ]
    }
  }
}
```

### 3. ドキュメント化

READMEなどでサーバーの目的と利用可能なツールを説明します。設定ファイルはJSONなので、コメントは書けません。

| サーバー | 目的 | 必要な準備 |
|---|---|---|
| `aws-docs` | AWSのドキュメントを調べる | `uv` |
| `playwright` | ブラウザで画面を確認する | Node.js 20以上 |

## まとめ

MCP設定の効果的な活用により：

1. **機能拡張**: 外部サービスとのシームレスな統合
2. **効率化**: 必要な情報への迅速なアクセス
3. **柔軟性**: プロジェクトに応じたカスタマイズ
4. **セキュリティ**: 適切な権限管理

> 💡 **推奨アプローチ**: まず公式MCPサーバーから始めて、必要に応じてカスタムMCPサーバーを作成することをお勧めします。

> 📖 **公式ドキュメント**: [MCP](https://kiro.dev/docs/mcp/)、[MCPの安全な使い方](https://kiro.dev/docs/mcp/security/)

---

## 📚 関連リソース

- [🏠 目次](../../README.md)
- [📖 Kiro基礎解説](../chapter1/kiro-introduction.md)
- [⚙️ AWS MCP設定](../chapter2/aws-mcp-setup.md)
- [🧪 Playwright MCPテスト](../chapter1/playwright-mcp-testing.md)
- [📁 MCP設定テンプレート](../../templates/mcp/)
- [🛠️ トラブルシューティング](../troubleshooting/common-issues.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **機能リファレンス** 6 / 6 ■■■■■■
- **読む時間の目安** 約9分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| [← Hooks](hooks-guide.md) | [🏠 目次](../../README.md) | なし |

[↑ このページの先頭へ戻る](#mcp設定完全ガイド)

<!-- footer:end -->
