# 設定ファイルテンプレート集

このディレクトリには、Kiroを使った開発で頻繁に使用される設定ファイルのテンプレートが含まれています。これらのテンプレートを使用することで、プロジェクトのセットアップを効率化できます。

## 📁 テンプレート一覧

### MCP設定
- [`mcp/`](mcp/) - Model Context Protocol設定テンプレート
  - AWS Documentation MCP
  - GitHub MCP（読み取り専用）
  - Playwright MCP
  - カスタムMCP設定例

### Steeringファイル
- [`steering/`](steering/) - プロジェクト固有のガイドライン
  - プロジェクト基本原則
  - 常に適用する規約
  - 対象ファイルを絞った規約
  - 必要なときだけ呼び出す手順書

### CI/CD設定
- [基本のGitHub Actions](cicd/github-actions/basic-ci.yml) と[導入方法](cicd/)

## 🚀 使用方法

### 1. テンプレートのコピー

```bash
mkdir -p .kiro/settings .kiro/steering
# 既存設定があれば上書きせず差分を確認
cp -i templates/mcp/basic-mcp.json .kiro/settings/mcp.json
cp -i templates/steering/project-basics.md .kiro/steering/
```

### 2. プロジェクトに合わせてカスタマイズ

各テンプレートには `[PROJECT_NAME]` や `[YOUR_VALUE]` などのプレースホルダーが含まれています。これらをプロジェクトの実際の値に置き換えてください。

### 3. 設定の確認

```bash
# MCP設定の確認
python3 -m json.tool .kiro/settings/mcp.json > /dev/null

# Steeringファイルの確認
ls -la .kiro/steering/
```

## 📋 テンプレート選択ガイド

### プロジェクトタイプ別推奨テンプレート

| 目的 | 出発点 | 調整する項目 |
|---|---|---|
| Webアプリの開発 | [Web開発用MCP](mcp/web-development.json) | 有効にするサーバーと権限を絞る |
| APIやモバイルの開発 | [MCPのひな形](mcp/basic-mcp-template.json) | 自分の環境に必要なコマンドと引数を設定 |
| フロントエンドの規約 | [条件付きSteering](steering/conditional-template.md) | 対象のファイルパターンを指定 |
| Node.jsの自動テスト | [基本CI](cicd/github-actions/basic-ci.yml) | テスト名とNode.jsの版を合わせる |

### チーム規模別推奨設定

どの規模でも、最小の構成から始めて必要なものだけを足します。

- **個人開発**: `basic-mcp.json`と`project-basics.md`
- **小規模チーム**: 上に加えて、`conditional-template.md`と`basic-ci.yml`をリポジトリで共有
- **それ以上**: 変更の承認者を決め、対象ファイルごとにSteeringを分割

## 🔧 カスタマイズガイド

### プレースホルダーの置換

各テンプレートには以下のプレースホルダーが含まれています：

```
[PROJECT_NAME]     → プロジェクト名
[TEAM_NAME]        → チーム名
[REPOSITORY_URL]   → GitHubリポジトリURL
[AWS_REGION]       → AWSリージョン
[NODE_VERSION]     → Node.jsバージョン
[PYTHON_VERSION]   → Pythonバージョン
[YOUR_EMAIL]       → メールアドレス
[YOUR_NAME]        → 名前
[COMPANY_NAME]     → 会社名
```

### 一括置換スクリプト

実行前にGitでコミットしておくと、`git diff`で置換結果を確認できます。

```bash
#!/bin/bash
# setup-templates.sh

export PROJECT_NAME="my-awesome-project"
export TEAM_NAME="awesome-team"
export REPOSITORY_URL="https://github.com/user/repo"

# プレースホルダーを一括置換（macOSとLinuxで同じように動く）
find .kiro -type f \( -name "*.md" -o -name "*.json" \) -exec perl -pi -e '
  s/\[PROJECT_NAME\]/$ENV{PROJECT_NAME}/g;
  s/\[TEAM_NAME\]/$ENV{TEAM_NAME}/g;
  s/\[REPOSITORY_URL\]/$ENV{REPOSITORY_URL}/g;
' {} +
```

## 📚 詳細ドキュメント

各テンプレートの詳細な使用方法については、以下のドキュメントを参照してください：

- [MCP設定ガイド](mcp/README.md)
- [Steeringファイルガイド](steering/README.md)
- [CI/CD設定ガイド](cicd/README.md)
- [Webアプリの設計・設定例](../examples/webapp-backup/README.md)

## 🤝 貢献

新しいテンプレートの追加や既存テンプレートの改善については、以下の手順で貢献できます：

1. 新しいテンプレートを作成
2. 適切なドキュメントを追加
3. 使用例とテスト手順を含める
4. プルリクエストを作成

## 📄 ライセンス

これらのテンプレートは学習目的で作成されており、自由に使用・改変していただけます。

---

<div align="center">

| [🏠 目次](../README.md) |
|:---:|

</div>

---

### 🔗 関連リソース
- [📖 Kiroドキュメント](../docs/)
- [🛠️ トラブルシューティング](../docs/troubleshooting/common-issues.md)
- [❓ FAQ](../docs/troubleshooting/faq.md)