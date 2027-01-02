# Steeringファイルテンプレート

プロジェクト固有のガイドラインとルールを定義するSteeringファイルのテンプレート集です。チームの開発効率と品質向上に役立ちます。

## 📁 テンプレート一覧

- [project-basics.md](project-basics.md) で、プロジェクト固有の決定とその理由を共有します。
- [always-included-template.md](always-included-template.md) に常に守る規約を書きます。
- [conditional-template.md](conditional-template.md) でTypeScriptやReactの規約を対象ファイルに絞ります。
- [manual-template.md](manual-template.md) はデプロイなど、必要な作業のときだけ呼び出す手順書です。

## 🚀 使用方法

### 1. 基本設定のコピー

```bash
mkdir -p .kiro/steering
cp -i templates/steering/project-basics.md .kiro/steering/
cp -i templates/steering/conditional-template.md .kiro/steering/coding-standards.md
cp -i templates/steering/manual-template.md .kiro/steering/deployment-procedures.md
```

### 2. プロジェクトに合わせてカスタマイズ

```bash
# プレースホルダーを実際の値に置換
perl -pi -e 's/\[PROJECT_NAME\]/my-awesome-project/g; s/\[TEAM_NAME\]/awesome-team/g' .kiro/steering/*.md
```

### 3. 条件付き適用の設定

特定のファイルタイプにのみ適用する場合（front matterは必ずファイルの先頭に置きます）：

```markdown
---
inclusion: fileMatch
fileMatchPattern: '**/*.tsx'
---

# React コンポーネント規約
```

手動で指定する場合：

```markdown
---
inclusion: manual
---

# MVP開発フェーズ専用ガイド
```

ファイル名が`mvp-guide.md`なら、チャットで`#mvp-guide`または`/mvp-guide`と入力して呼び出します。

Kiroの基礎ファイル（`product.md`、`tech.md`、`structure.md`）を生成済みの場合は、コピーしたファイルから重複する項目を削除してください。基礎ファイルの作り方は[Steeringファイルに設計原則を定義しよう](../../docs/chapter2/steering-design-principles.md)にあります。

## 📋 コピー後に書き込む内容の例

### project-basics.md
プロジェクト固有の決定と理由を定義。毎回読み込まれるため、短く保ちます。

**含まれる内容:**
- 決めたことと、その理由
- 変えてはいけないこと
- 人に確認してから進めること
- 作業を終える前に実行するコマンド

**含めない内容:**
- 技術スタック（`tech.md`に書く）
- 機能ごとの要件と実装の順番（`.kiro/specs/`に書く）
- 関数の長さなど、機械で判定できる規則の値（リンターの設定に書く）

**適用場面:**
- プロジェクト開始時
- 新メンバー参加時
- 方針変更時

### coding-standards.md
コーディング規約とベストプラクティス。

**含まれる内容:**
- 命名規則
- ファイル構成
- コード品質基準
- レビュー基準

**適用場面:**
- 全ての開発作業
- コードレビュー
- 品質チェック

### deployment-procedures.md
デプロイ手順書。チャットで`#deployment-procedures`または`/deployment-procedures`と入力して呼び出します。

**含まれる内容:**
- 事前チェックリスト
- ステージングと本番のデプロイ手順
- ロールバック手順

**適用場面:**
- デプロイの準備と実施

## 🔧 カスタマイズ方法

### プレースホルダーの置換

各テンプレートには以下のプレースホルダーが含まれています：

```
[PROJECT_NAME]     → プロジェクト名
[TEAM_NAME]        → チーム名
[TECH_STACK]       → 技術スタック
[DATABASE_TYPE]    → データベース種類
[DEPLOYMENT_ENV]   → デプロイ環境
[CODE_STYLE]       → コードスタイル
[TEST_FRAMEWORK]   → テストフレームワーク
[LINT_COMMAND]     → リンターを実行するコマンド
[TEST_COMMAND]     → テストを実行するコマンド
```

### 一括置換スクリプト

```bash
#!/bin/bash
# customize-steering.sh

export PROJECT_NAME="my-project"
export TEAM_NAME="dev-team"
export TECH_STACK="React + Node.js"
export LINT_COMMAND="npm run lint"
export TEST_COMMAND="npm test"

# .kiro/steering/ 内の全ファイルを対象に置換
find .kiro/steering -name "*.md" -exec perl -pi -e '
  s/\[PROJECT_NAME\]/$ENV{PROJECT_NAME}/g;
  s/\[TEAM_NAME\]/$ENV{TEAM_NAME}/g;
  s/\[TECH_STACK\]/$ENV{TECH_STACK}/g;
  s/\[LINT_COMMAND\]/$ENV{LINT_COMMAND}/g;
  s/\[TEST_COMMAND\]/$ENV{TEST_COMMAND}/g;
' {} +
```

### 外部ファイル参照の追加

パスは、Steeringファイルの場所ではなくワークスペースのルートから書きます。

```markdown
## API設計ガイド

詳細なAPI仕様は以下を参照：
#[[file:docs/api-spec.yaml]]

## データベース設計

スキーマ定義：
#[[file:prisma/schema.prisma]]
```

## 📚 ベストプラクティス

### 1. 段階的な導入

```markdown
# 導入順序の推奨
1. project-basics.md (プロジェクト開始時)
2. coding-standards.md (開発開始時)
3. deployment-procedures.md (デプロイの準備)
4. 技術別・役割別ファイル (必要に応じて)
```

### 2. 定期的な見直し

```markdown
# 見直しスケジュール
- 月次: コーディング規約の実効性確認
- 四半期: 手順書の更新
- 半年: プロジェクト基本方針の見直し
```

### 3. チーム合意の形成

```markdown
# 合意形成プロセス
1. ドラフト作成
2. チーム内レビュー
3. 修正・調整
4. 正式採用
5. 定期見直し
```

## 🛠️ トラブルシューティング

### よくある問題

#### 1. Steeringファイルが適用されない

**確認事項:**
```bash
# ファイル配置の確認
ls -la .kiro/steering/

# front-matter構文の確認
head -5 .kiro/steering/project-basics.md
```

#### 2. 設定が競合する

Steeringに優先度を指定する項目はありません。

- 矛盾する指示を1つのファイルにまとめるか、`fileMatch`で適用先を分けます。
- グローバル（`~/.kiro/steering/`）とワークスペース（`.kiro/steering/`）が矛盾する場合は、ワークスペースが優先されます。

#### 3. 外部ファイル参照が機能しない

**確認事項:**
```bash
# ワークスペースのルートで、参照先ファイルの存在を確認
ls -la docs/api-spec.yaml
```

## 📈 効果測定

### メトリクス例

```markdown
# 効果測定指標
- 同じ依頼を、ルールを足す前後で3回ずつ試したときの合格の回数
- コードレビューで、同じ指摘が繰り返された回数
```

比べ方は[ルールの効果を比べる演習](../../docs/chapter2/steering-design-principles.md#73-演習-ルールの効果を比べる約20分)にあります。効果のないルールは削除します。

### 改善サイクル

```markdown
# 継続的改善プロセス
1. メトリクス収集
2. 問題点の特定
3. Steeringファイルの更新
4. 効果測定
5. フィードバック収集
```

---

<div align="center">

| [← テンプレート一覧](../README.md) | [🏠 目次](../../README.md) |
|:---:|:---:|

</div>

---

### 🔗 関連リソース
- [📋 Steering設計原則](../../docs/chapter2/steering-design-principles.md)
- [📁 Steering管理戦略](../../docs/chapter3/steering-management.md)
- [🛠️ トラブルシューティング](../../docs/troubleshooting/common-issues.md)