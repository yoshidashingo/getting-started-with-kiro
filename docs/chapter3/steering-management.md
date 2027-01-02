# Steeringファイル管理戦略ガイド

## 概要

Steeringファイルは、プロジェクトのルールをKiroに伝えるMarkdownファイルです。このガイドでは、個人用とチーム共用の使い分け、変更の手順、自動検査の方法を説明します。書き方の基本は、[Steeringファイルに設計原則を定義しよう](../chapter2/steering-design-principles.md)を先に読んでください。

## 1. Steeringファイルの配置戦略

### 1.1 基本の構成

`.kiro/steering/`の直下に置きます。いつ適用されるかは、ファイル名やフォルダ名ではなく、各ファイルの先頭の`inclusion`で決まります。

```
.kiro/steering/
├── project-context.md       # always: プロジェクトの目的と構成
├── coding-standards.md      # always: 全員が守る規約
├── security-guidelines.md   # always: 秘密情報と入力値の扱い
├── frontend-rules.md        # fileMatch: 画面のコード
├── backend-rules.md         # fileMatch: サーバーのコード
└── deployment-guide.md      # manual: デプロイの手順
```

`always`のファイルは毎回読み込まれます。短く保ち、一部の作業だけで必要なルールは`fileMatch`か`manual`にします。

### 1.2 個人用とチーム共用の使い分け

| 種類 | 場所 | 書く内容 |
|---|---|---|
| チーム共用 | `.kiro/steering/` | 規約、構成、禁止事項。Gitで管理する |
| 個人用 | `~/.kiro/steering/` | 説明の言語や詳しさなど、自分だけの好み |

内容が矛盾した場合は、チーム共用の設定が優先されます。

個人用の例です。`~/.kiro/steering/personal-preferences.md`に保存します。

```markdown
---
inclusion: always
---

# 個人的な設定

- 説明は日本語で書く
- 初めて使うAPIには、短い説明を付ける
```

チーム共用の例です。`.kiro/steering/project-context.md`に保存します。

```markdown
---
inclusion: always
---

# プロジェクト開発標準

## API設計ガイドライン
- RESTful APIを基本とする
- エラーレスポンスは統一した形式を使う

API仕様:
#[[file:docs/api-specification.yaml]]
```

`#[[file:...]]`には、**ワークスペースのルートからのパス**を書きます。Steeringファイルから見た相対パス（`../docs/...`）ではありません。

## 2. 条件付き適用の設定

### 2.1 対象のファイルで切り替える

`.kiro/steering/frontend-rules.md`の例です。

````markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/components/**/*.tsx'
---

# React コンポーネント開発ガイドライン

- 1つのコンポーネントの責任は1つにする
- Propsの型を必ず定義する
- ファイル名はPascalCaseにする

```tsx
interface ButtonProps {
  label: string;
  onClick: () => void;
}

export function Button({ label, onClick }: ButtonProps) {
  return <button type="button" onClick={onClick}>{label}</button>;
}
```
````

複数のパターンは、`fileMatchPattern: ['src/api/**/*.ts', 'src/server/**/*.ts']`のように配列で書きます。

### 2.2 必要なときだけ呼び出す

`.kiro/steering/deployment-guide.md`の例です。チャットで`/deployment-guide`または`#deployment-guide`と入力して呼び出します。

````markdown
---
inclusion: manual
---

# デプロイ手順書

## 事前チェック
- [ ] CIがすべて成功している
- [ ] 戻す先のバージョンを確認した
- [ ] データベースの変更を、古いバージョンのアプリでも使える形にした

## ステージング

```bash
npm run deploy:staging
npm run test:e2e:staging
```

## 本番

ステージングの確認後、担当者の承認を得てからGitHub Actionsの「Deploy to Production」を実行する。
エージェントは本番のデプロイを実行しない。
````

## 3. チーム開発でのベストプラクティス

### 3.1 プルリクエストで変更する

Steeringの変更は、全員のKiroの動作に影響します。コードと同じようにレビューします。

```bash
git switch -c docs/update-coding-standards
# .kiro/steering/coding-standards.md を編集する
git add .kiro/steering/coding-standards.md
git commit -m "docs: update coding standards"
git push -u origin docs/update-coding-standards
gh pr create
```

個人用の`~/.kiro/steering/`はプロジェクトの外にあるため、`.gitignore`に書く必要はありません。

### 3.2 新しいメンバーに共有する

リポジトリをクローンしてKiroで開けば、チーム共用の設定が使えます。READMEには、次の内容を書いておきます。

- `.kiro/steering/`を読んでから作業を始めること
- 個人の好みは`~/.kiro/steering/`に書くこと
- ルールを変えたいときは、プルリクエストで提案すること

新しいプロジェクトを始めるときは、この教材の[Steeringテンプレート](../../templates/steering/)をコピーして使えます。

### 3.3 自動で検査する

`scripts/validate-steering.sh`を作ります。必須のファイル、先頭行、参照先を検査します。front matterは省略できますが、このスクリプトでは、適用条件が一目で分かるように全ファイルに付ける決まりにしています。Kiroが生成した基礎ファイルにfront matterがなければ、追加してください。

```bash
#!/bin/bash
# ワークスペースのルートで実行する
set -u
status=0

fail() {
  echo "エラー: $1"
  status=1
}

for name in project-context coding-standards security-guidelines; do
  [ -f ".kiro/steering/$name.md" ] || fail "必須ファイル .kiro/steering/$name.md がありません"
done

while IFS= read -r file; do
  [ "$(head -n 1 "$file")" = "---" ] || fail "$file の1行目が --- ではありません"

  while IFS= read -r ref; do
    ref=$(printf '%s' "$ref" | sed -E 's/:[0-9]+(-[0-9]+)?$//')  # 行の指定を外す
    [ -f "$ref" ] || fail "$file が参照する $ref がありません"
  done < <(sed -n 's/.*#\[\[file:\([^]]*\)\]\].*/\1/p' "$file")

  while IFS= read -r dir; do
    [ -d "$dir" ] || fail "$file が参照するフォルダ $dir がありません"
  done < <(sed -n 's/.*#\[\[folder:\([^]]*\)\]\].*/\1/p' "$file")
done < <(find .kiro/steering -name '*.md' -type f)

[ "$status" -eq 0 ] && echo "検証が完了しました"
exit "$status"
```

手元で実行して確認します。

```bash
bash scripts/validate-steering.sh
```

`.github/workflows/steering-validation.yml`で、プルリクエストのたびに実行します。参照先のファイルが削除された場合も見つけられるように、対象のパスは絞りません。

```yaml
name: Steering Files Validation

on:
  pull_request:

permissions:
  contents: read

jobs:
  validate-steering:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v7

      - name: Validate steering files
        run: bash scripts/validate-steering.sh
```

## 4. 外部ファイルの参照

### 4.1 仕様を1か所で管理する

同じ内容をSteeringに書き写すと、片方だけが古くなります。仕様のファイルを参照します。`.kiro/steering/backend-rules.md`の例です。

```markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/api/**/*.ts'
---

# API統合ガイドライン

API仕様:
#[[file:docs/openapi.yaml]]

- 認証トークンをログに出力しない
- エラーには、利用者に見せる文章と調査用のコードを分けて持たせる
```

参照したファイルの内容も、コンテキストに含まれます。大きなファイルを`always`から参照しないでください。

### 4.2 環境変数を説明する

`.env`は参照しません。変数名だけを書いた`.env.example`を用意し、それを参照します。

```bash
# .env.example
NODE_ENV=development
API_BASE_URL=http://localhost:3000
DATABASE_URL=
JWT_SECRET=
```

```markdown
使用する環境変数:
#[[file:.env.example]]
```

Kiroに読ませたくないファイルは、プロジェクトのルートに`.kiroignore`を作って指定します。書き方は`.gitignore`と同じです。

```gitignore
.env
.env.*
!.env.example
*.pem
```

Kiroの設定で「Agent Ignore Files」を検索し、`.kiroignore`が含まれているか確認します。含まれていなければ追加します。

## 5. トラブルシューティング

### 5.1 適用されない

1. ファイルの1行目が`---`か確認します。

   ```bash
   head -n 5 .kiro/steering/frontend-rules.md
   ```

2. `fileMatch`の場合は、パターンに合うファイルを`#file`で渡して試します。
3. パターンを引用符で囲んでいるか確認します。`fileMatchPattern: **/*.ts`のように`*`で始まる値は、引用符がないとYAMLとして読めません。

### 5.2 参照が解決されない

`scripts/validate-steering.sh`を実行し、表示されたパスを直します。

### 5.3 ファイルが大きくなりすぎた

行数で機械的に分けず、内容のまとまりで分けます。

1. 「画面」「API」「テスト」など、使う場面ごとに見出しを分類します。
2. 場面ごとに新しいファイルを作り、それぞれの1行目からfront matterを書きます。
3. 移した内容を元のファイルから削除します。残すと二重に読み込まれます。

## まとめ

- チームのルールは`.kiro/steering/`に置き、Gitで管理する
- 個人の好みは`~/.kiro/steering/`に置く
- `always`は短くし、場面が限られるルールは`fileMatch`や`manual`にする
- 参照はワークスペースのルートからのパスで書き、CIで検査する

> 📖 **公式ドキュメント**: [Steering](https://kiro.dev/docs/steering/)

次は、[コンテキスト制御とメモリ管理ガイド](context-memory-management.md)に進みます。

---

## 📚 学習進捗チェック

このセクションを完了したら、以下の項目ができるようになっているか確認してください：

- [ ] 個人用とチーム共用のSteeringファイルを使い分けられる
- [ ] 適用する場面に合わせて`inclusion`を選べる
- [ ] プルリクエストでルールを変更できる
- [ ] 参照先の誤りを自動で検査できる

---

### 🔗 関連リソース
- [📁 Steeringテンプレート](../../templates/steering/)
- [📋 Steering設計原則](../chapter2/steering-design-principles.md)
- [🛠️ トラブルシューティング](../troubleshooting/common-issues.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **第3章** 2 / 3 ■■□
- **全体** 12 / 13 ■■■■■■■■■■■■□
- **読む時間の目安** 約6分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| [← チーム開発セットアップ](team-development-setup.md) | [🏠 目次](../../README.md) | [コンテキスト管理 →](context-memory-management.md) |

[↑ このページの先頭へ戻る](#steeringファイル管理戦略ガイド)

<!-- footer:end -->
