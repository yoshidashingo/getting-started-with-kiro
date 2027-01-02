# Steering高度な使用方法ガイド

## 概要

Steeringファイルは、Kiroの動作をカスタマイズし、プロジェクト固有の知識をAIに伝えるための強力な機能です。このガイドでは、Steeringファイルの高度な使用方法、ベストプラクティス、実践的なテクニックについて詳しく解説します。

## Steeringファイルの基本構造

### 配置場所

```
.kiro/steering/
├── product.md               # 常に適用
├── react-components.md      # 対象ファイルを扱うときだけ適用
└── deployment-procedures.md # 手動で呼び出す
```

`product.md`、`tech.md`、`structure.md`は、Kiroの基礎ファイルの名前です。作り方と、`AGENTS.md`やSkillsとの使い分けは、[Steeringファイルに設計原則を定義しよう](../chapter2/steering-design-principles.md)で説明しています。

ファイル名は自由です。適用方法はファイル名ではなく、次のfront matterで決まります。全プロジェクトに適用するファイルは`~/.kiro/steering/`に置きます。

### Front-matter設定

front matterは、**必ずファイルの1行目から**書きます。前に空行やコメントがあると認識されません。省略すると`inclusion: always`と同じ扱いになります。

```markdown
---
inclusion: always
---

# ドキュメント内容
```

## Front-matter詳細仕様

### inclusion: always（常に適用）

```markdown
---
inclusion: always
---

# プロジェクト基本情報

このファイルは全てのKiro操作で自動的に読み込まれます。

## プロジェクト概要
- 名前: タスク管理アプリ
- 技術スタック: React + Node.js + PostgreSQL
```

**使用シーン:**
- プロジェクトの基本情報
- コーディング規約
- セキュリティガイドライン
- 共通の設計原則

### inclusion: fileMatch（条件付き適用）

```markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/components/**/*.tsx'
---

# React コンポーネント開発ガイドライン

このファイルは、src/components/配下の.tsxファイルが
チャットのコンテキストに入った時だけ読み込まれます。

## コンポーネント設計原則
- 単一責任の原則を遵守
- Props の型定義を必須とする
- デフォルトプロパティを適切に設定
```

**fileMatchPattern の書き方:**

| 対象 | 書き方 |
|---|---|
| 特定のディレクトリ | `fileMatchPattern: 'src/components/**/*.tsx'` |
| すべてのテストファイル | `fileMatchPattern: '**/*.test.ts'` |
| 複数の拡張子 | `fileMatchPattern: ['src/**/*.ts', 'src/**/*.tsx']` |
| ルートの特定のファイル | `fileMatchPattern: 'package.json'` |

`*`で始まるパターンは、YAMLの決まりで引用符が必要です。迷わないように、常に引用符を付けてください。

**使用シーン:**
- フロントエンド固有のルール
- バックエンド固有のルール
- テストファイル固有のガイドライン
- 設定ファイル固有の注意事項

### inclusion: manual（手動呼び出し）

```markdown
---
inclusion: manual
---

# デプロイメント手順書

このファイルは、チャットで明示的に参照した時のみ読み込まれます。

使用方法: #deployment-procedures または /deployment-procedures

## 本番デプロイ手順
1. テストの実行確認
2. ビルドの作成
3. ステージング環境での検証
4. 本番環境へのデプロイ
5. ヘルスチェック
```

**使用シーン:**
- デプロイメント手順
- トラブルシューティングガイド
- 特殊な操作手順
- 緊急時の対応マニュアル

### inclusion: auto（Kiroが判断）

```markdown
---
inclusion: auto
name: api-design
description: REST APIのエンドポイントを追加・変更するときの設計規約
---

# API設計規約
```

依頼の内容が`description`に合うとKiroが判断したときに読み込まれます。`name`と`description`は必須です。

## ファイル参照機能

### 基本的な使い方

```markdown
---
inclusion: always
---

# API設計ガイド

## OpenAPI仕様
最新のAPI仕様は以下を参照：

#[[file:docs/openapi.yaml]]

この仕様に従ってAPIを実装してください。
```

### パスの書き方

パスは、Steeringファイルの場所ではなく**ワークスペースのルート**から書きます。

| 参照したいファイル | 書き方 |
|---|---|
| `docs/openapi.yaml` | `#[[file:docs/openapi.yaml]]` |
| `config/database.yml` | `#[[file:config/database.yml]]` |
| `.kiro/steering/coding-standards.md` | `#[[file:.kiro/steering/coding-standards.md]]` |

`~/.kiro/steering/`に置いたグローバルなファイルでは、`~/.kiro/steering/`からのパスを書きます。

`AGENTS.md`に書いた参照は、その`AGENTS.md`があるフォルダからのパスになります。

Kiro IDEとCLI V3では、`#[[file:docs/openapi.yaml:12-28]]`のように行の範囲を指定したり、`#[[folder:config]]`でフォルダ直下の一覧を読み込んだりできます。

参照したファイルの内容はAIモデルに渡されます。`.env`などの秘密情報を含むファイルは参照しないでください。

### 複数ファイルの参照

```markdown
---
inclusion: always
---

# プロジェクト設計ドキュメント

## アーキテクチャ
#[[file:docs/architecture.md]]

## データベース設計
#[[file:docs/database-schema.sql]]

## API仕様
#[[file:docs/openapi.yaml]]

## デプロイメント設定
#[[file:docker-compose.yml]]
```

### 活用シーン

#### 1. OpenAPI仕様の活用

```markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/api/**/*.ts'
---

# API実装ガイド

## API仕様
#[[file:docs/openapi.yaml]]

上記の仕様に厳密に従って実装してください。

## 実装ルール
- エンドポイントパスは仕様と完全一致
- レスポンス形式は仕様通り
- エラーコードは仕様で定義されたもののみ使用
```

#### 2. GraphQLスキーマの活用

```markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/graphql/**/*.ts'
---

# GraphQL実装ガイド

## スキーマ定義
#[[file:schema/schema.graphql]]

## 実装ガイドライン
- リゾルバーはスキーマと完全一致
- 型定義はスキーマから自動生成
- N+1問題に注意（DataLoaderを使用）
```

#### 3. 設定ファイルの参照

```markdown
---
inclusion: always
---

# 環境設定ガイド

## 開発環境設定
#[[file:.env.example]]

## Docker設定
#[[file:docker-compose.yml]]

## CI/CD設定
#[[file:.github/workflows/ci.yml]]

これらの設定ファイルを参考に、
環境に応じた適切な設定を行ってください。
```

## 高度な活用パターン

### パターン1: 階層的なSteering構造

```
.kiro/steering/
├── project-basics.md          # プロジェクトの基本情報（常に適用）
├── coding-standards.md        # コーディング規約（常に適用）
├── frontend-rules.md          # フロントエンド（対象ファイルのみ）
├── backend-rules.md           # バックエンド（対象ファイルのみ）
├── testing-guidelines.md      # テスト（対象ファイルのみ）
└── deployment-procedures.md   # デプロイ（手動）
```

ファイル名の番号や`priority`のような項目で優先順位を付ける機能はありません。内容が矛盾しないように、1つのルールは1つのファイルにだけ書きます。ワークスペースとグローバルが矛盾した場合は、ワークスペースが優先されます。

### パターン2: 環境別Steering

```markdown
---
inclusion: always
---

# 環境別設定ガイド

## 現在の環境
環境変数 NODE_ENV を確認してください。

## 開発環境 (development)
#[[file:config/development.yml]]

- デバッグログを有効化
- ホットリロードを使用
- モックAPIを利用可能

## ステージング環境 (staging)
#[[file:config/staging.yml]]

- 本番に近い設定
- パフォーマンス監視を有効化
- E2Eテストを実行

## 本番環境 (production)
#[[file:config/production.yml]]

- エラーログのみ出力
- セキュリティヘッダーを強化
- 監視とアラートを設定
```

### パターン3: 役割別Steering

```
.kiro/steering/
├── role-frontend-developer.md
├── role-backend-developer.md
├── role-devops-engineer.md
└── role-qa-engineer.md
```

```markdown
---
inclusion: manual
---

# フロントエンド開発者向けガイド

使用方法: #role-frontend-developer または /role-frontend-developer

## 担当範囲
- React コンポーネントの実装
- UIデザインの実装
- フロントエンドテストの作成

## 使用技術
#[[file:docs/frontend-stack.md]]

## コーディング規約
#[[file:.kiro/steering/coding-standards.md]]

## デザインシステム
#[[file:design-system/guidelines.md]]
```

### パターン4: 機能別Steering

```markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/features/authentication/**/*'
---

# 認証機能開発ガイド

## セキュリティ要件
- パスワードは必ずbcryptでハッシュ化
- JWTトークンの有効期限は15分
- リフレッシュトークンは7日間有効
- CSRF対策を必ず実装

## API仕様
#[[file:docs/auth-api-spec.yaml]]

## テスト要件
- 全ての認証フローをテスト
- セキュリティ脆弱性のテスト
- エッジケースのテスト

## 参考実装
#[[file:docs/examples/auth-implementation.ts]]
```

## 動的コンテンツの生成

### スクリプトによる生成

`jq`が必要です。`scripts/generate-steering.sh`として保存します。

```bash
#!/bin/bash
# scripts/generate-steering.sh

set -euo pipefail

# プロジェクト情報を収集
PROJECT_NAME=$(jq -r '.name' package.json)
VERSION=$(jq -r '.version' package.json)
DEPENDENCIES=$(jq -r '.dependencies // {} | keys | join(", ")' package.json)

# Steeringファイルを生成
mkdir -p .kiro/steering
cat > .kiro/steering/project-info.md << EOF
---
inclusion: always
---

# プロジェクト情報（自動生成）

## 基本情報
- プロジェクト名: ${PROJECT_NAME}
- バージョン: ${VERSION}
- 依存関係: ${DEPENDENCIES}
EOF

echo "Steeringファイルを生成しました"
```

### CI/CDでの自動更新

```yaml
# .github/workflows/update-steering.yml
name: Update Steering Files

on:
  push:
    branches: [ main ]
    paths:
      - 'package.json'
      - 'scripts/generate-steering.sh'

permissions:
  contents: write

jobs:
  update-steering:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v7
    
    - name: Generate project info
      run: |
        bash scripts/generate-steering.sh
    
    - name: Commit changes
      run: |
        git config user.name "GitHub Actions"
        git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
        git add .kiro/steering/project-info.md
        if git diff --cached --quiet; then
          echo "No changes"
          exit 0
        fi
        git commit -m "chore: update steering files"
        git push
```

mainへの直接のpushを禁止しているリポジトリでは、最後の`git push`が失敗します。その場合は、ブランチを作ってプルリクエストを出す形に変えてください。

## ベストプラクティス

### 1. 明確な命名規則

```
# 良い例
.kiro/steering/
├── project-basics.md
├── coding-standards-typescript.md
├── security-authentication.md
└── frontend-react-components.md

# 悪い例
.kiro/steering/
├── file1.md
├── rules.md
└── stuff.md
```

### 2. 適切な粒度

良い例は、対象を絞った短いファイルです。

```markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/components/**/*.tsx'
---

# React コンポーネント規約

## 命名規則
- PascalCase を使用
- 機能を表す名前を付ける

## ファイル構造
- 1ファイル1コンポーネント
- 関連するスタイルは同じフォルダ
```

悪い例は、`inclusion: always`のファイル1つに、全員向けのルール、手順書、仕様書をすべて書くことです。毎回読み込まれ、必要なルールが埋もれます。

### 3. バージョン管理

変更の履歴はGitに残します。ファイルの中に変更履歴を書くと、毎回AIに渡す量が増えます。

```bash
git log --oneline -- .kiro/steering/
```

### 4. 例示の活用

````markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/api/**/*.ts'
---

# API実装ガイド

## エラーハンドリング

### 良い例
```typescript
try {
  const user = await userService.getUser(id);
  return res.json({ success: true, data: user });
} catch (error) {
  if (error instanceof NotFoundError) {
    return res.status(404).json({
      success: false,
      error: { code: 'USER_NOT_FOUND', message: error.message }
    });
  }
  throw error;
}
```

### 悪い例
ルートハンドラー内の抜粋です。

```typescript excerpt
const user = await userService.getUser(id);
res.json(user);  // エラーハンドリングなし
```
````

## トラブルシューティング

### 問題1: Steeringファイルが適用されない

**確認項目:**

```bash
# 1. ファイルの存在確認
ls -la .kiro/steering/

# 2. Front-matterの構文確認
head -5 .kiro/steering/your-file.md

```

**よくある間違い:**

| 間違い | 正しい書き方 |
|---|---|
| front matterの前に空行、見出し、コメントがある | 1行目を`---`にする |
| 区切りが`--` | `---`（ハイフン3つ） |
| `fileMatchPattern: **/*.ts` | `fileMatchPattern: '**/*.ts'` |
| `inclusion: filematch` | `inclusion: fileMatch` |

`fileMatch`のファイルは、対象のファイルを`#file`で渡してから適用を確かめます。

[カスタムエージェント](https://kiro.dev/docs/custom-agents/)では、`resources`に`file://.kiro/steering/**/*.md`を追加しないとSteeringが読み込まれません。CLIのV1とV2では、`fileMatch`と`manual`のファイルは読み込まれません。

### 問題2: ファイル参照が解決されない

**確認項目:**

```bash
# ワークスペースのルートで実行し、参照に書いたパスのファイルがあるか確認
ls -la docs/openapi.yaml
```

### 問題3: パフォーマンスが低下

**原因と対策:**

- 自分で書いた`always`のファイルが1つで40,000文字、合計で100,000文字を超えると警告が出る（IDE、Kiro for VS Code、CLI V3）
- ファイルが大きい場合は分割する
- 参照しているファイルが大きい場合は、必要な部分だけを別ファイルに抜き出す
- 常に適用するファイルが多い場合は、`fileMatch`や`manual`に変える

## まとめ

Steering高度な使用方法により：

1. **柔軟な設定管理**: 4つのinclusionモードの使い分け
2. **効率的な情報共有**: ファイル参照機能の活用
3. **保守性の向上**: 目的ごとに分けた構造
4. **チーム開発の促進**: 役割別・機能別の設定

> 💡 **推奨アプローチ**: シンプルな構成から始めて、必要に応じて段階的に高度な機能を追加していくことをお勧めします。

> 📖 **公式ドキュメント**: [Steering](https://kiro.dev/docs/steering/)

---

## 📚 関連リソース

- [🏠 目次](../../README.md)
- [📋 Steering設計原則](../chapter2/steering-design-principles.md)
- [📁 Steering管理戦略](../chapter3/steering-management.md)
- [📁 Steeringテンプレート](../../templates/steering/)
- [🛠️ トラブルシューティング](../troubleshooting/common-issues.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **機能リファレンス** 4 / 6 ■■■■□□
- **読む時間の目安** 約7分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| [← Specs](specs-workflow.md) | [🏠 目次](../../README.md) | [Hooks →](hooks-guide.md) |

[↑ このページの先頭へ戻る](#steering高度な使用方法ガイド)

<!-- footer:end -->
