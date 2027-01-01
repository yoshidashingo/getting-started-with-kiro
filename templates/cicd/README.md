# CI/CD設定テンプレート

継続的インテグレーション・デプロイメント（CI/CD）の設定テンプレート集です。プロジェクトの規模や要件に応じて適切なテンプレートを選択してください。

## 📁 テンプレート一覧

配布しているのは [基本のGitHub Actions](github-actions/basic-ci.yml) です。Webアプリ向けの応用例はサンプルの [CI](../../examples/webapp-backup/.github/workflows/ci.yml)、[デプロイ](../../examples/webapp-backup/.github/workflows/deploy.yml)、[Docker Compose](../../examples/webapp-backup/docker-compose.yml) で確認できます。

## 🚀 使用方法

1. 対象に package-lock.json があり、`npm ci` が成功するか確認します。
2. 下記の例で基本CIをコピーします。既存のワークフローは上書きせず、必要な処理を統合します。
3. `[PROJECT_NAME]` と `[NODE_VERSION]` をプロジェクト名と使用中のNode.jsの版に置き換えます。
4. `npm run` で利用可能なスクリプトと照合します。特に `lint`、`format:check`、`type-check`、`test:unit`、`test:coverage`、`build` は対象のコマンド名に合わせてください。

```bash
mkdir -p .github/workflows
cp -i templates/cicd/github-actions/basic-ci.yml .github/workflows/ci.yml
```

テスト用のブランチで確認し、デプロイ権限は基本CIに与えません。

## 📋 テンプレート詳細

### basic-ci.yml
最小限のCI設定で、コード品質チェックと基本テストを実行。

**含まれる処理:**
- コード品質チェック（ESLint, Prettier）
- 単体テスト実行
- ビルド確認

**適用場面:**
- 個人プロジェクト
- プロトタイプ開発
- 学習プロジェクト

### 応用例　WebアプリのCIを作る場合
Webアプリケーション開発に特化したCI設定。

**含まれる処理:**
- フロントエンド・バックエンドの並列テスト
- E2Eテスト実行
- セキュリティスキャン
- Docker イメージビルド

**適用場面:**
- フルスタックWeb開発
- チーム開発
- 商用プロジェクト

### 応用例　AWSへのデプロイを設計する場合
AWS環境への手動デプロイ設定。同じコミットのCIが成功していることを確認してから始めます。

**含まれる処理:**
- ECRへのイメージプッシュ
- ECSサービス更新
- データベースマイグレーション
- ヘルスチェック

**適用場面:**
- AWS環境での運用
- 本番デプロイメント
- 継続的デリバリー

## 🔧 カスタマイズ方法

### 環境変数の設定

```yaml
env:
  NODE_VERSION: '[NODE_VERSION]'
  PYTHON_VERSION: '[PYTHON_VERSION]'
  AWS_REGION: '[AWS_REGION]'
  PROJECT_NAME: '[PROJECT_NAME]'
```

### 条件付き実行

`on`は1つのワークフローに1回だけ書き、複数の条件をその中に並べます。

```yaml
on:
  # 特定のブランチでのみ実行
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]
  # 手動実行オプション
  workflow_dispatch:
    inputs:
      environment:
        description: 'Deployment environment'
        required: true
        default: 'staging'
```

### 並列実行の設定

```yaml
strategy:
  matrix:
    node-version: [22, 24, 26]
    os: [ubuntu-latest, windows-latest, macos-latest]
```

### キャッシュの活用

```yaml
- name: Cache dependencies
  uses: actions/cache@v6
  with:
    path: ~/.npm
    key: ${{ runner.os }}-node-${{ hashFiles('**/package-lock.json') }}
    restore-keys: |
      ${{ runner.os }}-node-
```

## 🛠️ トラブルシューティング

### よくある問題

#### 1. テストが不安定

**症状:**
```
Tests are flaky and sometimes fail
```

**解決方法:**
まず原因（固定時間の待機、テスト間で共有したデータ、外部サービスへの依存）を直します。調査中だけ再試行する場合は、すべて失敗したときに必ず失敗で終わらせます。

```yaml
- name: Run tests with retry
  run: |
    for i in {1..3}; do
      if npm test; then exit 0; fi
      echo "Test failed (attempt $i)"
      sleep 10
    done
    exit 1
```

#### 2. ビルド時間が長い

**症状:**
```
CI pipeline takes too long to complete
```

**解決方法:**
```yaml
# 並列実行とキャッシュの活用
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        test-group: [unit, integration, e2e]
    steps:
    - uses: actions/checkout@v7
    - uses: actions/setup-node@v7
      with:
        node-version: '24'
        cache: 'npm'
    - run: npm ci
    - run: npm run test:${{ matrix.test-group }}
```

#### 3. デプロイが失敗する

**症状:**
```
Deployment fails with permission errors
```

**解決方法:**
```yaml
jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write # OIDCに必要
    steps:
    # 長期間有効なアクセスキーの代わりにIAMロールを使う
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v6
      with:
        role-to-assume: ${{ secrets.AWS_ROLE_ARN }}
        aws-region: ${{ env.AWS_REGION }}
```

## 📚 ベストプラクティス

### 1. セキュリティ

```yaml
# シークレットの適切な管理
env:
  DATABASE_URL: ${{ secrets.DATABASE_URL }}
  API_KEY: ${{ secrets.API_KEY }}

# 最小権限の原則
permissions:
  contents: read
  pull-requests: write
```

### 2. パフォーマンス

```yaml
# 効率的なキャッシュ戦略
- uses: actions/cache@v6
  with:
    path: ~/.npm # npm ciはnode_modulesを作り直すため、キャッシュしない
    key: ${{ runner.os }}-deps-${{ hashFiles('**/package-lock.json') }}
```

### 3. 可読性

```yaml
# 明確なジョブ名とステップ名
jobs:
  code-quality:
    name: Code Quality Check
    steps:
    - name: Run ESLint
      run: npm run lint
    
    - name: Check code formatting
      run: npm run format:check
```

### 4. 監視とアラート

```yaml
# 失敗時の通知
- name: Notify on failure
  if: failure() # 同じジョブ内の前のステップが失敗したとき
  env:
    SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
  run: |
    curl --fail --silent --show-error -H 'Content-Type: application/json' \
      --data '{"text": "CI Pipeline failed!"}' "$SLACK_WEBHOOK_URL"
```

通知を別のジョブにする場合は、`contains(needs.*.result, 'failure')`で先行ジョブの結果を判定します（[基本CI](github-actions/basic-ci.yml)の`notify`ジョブを参照）。

## 📈 メトリクスと改善

### 測定指標

```yaml
# パフォーマンスメトリクス
- name: Measure build time
  run: |
    echo "Build started at: $(date)"
    npm run build
    echo "Build completed at: $(date)"

# テストメトリクス
- name: Generate test report
  run: npm run test:coverage
  
- name: Upload coverage
  uses: codecov/codecov-action@v7
  with:
    token: ${{ secrets.CODECOV_TOKEN }}
```

### 継続的改善

```markdown
# 改善サイクル
1. メトリクス収集
2. ボトルネック特定
3. 最適化実施
4. 効果測定
5. フィードバック反映
```

---

<div align="center">

| [← テンプレート一覧](../README.md) | [🏠 目次](../../README.md) |
|:---:|:---:|

</div>

---

### 🔗 関連リソース
- [📝 設計・レビュー・実装](../../docs/chapter2/design-review-implementation.md)
- [🔀 Git PRワークフロー](../../docs/chapter2/git-pr-workflow.md)
- [🛠️ トラブルシューティング](../../docs/troubleshooting/common-issues.md)