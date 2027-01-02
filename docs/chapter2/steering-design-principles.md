# Steeringファイルに設計原則を定義しよう

Steeringファイルは、Kiroでプロジェクト固有のルールや標準を定義し、AIとの協働開発を効率化するための重要な機能です。このセクションでは、Steeringファイルの概念、作成方法、そして効果的な設計原則の定義方法を学習します。

## 学習目標

- Steeringファイルの概念と利点を理解する
- プロジェクト固有の設計原則を定義する方法を習得する
- チーム開発での一貫性を保つ仕組みを学ぶ
- 実践的なSteeringファイルの作成と管理方法を身につける

## Steeringファイルとは

### 概念

**Steeringファイル**は、Kiroが開発プロセスで参照するプロジェクト固有のガイドラインやルールを定義するMarkdownファイルです。これにより、AIが一貫した開発スタイルでコードを生成し、プロジェクトの品質を維持できます。

### 主な機能

```mermaid
graph TD
    A[Steeringファイル] --> B[コーディング規約]
    A --> C[設計原則]
    A --> D[技術スタック]
    A --> E[プロジェクト固有ルール]
    
    B --> F[一貫したコード生成]
    C --> G[適切な設計判断]
    D --> H[技術選択の統一]
    E --> I[プロジェクト要件の遵守]
    
    style A fill:#ff9800
    style F fill:#4caf50
    style G fill:#4caf50
    style H fill:#4caf50
    style I fill:#4caf50
```

### 利点

- **一貫性の確保**: チーム全体で統一された開発スタイル
- **品質向上**: 事前定義されたルールによる品質保証
- **効率化**: 繰り返し説明する必要がない
- **知識共有**: プロジェクトの暗黙知を明文化

このページの仕様は、[公式のSteering](https://kiro.dev/docs/steering/)を2027-01-02に確認した内容です（公式ページの最終更新は2026-12-21）。

## ステップ1: Steeringファイルの基本構造

### 1.1 ファイル配置場所

Steeringファイルは`.kiro/steering/`フォルダに配置します：

```
.kiro/
└── steering/
    ├── product.md             # 基礎ファイル: 製品の目的と利用者
    ├── tech.md                # 基礎ファイル: 技術スタックと技術的な制約
    ├── structure.md           # 基礎ファイル: 構成、命名、アーキテクチャ
    ├── project-basics.md      # プロジェクト基本原則
    ├── coding-standards.md    # コーディング規約
    ├── architecture.md        # アーキテクチャガイド
    └── security.md           # セキュリティガイドライン
```

### 1.2 基本的なファイル構造

Steeringファイルの基本構造：

```markdown
---
inclusion: always
---

# ファイルタイトル

## 概要
このファイルの目的と適用範囲

## 原則・ルール
具体的なガイドライン

## 実装例
コード例やベストプラクティス

## 注意事項
特別な考慮事項や制約
```

### 1.3 Front-matter設定

ファイルの適用条件を設定：

front matterは、必ずファイルの1行目から書きます。前に空行やコメントがあると認識されません。

- **`inclusion: always`**: 常に適用（デフォルト）
- **`inclusion: fileMatch`**: 特定ファイルにマッチした時のみ適用
  - `fileMatchPattern`と組み合わせて使用（例: `'**/*.tsx'`, `'src/**/*.js'`）
- **`inclusion: manual`**: 手動で指定した時のみ適用
  - チャットで`#ファイル名`または`/ファイル名`を使って呼び出す
- **`inclusion: auto`**: 依頼の内容が`description`に合うとKiroが判断した時に適用
  - `name`と`description`が必須

CLIで4つのモードがそろって使えるのはV3です。V1とV2で自動的に読み込まれるのは`always`のファイルで、`fileMatch`と`manual`のファイルは読み込まれません。

`always`のファイルは毎回コンテキストに入るので、短く保ちます。自分で書いた`always`のファイルが1つで40,000文字、合計で100,000文字を超えると、IDE、Kiro for VS Code、CLI V3が警告します。超えた場合は、内容を削るか、`description`を付けて`auto`にします。

> 💡 **公式ドキュメント**: Steeringの詳細は [公式のSteeringガイド](https://kiro.dev/docs/steering/) を参照してください

### 1.4 ほかの仕組みとの使い分け

ルールや手順をKiroに伝える方法は、Steeringだけではありません。

| 仕組み | 向いている内容 | 読み込まれ方 |
|---|---|---|
| Steering（`.kiro/steering/`） | プロジェクトの設計原則、規約、構成 | `inclusion`で選ぶ |
| [`AGENTS.md`](https://agents.md/) | ほかのAIツールとも共有したい指示 | 常に読み込まれる（`inclusion`は使えない） |
| [Skills](https://kiro.dev/docs/skills/)（`.kiro/skills/`） | スクリプトや資料を伴う作業手順 | 最初は名前と説明だけで、必要なときに本文を読み込む |
| [Memory](https://kiro.dev/docs/memory/) | Kiroが作業から学んだ情報 | 有効にした場合に、関連する場面で使う |

`AGENTS.md`は、ワークスペースのルート、サブフォルダ、`~/.kiro/steering/`に置けます。同じルールをSteeringと`AGENTS.md`の両方に書かないでください。必ず守らせたいルールは、Memoryに任せずSteeringに書きます。

## ステップ2: プロジェクト基本原則の定義

### 2.1 基礎ファイルを生成する

最初に、Kiroが用意している3つの基礎ファイル（`product.md`、`tech.md`、`structure.md`）を作ります。初期設定では、どれも毎回読み込まれます。

- **IDE**: KiroパネルのSteeringで**Generate Steering Docs**を押します。**+**ボタンから**Foundation steering files**を選んでも作れます
- **CLI**: `.kiro/steering/`に3つのファイルを自分で作るか、チャットで生成を依頼します

生成された内容は下書きです。事実と違う記述や、守らせたくない記述がないか読んで直してから、コミットします。そのうえで、基礎ファイルに書ききれない設計原則を、次の手順で追加します。

### 2.2 基本原則ファイルの作成

`.kiro/steering/project-basics.md`を作成：

```
Kiroのチャットで以下のように入力してください：

プロジェクトの基本原則を定義するSteeringファイルを作成したいです。
.kiro/steering/project-basics.md に以下の内容を含むファイルを作成してください：

1. このプロジェクトで決めたことと、その理由
2. 変えてはいけないこと
3. 人に確認してから進めること
4. 作業を終える前に実行するコマンド

技術スタックはtech.mdに書いてあるので、重ねて書かないでください。
機能ごとの要件と実装の順番はSpecに書くので、含めないでください。
決定と理由が分からない項目は、推測で埋めずに質問してください。
```

### 2.3 固有の決定と理由を書く

「保守しやすいコードを書く」「ユーザーを最優先に考える」のような一般論は、判断の手掛かりになりにくく、毎回コンテキストを使います。コードを読んでも分からない決定と、その理由に絞ります。

```markdown
---
inclusion: always
---

# プロジェクト基本原則

## 決めたこと
- 日時はUTCで保存し、表示するときだけ変換する（利用者のタイムゾーンが複数あるため）
- 削除は論理削除にする（誤って消したタスクを30日間戻せるようにするため）

## 変えてはいけないこと
- `/api/v1`の応答の形（公開済みのアプリが使っているため）

## 人に確認してから進めること
- 依存パッケージの追加（ライセンスを確認するため）

## 作業を終える前に
- `npm run lint`と`npm test`を実行し、結果を報告する
```

同じ形のひな形が[templates/steering/project-basics.md](../../templates/steering/project-basics.md)にあります。

### 2.4 技術スタックの明文化

`tech.md`に、使用技術とその理由を明記します：

```markdown
## 技術スタック

### フロントエンド
- **React 19**: コンポーネントベースの開発
- **TypeScript**: 型安全性の確保
- **Tailwind CSS**: 効率的なスタイリング
- **TanStack Query v5**: サーバー状態管理

### バックエンド
- **Node.js + Express**: JavaScript統一による開発効率
- **PostgreSQL**: リレーショナルデータの管理
- **Prisma**: 型安全なORM

### 開発・運用
- **Docker**: 環境の統一
- **GitHub Actions**: CI/CDパイプライン
- **AWS**: クラウドインフラ
```

## ステップ3: コーディング規約の定義

### 3.1 コーディング規約ファイルの作成

`.kiro/steering/coding-standards.md`を作成：

```markdown
---
inclusion: always
---

# コーディング規約

## 命名規則

### JavaScript/TypeScript
- **変数・関数**: camelCase (`userName`, `getUserData`)
- **定数**: UPPER_SNAKE_CASE (`API_BASE_URL`, `MAX_RETRY_COUNT`)
- **クラス・コンポーネント**: PascalCase (`UserProfile`, `DataService`)
- **ファイル名**: kebab-case (`user-profile.tsx`, `data-service.ts`)

### データベース
- **テーブル名**: snake_case (`user_profiles`, `order_items`)
- **カラム名**: snake_case (`created_at`, `user_id`)

## ファイル構成

### プロジェクト構造

src/
├── components/          # 再利用可能なUIコンポーネント
│   ├── ui/             # 基本UIコンポーネント
│   └── features/       # 機能固有コンポーネント
├── pages/              # ページコンポーネント
├── hooks/              # カスタムフック
├── services/           # API・外部サービス連携
├── utils/              # ユーティリティ関数
├── types/              # TypeScript型定義
└── constants/          # 定数定義

## コード品質
- 公開関数にはJSDocで、引数の単位と例外を書く（型だけでは伝わらないため）
- エラーを握りつぶさず、呼び出し元に返す（画面側で再試行を案内するため）
- 長さとネストの上限は`eslint.config.mjs`で決める。違反したら無効化せず、関数を分ける
```

#### 機械で判定できる規則は、リンターで検査する

Steeringに書いたルールは、必ず守られるとは限りません。「関数は50行以内」「ネストは3階層まで」のように機械で判定できる規則は、値をリンターの設定に書き、Steeringには方針だけを残します。

ESLintを導入済みのプロジェクトでは、`eslint.config.mjs`の配列に次の設定を加えます。TypeScriptのファイルを検査するには、[typescript-eslint](https://typescript-eslint.io/getting-started/)の設定も必要です。

```javascript
export default [
  {
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'max-lines-per-function': ['error', 50],
      'max-depth': ['error', 3],
    },
  },
];
```

Kiroがファイルを変更するたびに検査するには、`.kiro/hooks/lint.json`を作ります。

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Lint after change",
      "trigger": "PostFileSave",
      "matcher": "^src/.*\\.(js|jsx|ts|tsx)$",
      "action": {
        "type": "command",
        "command": "npx eslint src 1>&2"
      }
    },
    {
      "name": "Lint after create",
      "trigger": "PostFileCreate",
      "matcher": "^src/.*\\.(js|jsx|ts|tsx)$",
      "action": {
        "type": "command",
        "command": "npx eslint src 1>&2"
      }
    }
  ]
}
```

違反があると、その内容がKiroに渡ります。自分がエディタで保存したときは動きません。全員に守らせる規則は、CIでも`npx eslint src`を実行します。詳しくは[Hooksガイド](../features/hooks-guide.md)を参照してください。

### 3.2 条件付き適用の設定

特定のファイルタイプにのみ適用する場合、`fileMatch`と`fileMatchPattern`を使用します：

````markdown
---
inclusion: fileMatch
fileMatchPattern: '**/*.tsx'
---

# React コンポーネント規約

このSteeringファイルは、.tsxファイルを読み込んだ時のみ適用されます。

## コンポーネント設計原則

### 単一責任の原則
- 1つのコンポーネントは1つの責任のみ
- 複雑な場合は小さなコンポーネントに分割

### Props設計
- 必要最小限のpropsのみ受け取る
- デフォルト値を適切に設定
- 型定義を明確にする

## 実装例

```typescript
interface UserCardProps {
  user: User;
  onEdit?: (user: User) => void;
  showActions?: boolean;
}

export const UserCard: React.FC<UserCardProps> = ({
  user,
  onEdit,
  showActions = true
}) => {
  // 実装
};
```
````

## ステップ4: アーキテクチャガイドの作成

### 4.1 システム設計原則

`.kiro/steering/architecture.md`を作成：

```markdown
---
inclusion: always
---

# アーキテクチャガイド

## 設計原則

### レイヤードアーキテクチャ

Presentation Layer (UI Components)
        ↓
Business Logic Layer (Hooks, Services)
        ↓
Data Access Layer (API, Database)


### 依存関係の方向
- 上位レイヤーは下位レイヤーに依存
- 下位レイヤーは上位レイヤーに依存しない
- インターフェースを通じた疎結合

## データフロー

### 状態管理
- **ローカル状態**: useState, useReducer
- **サーバー状態**: TanStack Query v5
- **グローバル状態**: Context API（最小限）

### API通信

// サービス層でAPI呼び出しを抽象化
export const userService = {
  async getUser(id: string): Promise<User> {
    const response = await api.get(`/users/${id}`);
    return response.data;
  }
};

// フックでビジネスロジックを管理
export const useUser = (id: string) => {
  return useQuery({ queryKey: ['user', id], queryFn: () => userService.getUser(id) });
};


## 認可
- 権限はAPI側で確認する（画面でボタンを隠すだけでは、直接の呼び出しを防げないため）
```

個々の機能で誰に何を許すかは、その機能のSpecに書きます。

### 4.2 パフォーマンス指針

パフォーマンスに関するガイドライン：

```markdown
## パフォーマンス最適化

### フロントエンド
- **コード分割**: React.lazy, Suspense
- **メモ化**: React.memo, useMemo, useCallback
- **画像最適化**: WebP形式、適切なサイズ
- **バンドルサイズ**: 不要なライブラリの除去

### バックエンド
- **データベース**: インデックスの適切な設定
- **キャッシュ**: Redis活用
- **API**: ページネーション実装
- **レスポンス**: 必要なデータのみ返却

### 測定指標
- **Core Web Vitals**: LCP, INP, CLS
- **API応答時間**: 95パーセンタイルで500ms以下
- **データベースクエリ**: 100ms以下
```

この内容は、性能を改善するときだけ読み込めば足ります。`inclusion: manual`の別ファイルにします。数値は書くだけでは確かめられないので、負荷テストや監視で測ります。

## ステップ5: 外部ファイル参照の活用

### 5.1 外部ドキュメントの参照

Steeringファイルから他のファイルを参照する機能を使うと、OpenAPI仕様やGraphQLスキーマなどの外部ファイルを低摩擦で活用できます：

**構文**: `#[[file:ファイルのパス]]`（ワークスペースのルートからのパスを書く）

```markdown
---
inclusion: always
---

# API設計ガイド

## OpenAPI仕様

詳細なAPI仕様は以下を参照：
#[[file:docs/api-spec.yaml]]

このファイルの内容がSteeringコンテキストに自動的に含まれます。

## 実装例

GraphQLスキーマの定義：
#[[file:src/schema/user.graphql]]

## 設計パターン

共通の設計パターン集：
#[[file:docs/patterns/common-patterns.md]]
```

Kiro IDEとCLI V3では、ファイルの一部やフォルダの一覧も参照できます。

| 書き方 | 読み込まれる内容 |
|---|---|
| `#[[file:docs/api-guidelines.md:12]]` | 12行目 |
| `#[[file:docs/api-guidelines.md:12-28]]` | 12行目から28行目 |
| `#[[folder:config]]` | `config`直下の一覧 |

> 💡 **活用のコツ**: 大きな仕様ファイルやスキーマ定義を直接Steeringファイルに書く代わりに、ファイル参照を使うことで管理が容易になります

### 5.2 設定ファイルの参照

設定ファイルを参照して一貫性を保つ：

```markdown
## 環境設定

### 環境変数の一覧（値は含めない）
#[[file:.env.example]]

### Docker設定
#[[file:docker-compose.yml]]
```

> ⚠️ **秘密情報を参照しない**: 参照したファイルの内容はAIモデルに渡されます。`.env`や`.env.production`は参照せず、値を空にした`.env.example`を使ってください。`docker-compose.yml`にもパスワードを直接書かないでください。

## ステップ6: チーム開発での活用

### 6.1 役割別Steeringファイル

チームの役割に応じたファイル作成：

```
.kiro/steering/
├── frontend-developer.md    # フロントエンド開発者向け
├── backend-developer.md     # バックエンド開発者向け
├── designer.md             # デザイナー向け
└── qa-engineer.md          # QAエンジニア向け
```

役割別のファイルは`inclusion: manual`にし、必要な人が`/frontend-developer`のように呼び出します。`always`にすると、全員に全役割のルールが適用されます。

### 6.2 プロジェクトフェーズ別設定

開発フェーズに応じた設定：

```markdown
---
inclusion: manual
---

# MVP開発フェーズ

## 優先事項
- 最小限の機能実装
- 早期リリース重視
- 技術的負債は後回し

## 制約事項
- 新しい技術の導入禁止
- 複雑な最適化は実装しない
- UIは基本的なデザインのみ

## 完了条件
- 基本機能の動作確認
- 簡単なE2Eテスト通過
- デプロイ可能な状態
```

## ステップ7: Steeringファイルの管理

### 7.1 バージョン管理

Steeringファイルの変更管理：

```bash
# Steeringファイルの変更をコミット
git add .kiro/steering/
git commit -m "Update coding standards for TypeScript"
```

変更はブランチで作業し、プルリクエストでチームの確認を受けます。

### 7.2 定期的な見直し

定期的な更新プロセス：

```markdown
## Steeringファイル見直しプロセス

### 月次レビュー
- 新しい技術動向の反映
- チームフィードバックの取り込み
- 実際の開発との乖離確認

### 四半期更新
- 大きな方針変更の検討
- 技術スタックの見直し
- パフォーマンス指標の更新

### 年次見直し
- 全体的なアーキテクチャ見直し
- 新しいベストプラクティスの導入
- 不要なルールの削除
```

### 7.3 演習: ルールの効果を比べる（約20分）

ルールを足しても、Kiroの出力が変わるとは限りません。同じ依頼を、ルールを足す前と後で比べます。

1. **困った依頼を1つ選ぶ。** 最近、Kiroの出力を手で直した依頼を選びます。例:「タスクの期限を保存する処理を追加して」と頼むと、日時が端末のタイムゾーンで保存される。
2. **合格の条件を書く。** 例: 保存する値がUTCで、末尾が`Z`になっている。
3. **足す前の結果を記録する。** 作業中の変更をコミットしてから始めます。新しいセッションで依頼を送り、条件を満たすか記録し、Kiroの変更を破棄します。毎回新しいセッションを開き、3回繰り返します。
4. **ルールを1つだけ足す。** 理由も書きます。例:「日時はUTCで保存する（利用者のタイムゾーンが複数あるため）」。ルールだけをコミットします。
5. **同じ依頼で比べる。** 依頼文、モデル、開始時のコードを変えずに、手順3と同じように3回試します。
6. **残すか決める。** 結果が良くなれば残します。変わらなければ、書き方を具体的にして1回だけ試し直し、それでも変わらなければ削除します。

| | 1回目 | 2回目 | 3回目 | 判断 |
|---|---|---|---|---|
| ルールなし | 不合格 | 合格 | 不合格 | |
| ルールあり | 合格 | 合格 | 合格 | 残す |

表は記録の例です。出力は毎回変わるため、1回だけでは偶然と区別できません。3回でも証明にはならないので、普段の作業でも同じ失敗が戻っていないか確かめます。機械で判定できる条件なら、ルールを残すだけでなく、テストやリンターも追加します。

## 実践例: Webアプリケーション開発

### 実際のSteeringファイル例

常に読み込むファイルには、どの機能を作るときにも必要な決定だけを書きます。

```markdown
---
inclusion: always
---

# タスク管理アプリ開発ガイド

## 目的と利用者
5〜10人のチームが、担当と期限の変更を見逃さないためのWebアプリ

## 決めたこと
- スタイルはTailwind CSSで書き、Material UIは追加しない（2つの見た目が混ざるのを防ぐため）
- 外部APIは`src/services`からだけ呼ぶ（テストで差し替えるため）

## 機能を作るとき
- 要件と実装の順番は`.kiro/specs/`の該当するSpecに従う
- Specにない動作が必要になったら、実装せずに質問する
```

次の内容は、ここには書きません。

| 内容 | 書く場所 | 理由 |
|---|---|---|
| 「タスクを作成、編集、削除できる」などの機能ごとの要件 | Specの`requirements.md` | 二重に書くと、片方だけ古くなる |
| 「最初にタスク管理、次に認証」などの実装の順番 | Specの`tasks.md` | 進むたびに変わる |
| 「2秒以内に応答する」などの数値の目標 | 対象の機能の`requirements.md`と、測定するテスト | 書いただけでは確かめられない |

## トラブルシューティング

### よくある問題と解決方法

#### 問題1: Steeringファイルが適用されない

**原因**: ファイルパスやfront-matter設定の誤り

**解決方法**:
```bash
# ファイル配置確認
ls -la .kiro/steering/

# front-matter構文確認
head -5 .kiro/steering/project-basics.md
```

[カスタムエージェント](https://kiro.dev/docs/custom-agents/)を使っている場合、Steeringは自動では読み込まれません。エージェントの設定の`resources`に追加します。

```json
{
  "resources": ["file://.kiro/steering/**/*.md"]
}
```

#### 問題2: 設定が競合する

**原因**: 複数のSteeringファイルで矛盾する設定

**解決方法**:
優先順位を付ける設定はありません。次のように矛盾そのものをなくします。

1. 同じ内容を扱うファイルを探す
2. 残すルールを決め、もう一方から削除する
3. 一部のファイルだけで異なるルールが必要なら、`fileMatch`で対象を限定し、「このファイルでは〇〇を優先する」と書く

ワークスペース（`.kiro/steering/`）とグローバル（`~/.kiro/steering/`）が矛盾した場合は、ワークスペースが優先されます。

#### 問題3: チーム内で設定が統一されない

**原因**: Steeringファイルの共有不足

**解決方法**:
`.kiro/steering/`をGitで管理し、プロジェクトのREADMEに次のように書きます。

```markdown
## Steeringファイル

開発前に`.kiro/steering/`の内容を確認してください。
```

## ベストプラクティス

### 1. 段階的な導入

```
1. 基本的なコーディング規約から開始
2. プロジェクト固有ルールを追加
3. 高度な設計原則を導入
4. チーム全体での運用を確立
```

### 2. 具体的で実践的な内容

```
良い例（守ったかどうかを差分で確かめられる）：
- 外部APIはsrc/servicesからだけ呼ぶ（テストで差し替えるため）
- エラーは握りつぶさず、呼び出し元に返す（画面側で再試行を案内するため）

リンターや型検査に任せる例：
- 関数は50行以内に収める → ESLintのmax-lines-per-function
- 暗黙のanyを使わない → tsconfig.jsonのstrict

悪い例：
- 良いコードを書く
- セキュリティに注意する
- パフォーマンスを考慮する
```

### 3. 理由を添える

ルールだけでなく、そう決めた理由も書きます。Kiroが、書かれていない場面で判断する手掛かりになります。

```
- 日付はUTCで保存する（利用者のタイムゾーンが複数あるため）
```

### 4. 継続的な改善

```
- 同じ問題が繰り返し起きたら、7.3の手順でルールを試す
- 効果のないルールと、不要になったルールは削除する
- チームのフィードバックを定期的に集める
```

## まとめ

Steeringファイルの活用により：

1. **一貫した開発スタイル**: チーム全体での統一された品質
2. **効率的な開発**: 繰り返し説明不要な自動化
3. **知識の蓄積**: プロジェクトノウハウの明文化
4. **品質向上**: 事前定義されたルールによる品質保証

次のセクションでは、設計パターンの基本概念とKiroでの活用方法について学習します。

---

## 📚 学習進捗チェック

このセクションを完了したら、以下の項目ができるようになっているか確認してください：

- [ ] Steeringファイルの概念と利点を理解している
- [ ] 基礎ファイルを生成して内容を直せる
- [ ] Steering、`AGENTS.md`、Skillsを使い分けられる
- [ ] プロジェクト固有の決定を、理由を添えて定義できる
- [ ] ルールを1つ選び、足す前後の結果の記録を示せる
- [ ] チーム開発での一貫性を保つ仕組みを構築できる
- [ ] Steeringファイルの作成と管理ができる
- [ ] 外部ファイル参照を活用できる

---

### 🔗 関連リソース
- [📁 Steeringテンプレート](../../templates/steering/)
- [🏗️ パターン言語解説](pattern-language.md)
- [🛠️ トラブルシューティング](../troubleshooting/common-issues.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **第2章** 3 / 7 ■■■□□□□
- **全体** 6 / 13 ■■■■■■□□□□□□□
- **読む時間の目安** 約13分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| [← AWS MCP設定](aws-mcp-setup.md) | [🏠 目次](../../README.md) | [パターン言語解説 →](pattern-language.md) |

[↑ このページの先頭へ戻る](#steeringファイルに設計原則を定義しよう)

<!-- footer:end -->
