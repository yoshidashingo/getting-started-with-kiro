# よくある問題と解決方法

Kiro IDEでよくある問題と、その解決方法をまとめました。

## インストールとサインインの問題

### 1. Kiroがインストールできない・起動しない

Kiro IDEは、[公式のダウンロードページ](https://kiro.dev/downloads/)のインストーラーで導入します。`npm install`では導入できません。Node.jsもKiro本体の動作には不要です。

- **対応OSを確認する**: ダウンロードページに書かれたOSとCPUの種類（Apple silicon、Intelなど）に合うものを選びます。
- **macOSで「Kiroは壊れているため開けません」と表示される**: 公式サイトから入手したものであることを確かめてから、「システム設定」→「プライバシーとセキュリティ」で「このまま開く」を選びます。それでも開けない場合は、[公式の対処手順](https://kiro.dev/docs/ide/troubleshooting/)に進みます。

### 2. サインインできない

1. ブラウザが開いたか、サインインの完了後にKiroへ戻ったかを確認します。
2. Kiroを再起動して、もう一度試します。
3. 会社のネットワークでは、プロキシやファイアウォールが通信を止めていることがあります。Kiroの「Settings」→「Proxy」を確認し、ネットワーク管理者に[許可が必要な接続先](https://kiro.dev/docs/privacy-and-security/firewalls/)を伝えます。

### 3. `kiro`コマンドが見つからない

`kiro`は、ターミナルからKiro IDEを開くためのコマンドです。使えなくても、Kiroのメニューからフォルダを開けば学習を進められます。

1. ターミナルを開き直します。
2. Kiroでコマンドパレット（`Cmd/Ctrl + Shift + P`）を開き、`shell command`で検索します。`kiro`をPATHに追加する項目があれば実行します。

## 設定関連の問題

### 4. MCP設定が反映されない

#### 設定ファイルの場所を確認

| 範囲 | 場所 |
|---|---|
| このプロジェクトだけ | `.kiro/settings/mcp.json` |
| すべてのプロジェクト | `~/.kiro/settings/mcp.json` |

両方に同じ名前のサーバーがある場合は、プロジェクトの設定が優先されます。

#### 実行に必要なコマンドを確認

`command`が`uvx`のサーバーには`uv`が、`npx`のサーバーにはNode.jsが必要です。

```bash
uvx --version
npx --version
```

`uvx`がない場合は、[uvの公式手順](https://docs.astral.sh/uv/getting-started/installation/)でインストールし、Kiroを再起動します。

#### JSONの形式を確認

```bash
python3 -m json.tool .kiro/settings/mcp.json
```

エラーが出たら、表示された行の前後で、カンマの過不足や引用符の閉じ忘れを探します。

正しい設定の例です。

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

#### 接続を確認

1. 設定ファイルを保存します。自動で再接続されます。
2. KiroパネルのMCPサーバー一覧で状態を確認します。
3. 接続できない場合は、出力パネルで「Kiro - MCP Logs」を選び、エラーを読みます。
4. 接続できたら、ツール名を挙げて頼みます。

```
aws-docsのsearch_documentationを使って、S3のバージョニングを調べてください。
参照したページのURLも教えてください。
```

チャットにツールの実行が表示されれば成功です。「S3について教えて」だけでは、MCPを使わずに答えることがあります。

> 📖 **詳細**: [MCP設定完全ガイド](../features/mcp-configuration.md)

### 5. Steeringファイルが適用されない

- **場所**: `.kiro/steering/`の直下に、拡張子`.md`で置いているか確認します。
- **front matter**: ファイルの1行目が`---`か確認します。前に空行、見出し、コメントがあると認識されません。
- **`inclusion`の値**: 次の4つのどれかです。

| 値 | 適用される場面 |
|---|---|
| `always` | 常に |
| `fileMatch` | `fileMatchPattern`に合うファイルを扱うとき |
| `manual` | `#ファイル名`または`/ファイル名`で呼び出したとき（`.md`は付けない） |
| `auto` | `description`に合う依頼だとKiroが判断したとき |

```markdown
---
inclusion: fileMatch
fileMatchPattern: 'src/**/*.tsx'
---

# React コンポーネント規約
```

- **ファイル参照**: `#[[file:docs/openapi.yaml]]`のように、ワークスペースのルートからのパスを書きます。
- **カスタムエージェント**: Steeringは自動では読み込まれません。`resources`に`file://.kiro/steering/**/*.md`を追加します。
- **CLIの版**: V1とV2では、`fileMatch`と`manual`のファイルは読み込まれません。

> 📖 **詳細**: [Steering高度な使用方法ガイド](../features/steering-advanced.md)

## 使用時の問題

### 6. AIの応答が期待と異なる

- 対象のファイルを`#file`で渡す
- 期待する結果の例と、変えてほしくない範囲を書く
- 大きな依頼は小さく分ける
- 毎回伝えるルールはSteeringファイルに書く
- 話題が変わったら新しいセッションを始める

### 7. ファイル操作でエラーが発生する

「Permission denied」と表示される場合は、ファイルの所有者と権限を確認します。

```bash
ls -la filename
```

自分のファイルで書き込み権限だけがない場合は、`chmod u+w filename`で追加できます。所有者が自分でない場合や、システムのファイルの場合は、`sudo`で強制せずに、作業する場所が正しいか確認してください。

「File not found」と表示される場合は、Kiroで開いているフォルダがプロジェクトのルートか確認します。

### 8. 動作が遅い

- **応答が遅い**: 新しいセッションを始め、`#codebase`や`#folder`の代わりに`#file`で必要なファイルだけを渡します。
- **Kiro全体が遅い**: OSのタスクマネージャーやアクティビティモニタで、メモリとCPUの使用量を確認します。使っていない拡張機能とMCPサーバーを無効にします。

### 9. ターミナルの結果が読み取られない

1. コマンドパレットで`Kiro: Check for Updates`を実行します。
2. `Kiro: Enable Shell Integration`を実行します。
3. Kiroを再起動します。

### 10. Kiroが勝手に変更する・毎回確認される

権限モードを確認します。編集後に止まって確認したい場合はSupervisedを選びます。

> 📖 **詳細**: [権限モードのガイド](../features/autonomy-modes.md)

### 11. チャットで`#`の参照が使えない

`#`を入力して、表示される候補から選びます。文字を貼り付けただけでは参照にならないことがあります。`#problems`が空の場合は、対象のファイルを開いて選択した状態にします。

> 📖 **詳細**: [Chat Context完全ガイド](../features/chat-context.md)

### 12. Specsで次の段階に進まない

画面に次へ進むボタンがあれば押します。ボタンがなければ、進みたい段階を具体的に伝えます。

```
要件を承認します。design.mdの作成に進んでください。
```

> 📖 **詳細**: [Specsワークフロー完全ガイド](../features/specs-workflow.md)

### 13. Hooksが実行されない

- Hookが有効になっているか確認します。
- ファイルの変更で動くHookは、**エージェントがファイルを変更したとき**に動きます。自分でエディタから保存しても動きません。
- `matcher`は正規表現です。`src/**/*.ts`のような書き方では一致しません。

> 📖 **詳細**: [Hooks完全ガイド](../features/hooks-guide.md)

## エラーメッセージ別対処法

| メッセージ | 確認すること |
|---|---|
| Connection refused | 接続先が起動しているか。ローカルの開発サーバーなら、URLとポート番号が合っているか |
| Authentication failed | どのサービスのエラーか。Kiroならサインインし直す。MCPサーバーならトークンの期限と権限 |
| Rate limit exceeded | 少し待ってから再試行する。続く場合は残りのクレジットを確認する |
| Invalid JSON | `python3 -m json.tool ファイル名`で誤りの行を探す |

秘密情報を含む設定ファイルを、オンラインのJSON検証サイトに貼り付けないでください。

## それでも解決しないとき

### 1. ログを確認する

コマンドパレットで`Developer: Export Logs...`を実行するか、次の場所を開きます。

| OS | 場所 |
|---|---|
| macOS | `~/Library/Application Support/Kiro/logs/` |
| Windows | `%APPDATA%\Kiro\logs\` |
| Linux | `~/.config/Kiro/logs/` |

### 2. 設定が原因か切り分ける

`.kiro`には、SpecやSteeringなどの成果物も入っています。**フォルダごと削除しないでください**。空の別フォルダをKiroで開き、そこでは問題が起きないことを確かめます。起きない場合は、MCPやHooksを1つずつ無効にして原因を探します。

### 3. 更新または再インストールする

`Kiro: Check for Updates`で更新します。直らない場合は、OSの通常の方法でKiroを削除し、公式のインストーラーで入れ直します。

### 4. 問い合わせる

次の情報を用意して、[公式のGitHub Issues](https://github.com/kirodotdev/Kiro/issues)で同じ報告がないか探します。

- OSとKiroのバージョン
- エラーメッセージと、再現する手順
- 期待していた動作

> ⚠️ ログと設定ファイルには、コード、ファイルのパス、トークンなどが含まれることがあります。公開の場所に貼る前に、必ず取り除いてください。

## 関連リンク

- [Kiro公式のトラブルシューティング](https://kiro.dev/docs/ide/troubleshooting/)
- [Kiro公式のDiscord](https://kiro.dev/discord)
- [FAQ](./faq.md)

---

### 🔗 関連リソース
- [❓ FAQ](faq.md)
- [📁 サンプルプロジェクト](../../examples/)
- [📖 目次](../../README.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **困ったとき** 1 / 2 ■□
- **読む時間の目安** 約9分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| なし | [🏠 目次](../../README.md) | [FAQ →](faq.md) |

[↑ このページの先頭へ戻る](#よくある問題と解決方法)

<!-- footer:end -->
