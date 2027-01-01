# Hooks完全ガイド

## 概要

**Hooks**は、Kiroのセッションで特定のイベントが起きたときに、シェルコマンドやエージェントへの指示を自動で実行する機能です。たとえば、Kiroがファイルを変更した直後に型チェックを走らせ、失敗した内容をそのままKiroに直させることができます。

このページはKiro IDE 1.0以降の形式（`.kiro/hooks/*.json`）を説明します。

> ⚠️ **ファイル系のHookは、エージェントがファイルを変更したときだけ動きます。** エディタで自分が編集して保存しても動きません。自分の保存に反応させたい処理は、エディタの保存時フォーマットやテストツールのwatchモードを使ってください。

## 仕組み

```mermaid
graph LR
    A[イベント発生] --> B{matcherに一致?}
    B -->|Yes| C[アクションを実行]
    B -->|No| D[何もしない]
    C --> E[command: シェルコマンド]
    C --> F[agent: エージェントへの指示]
```

Hookは、次の3つで決まります。

- **trigger**: いつ動くか
- **matcher**: どの対象で動くか（省略するとすべて）
- **action**: 何をするか

## Hookの作り方

### 方法1: Kiroに頼む

1. Kiroパネルの「Agent Hooks」セクションを開きます。
2. 「+」をクリックし、「Ask Kiro to create a hook」を選びます。
3. チャットで、やりたいことを書きます。

```
TypeScriptファイルを変更したら、npx tsc --noEmitを実行するHookを作ってください。
```

4. `.kiro/hooks/`に作られたJSONファイルを開き、`trigger`、`matcher`、`command`を確かめます。

### 方法2: JSONファイルを書く

`.kiro/hooks/type-check.json`を作ります。

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "TypeScript type check",
      "trigger": "PostFileSave",
      "matcher": "^src/.*\\.(ts|tsx)$",
      "action": {
        "type": "command",
        "command": "npx tsc --noEmit 1>&2"
      },
      "timeout": 120
    }
  ]
}
```

この例は、TypeScriptを導入済みのプロジェクトで使えます。

`1>&2`は、型エラーの内容をKiroに渡すための指定です。失敗したコマンドからKiroに渡るのは標準エラー出力だけですが、`tsc`はエラーを標準出力に書きます。

ファイル名は自由です。1つのファイルに複数のHookを書くこともできます。

### 動作を確かめる

1. 新しいチャットを開きます。
2. Kiroに`src/`配下のTypeScriptファイルを1つ変更させます。
3. Hookが動いたことをチャットで確かめます。
4. 動かない場合は、出力パネルのKiroのログを確認します。

## 設定項目

| 項目 | 必須 | 内容 |
|---|:---:|---|
| `version` | ✓ | 現在は`"v1"` |
| `hooks[].name` | ✓ | Hookの名前 |
| `hooks[].description` | | 説明 |
| `hooks[].trigger` | ✓ | 起動するイベント。大文字と小文字を区別して書く |
| `hooks[].matcher` | | 対象を絞る条件。ファイル系では**パスに対する正規表現** |
| `hooks[].action.type` | ✓ | `"command"`または`"agent"` |
| `hooks[].action.command` | commandのとき | プロジェクトのルートで実行するコマンド |
| `hooks[].action.prompt` | agentのとき | エージェントに渡す指示 |
| `hooks[].timeout` | | コマンドの制限時間（秒）。既定は60、`0`で無制限 |
| `hooks[].enabled` | | `false`で無効化。既定は`true` |

### トリガー

| trigger | 動くタイミング | matcherの対象 | 止められるか |
|---|---|---|:---:|
| `SessionStart` | セッションの開始 | なし | |
| `UserPromptSubmit` | メッセージの送信 | 送信した文章 | ✓ |
| `PreToolUse` | ツールの実行前 | ツール名 | ✓ |
| `PostToolUse` | ツールの実行後 | ツール名 | |
| `PostFileCreate` | エージェントによるファイルの作成 | ファイルパス | |
| `PostFileSave` | エージェントによるファイルの変更 | ファイルパス | |
| `PostFileDelete` | エージェントによるファイルの削除 | ファイルパス | |
| `PreTaskExec` | Specのタスクの開始前 | なし | ✓ |
| `PostTaskExec` | Specのタスクの完了後 | なし | |
| `Stop` | エージェントの応答の完了 | なし | |

すべての一覧は[公式のHook types](https://kiro.dev/docs/hooks/types/)で確認できます。

### matcherの書き方

ファイル系のトリガーでは、glob（`src/**/*.ts`）ではなく正規表現を書きます。JSONの中では`\`を`\\`と書きます。

| 対象 | matcher |
|---|---|
| すべての`.ts`と`.tsx` | `\\.(ts\|tsx)$` |
| `src/`配下の`.ts` | `^src/.*\\.ts$` |
| `package.json`だけ | `(^\|/)package\\.json$` |
| テスト以外の`.ts` | `^(?!.*\\.test\\.ts$).*\\.ts$` |

### 2種類のアクション

| 種類 | 向いている処理 | 注意 |
|---|---|---|
| `command` | テスト、リント、型チェックなど結果が決まる処理 | クレジットを消費せず、比較的速い |
| `agent` | レビューや文書の更新など判断が必要な処理 | 新しいエージェント処理が始まり、**クレジットを消費する** |

`command`には、イベントの情報がJSONで標準入力に渡されます。ファイル系のトリガーでは、コマンドの中で`{{filePath}}`も使えます。

コマンドが終了コード0で終わると標準出力が、それ以外で終わると標準エラー出力がエージェントに渡されます。失敗の内容を標準出力に書くツールでは、コマンドの最後に`1>&2`を付けます。表で「止められる」としたトリガーでは、終了コード2で元の操作を止められます。

## 実践例

どの例も`.kiro/hooks/`にJSONファイルとして保存します。

### 例1: 変更したファイルを整形する

Prettierを導入済みのプロジェクトで使います。

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Format changed file",
      "trigger": "PostFileSave",
      "matcher": "\\.(ts|tsx|css)$",
      "action": {
        "type": "command",
        "command": "npx prettier --write \"{{filePath}}\""
      }
    }
  ]
}
```

### 例2: タスクが終わるたびにテストを実行する

ファイルを変更するたびに全テストを走らせると時間がかかります。Specのタスクの完了時にまとめて実行します。

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Run tests after each task",
      "trigger": "PostTaskExec",
      "action": {
        "type": "command",
        "command": "npm test 1>&2"
      },
      "timeout": 300
    }
  ]
}
```

### 例3: 翻訳ファイルの不足を確認する

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Check translation keys",
      "trigger": "PostFileSave",
      "matcher": "^locales/en/.*\\.json$",
      "action": {
        "type": "agent",
        "prompt": "変更された英語の翻訳ファイルとlocales/jaの同名ファイルを比べ、不足しているキーを一覧にしてください。ファイルは変更しないでください。"
      }
    }
  ]
}
```

`agent`にファイルの変更を頼むと、その変更でまたHookが動くことがあります。この例のように、`matcher`に一致するファイルは変更させないでください。

## 必要なときだけ実行したい場合

IDE 1.0以降では、手動で起動するHookを新しく作れません。代わりに、手動で呼び出すSteeringファイルを使います。

`.kiro/steering/pre-commit-check.md`を作ります。

```markdown
---
inclusion: manual
---

# コミット前の確認

現在のGit差分について、次の項目を確認して結果を報告してください。ファイルは変更しないでください。

1. テストとリントが通るか
2. デバッグ用のログが残っていないか
3. 秘密情報が含まれていないか

問題がなければ、コミットメッセージの案を出してください。
```

チャットで`/pre-commit-check`と入力すると実行できます。詳しくは[Steering高度ガイド](steering-advanced.md)を参照してください。

## チームで共有する

`.kiro/hooks/`をGitで管理すると、チーム全員が同じHookを使えます。Hookは各自のPCでコマンドを実行するので、次の点を守ってください。

- Hookの追加と変更は、コードと同じようにレビューする
- 知らないリポジトリを開くときは、先に`.kiro/hooks/`の`command`を読む
- トークンやパスワードをHookのファイルに書かない
- コミットやマージの条件は、各自のHookではなくCIで強制する

## 0.xのHookを移行する

0.xの`.kiro.hook`ファイルは、「Agent Hooks」パネルに表示されるアップグレードのバッジをクリックすると新しい形式に変換できます。0.xで作った手動Hookには「legacy」と表示され、引き続きパネルから実行できます。

| 0.xでの名前 | 1.0以降のtrigger |
|---|---|
| `fileEdited` | `PostFileSave` |
| `fileCreated` | `PostFileCreate` |
| `fileDeleted` | `PostFileDelete` |
| `agentStop` | `Stop` |
| `promptSubmit` | `UserPromptSubmit` |
| `userTriggered` | なし（手動Steeringを使う） |

## トラブルシューティング

### 問題1: Hookが実行されない

次の順に確認します。

1. 自分の手で保存していないか（ファイル系はエージェントの変更だけが対象）
2. ファイルが`.kiro/hooks/`の直下にあり、拡張子が`.json`か
3. JSONの構文が正しいか

```bash
python3 -m json.tool .kiro/hooks/type-check.json
```

4. `trigger`の綴りが表と一致しているか（`onSave`や`fileEdited`は使えない）
5. `matcher`をglobで書いていないか
6. `enabled`が`false`になっていないか

原因を切り分けるときは、`matcher`を外して`"command": "echo hook-fired"`にすると、起動しているかどうかだけを確かめられます。

### 問題2: 実行が遅い

- `matcher`で対象を絞る
- ファイルの変更ごとではなく、`PostTaskExec`や`Stop`で実行する
- `agent`で頼んでいる処理のうち、コマンドで済むものを`command`に変える

### 問題3: コマンドが失敗する

- 同じコマンドをプロジェクトのルートで実行し、手動で成功するか確認する
- 必要なツールと環境変数があるか確認する
- 出力パネルでKiroのログを確認する

## まとめ

- ファイル系のHookは、エージェントがファイルを変更したときに動く
- 結果が決まる処理は`command`、判断が必要な処理は`agent`に分ける
- 必要なときだけ実行する処理は、手動のSteeringにする
- 最初は1つのHookから始め、動作を確かめてから増やす

> 📖 **公式ドキュメント**: [Hooks](https://kiro.dev/docs/hooks/)、[Hookの例](https://kiro.dev/docs/hooks/examples/)

---

### 🔗 関連リソース
- [📖 Kiro基礎解説](../chapter1/kiro-introduction.md)
- [💻 実装・テスト・自動化](../chapter2/implementation-testing.md)
- [🛠️ トラブルシューティング](../troubleshooting/common-issues.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **機能リファレンス** 5 / 6 ■■■■■□
- **読む時間の目安** 約9分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| [← Steering](steering-advanced.md) | [🏠 目次](../../README.md) | [MCP設定 →](mcp-configuration.md) |

[↑ このページの先頭へ戻る](#hooks完全ガイド)

<!-- footer:end -->
