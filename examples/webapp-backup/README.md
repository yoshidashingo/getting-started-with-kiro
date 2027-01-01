# タスク管理Webアプリケーション - 設計と設定の参考資料

第2章「本格的なアプリを作ろう」で設計するタスク管理アプリの、構成と設定の例です。

> ⚠️ **このディレクトリだけではアプリを起動できません。** アプリのソースコード、Dockerfile、ロックファイルは含まれていません。第2章で自分のアプリを作るときに、構成や設定を見比べるために使ってください。

## 含まれているファイル

| ファイル | 内容 |
|---|---|
| [package.json](package.json) | frontendとbackendをまとめて操作するnpm scriptsの例 |
| [frontend/package.json](frontend/package.json) | フロントエンドの依存パッケージとscriptsの例 |
| [backend/package.json](backend/package.json) | バックエンドの依存パッケージとscriptsの例 |
| [docker-compose.yml](docker-compose.yml) | 開発用のPostgreSQL、Redis、アプリの構成例 |
| [ci.yml](.github/workflows/ci.yml) | テスト、静的解析、イメージのビルドを行うCIの例 |
| [deploy.yml](.github/workflows/deploy.yml) | AWS ECSへ手動でデプロイするワークフローの例 |

`.github/workflows/`はこのディレクトリの中にあるため、このリポジトリのGitHub Actionsでは実行されません。

## 想定する機能

- 認証: ユーザー登録、ログイン、JWT認証
- タスク管理: 作成、編集、削除、ステータス、優先度、期限、担当者
- プロジェクト管理: メンバーと権限（Admin、Manager、Member）
- リアルタイム更新: Socket.ioによる通知

## 技術スタック

### フロントエンド
- **React 18** - UIライブラリ
- **TypeScript** - 型安全性
- **Vite** - ビルドツール
- **Tailwind CSS** - スタイリング
- **TanStack Query v5** - サーバー状態管理
- **React Hook Form** - フォーム管理
- **Socket.io Client** - リアルタイム通信

### バックエンド
- **Node.js** - ランタイム
- **Express** - Webフレームワーク
- **TypeScript** - 型安全性
- **Prisma** - ORM
- **PostgreSQL** - データベース
- **JWT** - 認証
- **Socket.io** - リアルタイム通信
- **Bcrypt** - パスワードハッシュ化

### インフラ・DevOps
- **Docker** - コンテナ化
- **AWS ECS** - コンテナオーケストレーション
- **AWS RDS** - データベース
- **AWS S3** - ファイルストレージ
- **AWS CloudFront** - CDN
- **GitHub Actions** - CI/CD

## 想定するディレクトリ構造

自分のアプリを作るときの配置例です。`（作成する）`と書いたものはここには含まれていません。

```
webapp/
├── frontend/
│   ├── src/                 # Reactアプリ（作成する）
│   ├── package.json
│   └── vite.config.ts       # （作成する）
├── backend/
│   ├── src/                 # Express API（作成する）
│   ├── prisma/              # スキーマとマイグレーション（作成する）
│   ├── package.json
│   └── tsconfig.json        # （作成する）
├── docker/                  # Dockerfile（作成する）
├── docker-compose.yml
└── .github/workflows/
```

## 自分のアプリに取り込む手順

1. 第2章に沿って、アプリのソースコードとPrismaスキーマを作ります。
2. 必要な依存関係とscriptsだけを自分の`package.json`に移し、`npm install`で作られた`package-lock.json`をコミットします。CIの`npm ci`にはこのファイルが必要です。
3. Dockerfileを作り、`docker-compose.yml`の`build`のパスと合わせます。
4. `.env`に`POSTGRES_PASSWORD`と`JWT_SECRET`を設定します。`.env`は`.gitignore`に追加し、コミットしません。`POSTGRES_PASSWORD`は接続URLにも入るため、`openssl rand -hex 32`の出力のような英数字だけの値にします。
5. フロントエンドはポート3000を使う構成です。Viteの既定は5173なので、次のように設定します。

```ts excerpt
// frontend/vite.config.ts
export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 3000 }, // コンテナの外から接続できるようにする
});
```

6. `docker compose config`で設定を検査してから、`docker compose up`で起動します。この構成は新しく始める環境用です。PostgreSQL 15で作ったデータは17でそのまま使えないため、残したい場合は先にバックアップし、[公式の移行手順](https://www.postgresql.org/docs/17/upgrading.html)に従ってください。データベースの作成後に`.env`のパスワードを変えても、既存のデータベースには反映されません。
7. CIを使うときは、ワークフローをリポジトリ直下の`.github/workflows/`に置き、呼び出すscriptsがすべて動くことを手元で確かめます。

## API仕様

### 認証エンドポイント

```
POST /api/auth/register    # ユーザー登録
POST /api/auth/login       # ログイン
POST /api/auth/logout      # ログアウト
POST /api/auth/refresh     # トークン更新
POST /api/auth/reset       # パスワードリセット
```

### タスク管理エンドポイント

```
GET    /api/tasks          # タスク一覧取得
POST   /api/tasks          # タスク作成
GET    /api/tasks/:id      # タスク詳細取得
PUT    /api/tasks/:id      # タスク更新
DELETE /api/tasks/:id      # タスク削除
```

### プロジェクト管理エンドポイント

```
GET    /api/projects       # プロジェクト一覧取得
POST   /api/projects       # プロジェクト作成
GET    /api/projects/:id   # プロジェクト詳細取得
PUT    /api/projects/:id   # プロジェクト更新
DELETE /api/projects/:id   # プロジェクト削除
```

## デプロイの構成例

ECS Fargate、RDS、CloudFront、ALBを使う構成を想定しています。

[デプロイ用ワークフロー](.github/workflows/deploy.yml)は手動で起動する例です。実行するとAWSの料金が発生します。インフラの構築、GitHub Environmentsの承認設定（非公開リポジトリではGitHub Enterpriseが必要）、費用の確認が済むまで実行しないでください。データベースのマイグレーションは、アプリのイメージを戻しても元に戻りません。古いアプリでも動くスキーマ変更にするか、バックアップからの復旧手順を用意します。

## 実装時に確認するセキュリティ項目

次の項目は実装済みではありません。自分のアプリで確認してください。

- 認可: 他人のタスクを取得・変更できないか
- 入力検証: サーバー側で検証しているか
- 秘密情報: コード、ログ、イメージに含まれていないか
- CSRFとXSS: トークンの保存場所に応じた対策があるか
- レート制限: ログインAPIに設定しているか
- 依存関係: `npm audit`で既知の脆弱性を確認したか

## 関連リンク

- [Kiroチュートリアル](../../README.md)
- [第2章: 設計・レビュー・実装](../../docs/chapter2/design-review-implementation.md)
