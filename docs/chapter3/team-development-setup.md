# チーム開発セットアップガイド

## 概要

このガイドでは、GitHubリポジトリを作り、Kiroの設定をチームで共有し、GitHub Actionsでプルリクエストを自動検査するまでを説明します。

## 前提条件

- Kiro IDEにサインインできること
- GitHubアカウントと[GitHub CLI](https://cli.github.com/)（`gh`）
- Node.js 24
- コミット、ブランチ、プッシュの基本が分かること

次のコマンドで確認します。

```bash
node --version
git --version
gh auth status
```

`gh auth status`でログインしていないと表示されたら、`gh auth login`を実行します。

## 1. GitHubリポジトリの作成とセットアップ

### 1.1 動くプロジェクトを作る

CIで検査する対象として、小さなReactアプリとテストを作ります。

```bash
npm create vite@latest my-team-project -- --template react-ts --no-interactive
cd my-team-project
npm install
npm install -D vitest
npm pkg set scripts.test="vitest run"
```

`src/sum.ts`を作ります。

```typescript
export function sum(a: number, b: number): number {
  return a + b
}
```

`src/sum.test.ts`を作ります。

```typescript excerpt
import { expect, test } from 'vitest'
import { sum } from './sum'

test('2つの数を足す', () => {
  expect(sum(1, 2)).toBe(3)
})
```

3つのコマンドがすべて成功することを確認します。CIでも同じコマンドを使います。

```bash
npm run lint
npm test
npm run build
```

### 1.2 Kiroの設定を追加する

```bash
mkdir -p .kiro/steering .kiro/settings
```

`.kiro/steering/project-basics.md`に、チームのルールを書きます。1行目から`---`を書いてください。

```markdown
---
inclusion: always
---

# プロジェクトの基本

- React + TypeScriptで開発する
- 変更したら`npm run lint`、`npm test`、`npm run build`を実行する
- 秘密情報をコードに書かない
```

MCPを使う場合は、`.kiro/settings/mcp.json`をエディタで作ります。このフォルダはエージェントからの書き込みが禁止されているため、自分で保存します。次は、AWSの公開ドキュメントを調べる設定です。不要なら省略できます。

```json
{
  "mcpServers": {
    "aws-docs": {
      "command": "uvx",
      "args": ["awslabs.aws-documentation-mcp-server@latest"],
      "env": {
        "FASTMCP_LOG_LEVEL": "ERROR"
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

詳細は[AWSドキュメントのMCP設定](../chapter2/aws-mcp-setup.md)を参照してください。

### 1.3 GitHubに登録する

秘密情報を誤って登録しないように、`.gitignore`に`.env`を追加します。

```bash
printf '\n.env\n.env.*\n!.env.example\n' >> .gitignore
git init -b main
git add .
git status
```

`git status`の一覧に、`node_modules`や`.env`が含まれていないことを確認してから、コミットします。次の`gh repo create`は、非公開のリポジトリを作ってプッシュします。

```bash
git commit -m "chore: initialize project"
gh repo create my-team-project --private --source=. --push
```

### 1.4 mainブランチを守る

このガイドでは、`main`から作業用のブランチを作り、プルリクエストで戻す方法（GitHub Flow）を使います。

GitHubのリポジトリの「Settings」→「Rules」→「Rulesets」で、`main`に次のルールを設定します。

- プルリクエストを必須にする
- 1人以上の承認を必須にする
- ステータスチェックの成功を必須にする（`test`は、次の節のワークフローを一度実行すると選べるようになります）

非公開リポジトリでルールを有効にできるかどうかは、GitHubのプランによって異なります。使えない場合は、`main`に直接プッシュしないことをチームで決めます。

## 2. GitHub Actionsの統合

### 2.1 プルリクエストを検査する

作業用のブランチを作ります。

```bash
git switch -c ci/add-checks
mkdir -p .github/workflows
```

`.github/workflows/ci.yml`を作ります。

```yaml
name: CI

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v7

      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version: '24'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run linting
        run: npm run lint

      - name: Run tests
        run: npm test

      - name: Build application
        run: npm run build

      - name: Validate MCP configuration
        run: |
          if [ -f .kiro/settings/mcp.json ]; then
            python3 -m json.tool .kiro/settings/mcp.json > /dev/null
          fi
```

プルリクエストを作り、検査の結果を確認します。

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add checks"
git push -u origin ci/add-checks
gh pr create --fill
gh pr checks --watch
```

「no checks reported」と表示されたら、検査がまだ始まっていません。数秒待って、`gh pr checks --watch`をもう一度実行します。

最後に「test」が成功と表示されれば完了です。失敗したら、`gh run view --log-failed`で原因を確認します。

### 2.2 デプロイを追加するとき

デプロイの方法は、使うサービスによって異なります。次の点を決めてから追加します。

| 決めること | 例 |
|---|---|
| 実行するきっかけ | ステージングは`main`へのマージ後、本番は手動 |
| 承認する人 | GitHubのEnvironment `production`で承認者を指定（利用条件は下の注意を参照） |
| 認証の方法 | 長期間有効なキーを保存せず、OIDCで一時的な認証情報を取得 |
| 成功の確認 | 公開したURLにアクセスして応答を確かめる |
| 失敗したときの戻し方 | 1つ前のバージョンをデプロイし直す |

> ⚠️ **非公開リポジトリでは、承認者を指定できない場合があります。** GitHub Free、Pro、Teamで承認者を必須にできるのは、公開リポジトリだけです。1.3で作った非公開リポジトリで使うには、GitHub Enterpriseが必要です。使えない場合、`environment: production`と書いても承認待ちにはなりません。デプロイを実行する人を決め、実行前にIssueなどで別の人の承認を記録します。条件は[GitHubの公式ドキュメント](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)で確認してください。

次は、本番用の手動ワークフローの**雛形**です。デプロイの処理を書くまでは、必ず失敗します。未完成のまま「成功」と表示されるのを防ぐためです。

```yaml
name: Deploy to Production

on:
  workflow_dispatch:
    inputs:
      version:
        description: 'デプロイするタグ（例: v1.2.3）'
        required: true

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production

    steps:
      - name: Check version format
        env:
          VERSION: ${{ inputs.version }}
        run: |
          if [[ ! "$VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
            echo "v1.2.3の形式で入力してください"
            exit 1
          fi

      - uses: actions/checkout@v7
        with:
          ref: refs/tags/${{ inputs.version }}

      - name: Deploy
        run: |
          echo "ここにデプロイの処理を書いてください"
          exit 1
```

> ⚠️ 入力された値を`run`の中に`${{ inputs.version }}`と直接書くと、入力した文字がコマンドとして実行されることがあります。例のように`env`で渡し、`"$VERSION"`で使います。

AWSへの具体的な例は、[Webアプリの設計・設定サンプル](../../examples/webapp-backup/)にあります。

## 3. チーム開発のワークフロー

### 3.1 日常的な開発フロー

1. **最新の`main`からブランチを作る**

   ```bash
   git switch main
   git pull
   git switch -c feature/task-filter
   ```

2. **Kiroで開発する**

   大きな機能ではSpecを作り、要件と設計をチームで確認してから実装します。Specのファイルも一緒にコミットします。

3. **変更を確認してコミットする**

   ```bash
   git status
   git diff
   git add src
   git commit -m "feat: add task filter"
   ```

   `git add`には、実際に変更したファイルやフォルダを指定します。Specを作った場合は、コミットの前に`git add .kiro/specs`も実行します。

   コミットの前に、[3.2の依頼文](#32-コードレビュー)でKiroにも確認を頼みます。

   `git add .`ですべてを追加する前に、意図しないファイルがないか確認してください。

4. **プルリクエストを作る**

   ```bash
   git push -u origin feature/task-filter
   gh pr create
   ```

### 3.2 コードレビュー

人にレビューを頼む前に、Kiroに確認を頼みます。実装した会話とは別に、新しいセッションを開いて送ります。同じ会話では、実装したときの思い込みがレビューにも残りやすいためです。Specがある場合は、`requirements.md`も`#file`で渡します。

`#git diff`で渡るのは、まだコミットしていない変更だけです。次の依頼は、コミットの前に送ります。

```
#git diff

この変更をレビューしてください。
- 要件と違う動作
- 入力値の検証や権限の確認の漏れ
- テストされていない条件

ファイルは変更せず、指摘に番号を付けて、問題のある場所、理由、起きる条件を教えてください。
```

コミットした後に頼む場合は、`#git diff`の代わりに「`gh pr diff`を実行し、その差分をレビューしてください」と書きます。

AIの指摘には誤りや見落としがあります。指摘ごとに、直すかどうかを人が決め、プルリクエストの説明に残します。

| 指摘 | 判断 | 理由と対応 |
|---|---|---|
| 1. 空のタスク名を保存できる | 直す | 要件に反する。検証とテストを追加した |
| 2. 一覧の取得をキャッシュすべき | 直さない | 要件に速度の条件がなく、件数も少ない |

直した後は、関係するテストを実行し直します。最後は人が差分を確認し、承認します。

### 3.3 Kiroの設定を変更するとき

`.kiro/steering/`、`.kiro/hooks/`、`.kiro/settings/mcp.json`の変更は、全員の環境に影響します。Hooksはコマンドを、MCPは外部のプログラムを実行するため、コードと同じようにレビューしてください。

## 4. 監視とメンテナンス

`.github/workflows/health-check.yml`で、依存パッケージの脆弱性を毎週確認します。

```yaml
name: Project Health Check

on:
  schedule:
    - cron: '0 0 * * 1'  # 月曜日の0時（UTC）。日本時間では9時
  workflow_dispatch:

permissions:
  contents: read

jobs:
  health-check:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-node@v7
        with:
          node-version: '24'

      - name: List outdated packages
        run: npm outdated || true  # 更新があると終了コード1になるため、表示だけにする

      - name: Check vulnerabilities
        run: npm audit --audit-level=high
```

## 5. トラブルシューティング

### GitHub Actionsが失敗する

```bash
gh run list
gh run view --log-failed
```

`npm ci`が失敗する場合は、`package-lock.json`がコミットされているか確認します。手元では成功するのにCIで失敗する場合は、Node.jsのバージョンと、コミットし忘れたファイルを確認します。

### プッシュが拒否される

`main`に直接プッシュしている可能性があります。`git branch --show-current`で、作業用のブランチにいるか確認します。

### Kiroの設定が反映されない

[よくある問題](../troubleshooting/common-issues.md)を参照してください。

## Amazon Q Developerを使っている場合

以前の教材では、Amazon Q Developerとの併用を紹介していました。AWSは、Amazon Q DeveloperのIDEプラグインのサポートを2027年4月30日に終了し、Kiroへの移行を案内しています。これから始める場合は、Kiroだけで進めてください。

なお、AWS Documentation MCPは公開ドキュメントを調べるためのサーバーです。Amazon Q Developerと接続する機能ではありません。

## まとめ

- 手元とCIで同じ検査コマンドを使う
- `main`への変更は、プルリクエストとレビューを通す
- Kiroの設定もGitで共有し、コードと同じようにレビューする
- デプロイは、承認、成功の確認、戻し方を決めてから自動化する

次は、[Steeringファイル管理戦略ガイド](steering-management.md)で、チームのルールの管理方法を学びます。

---

## 📚 学習進捗チェック

このセクションを完了したら、以下の項目ができるようになっているか確認してください：

- [ ] GitHubリポジトリを作り、`main`ブランチを守る設定ができる
- [ ] プルリクエストでテストとビルドを自動実行できる
- [ ] Kiroの設定をチームで共有できる
- [ ] デプロイを自動化する前に決めることを説明できる

---

### 🔗 関連リソース
- [📁 CI/CDテンプレート](../../templates/cicd/)
- [🛠️ トラブルシューティング](../troubleshooting/common-issues.md)
- [❓ FAQ](../troubleshooting/faq.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **第3章** 1 / 3 ■□□
- **全体** 11 / 13 ■■■■■■■■■■■□□
- **読む時間の目安** 約8分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| [← Git連携とPR](../chapter2/git-pr-workflow.md) | [🏠 目次](../../README.md) | [Steering管理戦略 →](steering-management.md) |

[↑ このページの先頭へ戻る](#チーム開発セットアップガイド)

<!-- footer:end -->
