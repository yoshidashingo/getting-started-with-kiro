# Specsワークフロー完全ガイド

## 概要

**Specs（スペック）**は、複雑な機能を体系的に開発するためのKiroの構造化されたワークフローです。要件定義、設計、タスクの3段階で文書を作り、確認しながら実装に進みます。

## Specsの基本概念

### なぜSpecsを使うのか

従来の開発では：
- 要件が曖昧なまま実装を開始
- 設計とコードが乖離
- 手戻りが多く発生
- チーム内での認識のずれ

Specsを使うと：
- ✅ 要件が明確になってから実装開始
- ✅ 設計とコードの一貫性を保持
- ✅ 段階的なレビューで手戻りを削減
- ✅ チーム全体での認識統一

### Specsの種類

| 種類 | 向いている場面 |
|---|---|
| Requirements-First | 作りたい動作が決まっている（このページで説明） |
| Design-First | 使う技術や構成が先に決まっている |
| Bugfix Spec | 不具合の原因と修正方法を整理したい |
| Quick Spec | 内容がはっきりしていて、段階ごとの承認を省きたい。確認の質問に答えると3つの文書が続けて作られる |

初めてのときは、各段階で内容を確認できるRequirements-Firstを使ってください。

### Specsの3段階

```mermaid
stateDiagram-v2
    [*] --> Requirements : アイデア
    
    Requirements : 1. 要件定義
    Design : 2. 設計
    Tasks : 3. タスク実装
    
    Requirements --> ReviewReq : 要件完成
    ReviewReq --> Requirements : フィードバック
    ReviewReq --> Design : 承認
    
    Design --> ReviewDesign : 設計完成
    ReviewDesign --> Design : フィードバック
    ReviewDesign --> Tasks : 承認
    
    Tasks --> ReviewTasks : タスクリスト完成
    ReviewTasks --> Tasks : フィードバック
    ReviewTasks --> [*] : 承認・実装開始
```

## 第1段階: 要件定義（Requirements）

### ファイル構造

```
.kiro/specs/{feature_name}/
└── requirements.md
```

### 要件ドキュメントの構成

```markdown
# Requirements Document

## Introduction
機能の概要と目的

## Requirements

### Requirement 1

**User Story:** 
As a [role], I want [feature], so that [benefit]

#### Acceptance Criteria

1. WHEN [event] THE SYSTEM SHALL [response]
2. IF [unwanted condition] THEN THE SYSTEM SHALL [response]
3. WHILE [state] THE SYSTEM SHALL [response]

### Requirement 2
...
```

### EARS形式の詳細

**EARS (Easy Approach to Requirements Syntax)** は、要件を明確に記述するための構文です。日本語で書く場合も、「いつ」「何が」「どうする」が1文で分かるようにします。

#### 基本パターン

1. **Ubiquitous (遍在的)**
   ```
   The system SHALL [action]
   
   例: The system SHALL store all user passwords as salted hashes
   ```

2. **Event-driven (イベント駆動)**
   ```
   WHEN [trigger] the system SHALL [response]
   
   例: WHEN a user clicks the submit button the system SHALL validate the form
   ```

3. **State-driven (状態駆動)**
   ```
   WHILE [state] the system SHALL [action]
   
   例: WHILE the user is logged in the system SHALL display the dashboard
   ```

4. **Optional (オプション)**
   ```
   WHERE [feature is included] the system SHALL [action]
   
   例: WHERE two-factor authentication is included the system SHALL request a one-time code
   ```

5. **Unwanted (望ましくない動作)**
   ```
   IF [condition] THEN the system SHALL [preventive action]
   
   例: IF invalid credentials are provided THEN the system SHALL reject the login attempt
   ```

### 要件作成のプロセス

#### ステップ1: Kiroに初期要件を生成させる

```
新しい機能のSpecを作成したいです。

機能名: ユーザー認証システム

概要:
- ユーザー登録機能
- ログイン/ログアウト機能
- パスワードリセット機能
- セッション管理

要件ドキュメントを作成してください。
```

#### ステップ2: レビューとフィードバック

Kiroが要件を生成したら、以下の観点でレビュー：

- [ ] どの受け入れ基準にも、操作と期待する結果による確かめ方を書けるか
- [ ] 失敗したとき、値が空のとき、同じ操作を2回したときの動作が決まっているか
- [ ] 今回作らないものが書かれているか
- [ ] 変えてはいけない既存の動作が書かれているか
- [ ] 誰が何をできて、何をできないかが書かれているか

次のような箇所があれば差し戻します。

| 差し戻す例 | 直した例 |
|---|---|
| 「ログインは速いこと」。合格の線がない | 「ログインの要求の95%に、2秒以内で応答する」 |
| 「不正なログインを防ぐ」。何を不正とするか決まっていない | 「同じアカウントで5回続けて失敗したら、15分間ログインを拒否する」 |
| パスワード再設定の後、ログイン中のほかの端末をどうするか書かれていない | 「再設定が完了したら、ほかの端末のセッションをすべて無効にする」 |

#### ステップ3: 反復的な改善

```
要件を確認しました。以下の点を追加してください：

1. 2要素認証のサポート
2. ソーシャルログイン（Google、GitHub）
3. アカウントロック機能（不正ログイン試行時）
4. パスワード強度の要件
```

#### Analyze Requirementsで矛盾と抜けを探す

Kiroには、設計に進む前に要件全体を調べる[Analyze Requirements](https://kiro.dev/docs/specs/analyze-requirements/)があります。要件どうしの矛盾、人によって解釈が分かれる語、書かれていない前提や条件を指摘します。

1. 要件が作られたら、チャットの選択肢、またはエディタの「Continue」メニューから「Analyze Requirements」を選びます。終わるまでに数分かかることがあります。
2. 指摘ごとに、提案された修正を選ぶ、自分で答えを書く、意図した曖昧さとして却下する、のどれかを決めます。
3. 決めた内容は`requirements.md`に反映されます。差分を読み、自分の判断と合っているか確かめます。
4. 要件を手で直したら、もう一度実行できます。

指摘が正しいとは限らず、指摘がなくても要件が正しいとは限りません。採否は人が決め、却下した理由も残します。

対象はFeature Specsです（種類が記録されていないSpecでも使えます）。Bugfix Specでは使えません。[公式の対応表](https://kiro.dev/docs/specs/)では、IDEとCLIが対応し、WebとMobileは対象外です。上の手順はIDEのものです（いずれも2027-01-02に確認）。

#### ステップ4: 承認して次へ進む

```
要件を確認しました。承認します。
設計フェーズに進んでください。
```

> ⚠️ **重要**: 承認する前に、必ず`requirements.md`を自分で読んでください。画面に次へ進むボタンがある場合は、ボタンでも進めます。

### 要件定義のベストプラクティス

#### 1. 具体的で測定可能な基準

```
# 悪い例
The system SHALL be fast

# 良い例
WHEN a user submits a search query the system SHALL return results within 2 seconds for 95% of requests
```

#### 2. 優先順位の明確化

```markdown
### Requirement 1 (Priority: High)
**User Story:** As a user, I want to log in securely...

### Requirement 2 (Priority: Medium)
**User Story:** As a user, I want to reset my password...

### Requirement 3 (Priority: Low)
**User Story:** As a user, I want to customize my profile...
```

#### 3. 制約条件の明記

```markdown
## Constraints

### Technical Constraints
- Must support the latest two versions of Chrome, Firefox, Safari, and Edge
- Must work on mobile devices
- Must integrate with existing OAuth2 provider

### Business Constraints
- Development timeline: 6 weeks
- Budget: $50,000
- Team size: 3 developers

### Regulatory Constraints
- Must comply with GDPR
- Must comply with CCPA
- Must implement data retention policies
```

## 第2段階: 設計（Design）

### ファイル構造

```
.kiro/specs/{feature_name}/
├── requirements.md
└── design.md
```

### 設計ドキュメントの構成

```markdown
# Design Document

## Overview
設計の全体像

## Architecture
システムアーキテクチャ

## Components and Interfaces
コンポーネント設計

## Data Models
データモデル

## Error Handling
エラー処理戦略

## Testing Strategy
テスト戦略
```

### 設計作成のプロセス

#### ステップ1: Kiroに設計を生成させる

```
要件に基づいて設計ドキュメントを作成してください。

技術スタック:
- Frontend: React + TypeScript
- Backend: Node.js + Express
- Database: PostgreSQL
- Authentication: JWT

以下を含めてください:
- システムアーキテクチャ図
- データベーススキーマ
- API設計
- セキュリティ考慮事項
```

#### ステップ2: 設計のレビュー

レビュー観点：

- [ ] 要件の番号ごとに、担当する部分を指させるか
- [ ] 要件にない機能や部品が増えていないか
- [ ] 外部のサービスやデータベースが失敗したときの動作が書かれているか
- [ ] 要件に書いた数値や権限を、どこで守るか書かれているか
- [ ] 選んだ方法の理由と、選ばなかった方法が書かれているか
- [ ] 各要件をどのテストで確かめるか書かれているか

次のような箇所があれば差し戻します。

| 差し戻す例 | 頼み方の例 |
|---|---|
| 要件にないキャッシュサーバーが追加されている | 必要とする要件の番号を示すか、削除してください |
| 「エラーを適切に処理する」とだけ書かれている | メールの送信に失敗したときの画面の表示と、保存するデータを書いてください |
| 既存のログイン画面への影響が書かれていない | 変更するファイルと、変えない動作を書いてください |

#### ステップ3: 詳細化の依頼

```
設計を確認しました。以下の点を詳細化してください：

1. データベーススキーマにインデックス設計を追加
2. API設計にレート制限の仕様を追加
3. エラーハンドリングに具体的なエラーコードを定義
4. セキュリティにCSRF対策を追加
```

#### ステップ4: 承認して次へ進む

```
設計を承認します。
タスク分割フェーズに進んでください。
```

### 設計のベストプラクティス

#### 1. 図解の活用

````markdown
## System Architecture

```mermaid
graph TD
    A[Client] --> B[Load Balancer]
    B --> C[Web Server 1]
    B --> D[Web Server 2]
    C --> E[Application Server]
    D --> E
    E --> F[Database Primary]
    E --> G[Database Replica]
    E --> H[Redis Cache]
    E --> I[Message Queue]
```
````

#### 2. 具体的なコード例

````markdown
## Authentication Flow

```typescript
interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthToken>;
  logout(token: string): Promise<void>;
  refreshToken(refreshToken: string): Promise<AuthToken>;
  validateToken(token: string): Promise<boolean>;
}

class JWTAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthToken> {
    // Implementation
  }
}
```
````

#### 3. トレードオフの明記

```markdown
## Design Decisions

### Decision 1: JWT vs Session-based Authentication

**Chosen:** JWT

**Rationale:**
- Pros: Stateless, scalable, works well with microservices
- Cons: Cannot revoke tokens easily, larger payload size

**Alternatives Considered:**
- Session-based: Better for token revocation but requires shared state
- OAuth2: Too complex for current requirements

**Mitigation:**
- Implement short-lived access tokens (15 minutes)
- Use refresh tokens for long-term sessions
- Maintain token blacklist for critical revocations
```

## 第3段階: タスク分割・実装（Tasks）

### ファイル構造

```
.kiro/specs/{feature_name}/
├── requirements.md
├── design.md
└── tasks.md
```

### タスクリストの構成

```markdown
# Implementation Plan

- [ ] 1. プロジェクト基盤の構築
  - プロジェクト構造の作成
  - 依存関係のインストール
  - 基本設定ファイルの作成
  - _Requirements: 1.1, 1.2_

- [ ] 2. データモデルの実装
- [ ] 2.1 User モデルの作成
  - TypeScript型定義
  - バリデーション関数
  - _Requirements: 2.1, 2.2_

- [ ]* 2.2 ユニットテストの作成
  - User モデルのテスト
  - バリデーションのテスト
  - _Requirements: 2.1_

- [ ] 3. 認証APIの実装
...
```

### タスクの特徴

#### 階層構造

- **階層**: 親タスクとサブタスク
- **番号付け**: 1, 1.1, 1.2, 2, 2.1...
- **チェックボックス**: 進捗管理

#### オプションタスク

`*`マークでオプションタスクを示す：

```markdown
- [ ] 2. データモデルの実装
- [ ] 2.1 コア実装
  - 必須の実装
  - _Requirements: 2.1_

- [ ]* 2.2 ユニットテスト
  - テストコード（オプション）
  - _Requirements: 2.1_
```

> 💡 **オプションタスクの扱い**: `*`マークのタスクは省略できます。テストがオプションになっている場合、省略すると動作を確かめる手段が減ります。学習中と本番用のコードでは、テストも実行することをお勧めします。

#### 要件参照

各タスクは要件を参照：

```markdown
- [ ] 1.1 ユーザー登録APIの実装
  - POST /api/auth/register エンドポイント
  - バリデーション処理
  - パスワードハッシュ化
  - _Requirements: 1.1, 1.2, 3.1_
```

### タスク作成のプロセス

#### ステップ1: Kiroにタスクリストを生成させる

```
設計に基づいてタスクリストを作成してください。

要件:
- 各タスクは、1回で変更内容を確認できる大きさ
- テスト駆動開発を推奨
- 段階的にリリース可能な構成
- 依存関係を明確に

優先順位:
1. 認証機能（必須）
2. ユーザー管理（重要）
3. プロフィール機能（低優先度）
```

#### ステップ2: タスクのレビュー

レビュー観点：

- [ ] 1つのタスクの差分を、1回で読み切れるか
- [ ] どのタスクにも、終わったことを確かめるコマンドか操作があるか
- [ ] すべての要件の番号が、どれかのタスクに出てくるか
- [ ] 先に終える必要があるタスクが、前に並んでいるか
- [ ] 必要なテストが、任意（`*`）のタスクになっていないか

次のような箇所があれば差し戻します。

| 差し戻す例 | 頼み方の例 |
|---|---|
| 「認証を実装する」とだけ書かれ、確認方法がない | 確認するコマンドと期待する結果を足してください |
| 要件3.1を参照するタスクがない | 要件3.1を実装し、テストするタスクを足してください |
| ログイン失敗時のテストが任意になっている | 必須のタスクに変えてください |

#### ステップ3: 調整の依頼

```
タスクリストを確認しました。以下の調整をお願いします：

1. タスク2.1が大きすぎるので、2つに分割してください
2. タスク3にデータベースマイグレーションを追加してください
3. E2Eテストのタスクを追加してください
```

#### ステップ4: 承認して次へ進む

```
タスクリストを承認します。
実装を開始できます。
```

### タスク実装の方法

#### 方法1: tasks.mdから直接実行

1. `tasks.md`ファイルを開く
2. 各タスクの横にある「Start task」ボタンをクリック
3. Kiroが1つのタスクを実装
4. 変更内容とテストの結果を確認し、次のタスクへ進む

#### 方法2: チャットで指定

```
タスク2.1「User モデルの作成」を実装してください。
```

#### 方法3: 複数タスクの一括実行

```
タスク2（データモデルの実装）の
全サブタスクを順番に実装してください。
```

「Run all Tasks」を使うと、すべてのタスクを続けて実行できます。依存関係のないタスクは並行して進みます。変更が多くなるため、事前にGitでコミットしておきます。

### タスク実装のベストプラクティス

#### 1. 1タスクずつ実装

```
# 推奨
タスク1を実装 → レビュー → タスク2を実装 → レビュー

# 非推奨
タスク1-5を一気に実装 → まとめてレビュー
```

#### 2. テストを含める

```markdown
- [ ] 2. ユーザー登録機能
- [ ] 2.1 実装
  - API エンドポイント
  - バリデーション
  - データベース保存

- [ ] 2.2 テスト
  - 正常系テスト
  - 異常系テスト
  - エッジケーステスト
```

#### 3. 段階的な統合

```markdown
- [ ] 1. 基本機能の実装
- [ ] 2. 単体テストの実行
- [ ] 3. 統合テストの実行
- [ ] 4. 他機能との統合
- [ ] 5. E2Eテストの実行
```

## 反復的な改善プロセス

### 各段階でのフィードバックループ

```mermaid
graph LR
    A[Kiroが生成] --> B[ユーザーがレビュー]
    B --> C{承認?}
    C -->|No| D[フィードバック]
    D --> A
    C -->|Yes| E[次の段階へ]
```

### フィードバックの例

#### 要件段階

```
要件を確認しました。以下の点を修正してください：

1. Requirement 2の受け入れ基準が曖昧です
   → 具体的な数値基準を追加してください

2. セキュリティ要件が不足しています
   → OWASP Top 10への対応を追加してください

3. パフォーマンス要件を追加してください
   → レスポンス時間の目標値を設定してください
```

#### 設計段階

```
設計を確認しました。以下の点を改善してください：

1. データベーススキーマにインデックスが不足
   → 頻繁に検索されるカラムにインデックスを追加

2. エラーハンドリングが不十分
   → 各エラーケースの処理方法を明確化

3. キャッシュ戦略を追加
   → Redisを使用したキャッシュ設計を追加
```

#### タスク段階

```
タスクリストを確認しました。以下を調整してください：

1. タスク3が大きすぎます
   → 3.1, 3.2, 3.3に分割してください

2. デプロイメントタスクが不足
   → Docker設定とCI/CD設定のタスクを追加

3. ドキュメント作成タスクを追加
   → API ドキュメントとREADME更新のタスクを追加
```

## トラブルシューティング

### 問題1: 承認しても次に進まない

**解決方法**: 画面に次へ進むボタンがあれば押します。なければ、次に作ってほしいファイルを具体的に伝えます。

```
要件を承認します。design.mdを作成してください。
```

Kiroから質問が出ている場合は、先に答えます。

### 問題2: 生成された内容が期待と異なる

**原因**: 指示が不明確

**解決方法**:
```
# 不明確な指示
「ユーザー機能を作りたい」

# 明確な指示
「ユーザー機能のSpecを作成したいです。

含める機能:
- ユーザー登録（メール認証付き）
- ログイン/ログアウト
- プロフィール編集
- パスワード変更

技術要件:
- JWT認証
- PostgreSQLデータベース
- RESTful API

セキュリティ要件:
- パスワードハッシュ化（bcrypt）
- CSRF対策
- レート制限」
```

### 問題3: タスクが大きすぎる

**原因**: 分割が不十分

**解決方法**:
```
タスク2が大きすぎます。
以下のように分割してください：

- [ ] 2. ユーザー管理機能
- [ ] 2.1 データモデルの作成
- [ ] 2.2 リポジトリ層の実装
- [ ] 2.3 サービス層の実装
- [ ] 2.4 コントローラー層の実装
- [ ] 2.5 APIエンドポイントの実装
- [ ]* 2.6 ユニットテストの作成
```

## 高度な活用方法

### 1. 既存Specの更新

```
既存のユーザー認証Specを更新したいです。

追加機能:
- 2要素認証
- ソーシャルログイン

requirements.mdに追加要件を記載してください。
```

要件を変えたら、design.mdとtasks.mdも合わせて更新します。

### 2. Specの分割

```
現在のSpecが大きくなりすぎました。
以下のように分割してください：

1. user-authentication (認証機能)
2. user-profile (プロフィール機能)
3. user-settings (設定機能)

各Specに適切に要件を振り分けてください。
```

### 3. Specの統合

```
以下の2つのSpecを統合したいです：

- user-management
- user-permissions

統合後のSpec名: user-system

要件、設計、タスクを統合してください。
```

## まとめ

Specsワークフローの効果的な活用により：

1. **明確な要件**: EARS形式による具体的な要件定義
2. **体系的な設計**: 包括的な設計ドキュメント
3. **実装可能なタスク**: 小さく管理しやすいタスク分割
4. **反復的改善**: 各段階でのレビューとフィードバック
5. **段階的な検証**: タスクごとに動作を確認

> 💡 **成功の鍵**: 各段階の文書を自分で読み、直したい点を伝えてから次へ進みます。

> 📖 **公式ドキュメント**: [Specs](https://kiro.dev/docs/specs/)

---

## 📚 関連リソース

- [🏠 目次](../../README.md)
- [📖 Kiro基礎解説](../chapter1/kiro-introduction.md)
- [🎮 テトリス作成チュートリアル](../chapter1/tetris-tutorial.md)
- [🚀 本格的なアプリ開発](../chapter2/design-review-implementation.md)
- [🛠️ トラブルシューティング](../troubleshooting/common-issues.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **機能リファレンス** 3 / 6 ■■■□□□
- **読む時間の目安** 約9分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| [← Chat Context](chat-context.md) | [🏠 目次](../../README.md) | [Steering →](steering-advanced.md) |

[↑ このページの先頭へ戻る](#specsワークフロー完全ガイド)

<!-- footer:end -->
