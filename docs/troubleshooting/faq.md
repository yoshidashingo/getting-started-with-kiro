# よくある質問（FAQ）

Kiroに関する質問と回答をまとめました。料金や対応環境は変わることがあるため、最新の情報は[公式のFAQ](https://kiro.dev/faq/)で確認してください。

## 基本概念について

### Q1: Kiroとは何ですか？
**A:** AIエージェントと一緒に開発するためのツールです。IDE、CLI、Web版などがあります。この教材ではKiro IDEを使います。

### Q2: Kiroにはどのような特徴がありますか？
**A:** 主な特徴は以下の通りです：
- **Specs**: 要件、設計、タスクの順に文書を作ってから実装する
- **Steering**: プロジェクトのルールをファイルに書いてAIに伝える
- **MCP**: 外部のツールや情報源とつなぐ
- **Hooks**: 決まったタイミングで処理を自動実行する

### Q3: プログラミング初心者でも使えますか？
**A:** 使えます。ただし、AIが作ったコードには誤りが含まれることがあります。動作を自分で確かめ、分からない部分はKiroに説明を頼みながら進めてください。

## インストールと設定

### Q4: Kiroをインストールするにはどうすればよいですか？
**A:** [公式のダウンロードページ](https://kiro.dev/downloads/)からインストーラーを入手し、起動してサインインします。`npm install`では導入できません。詳細は[インストールと始め方](../chapter1/kiro-introduction.md#インストールと始め方)を参照してください。

### Q5: どのOSで動作しますか？
**A:** macOS、Windows、Linuxに対応しています。対応バージョンは[ダウンロードページ](https://kiro.dev/downloads/)で確認してください。

### Q6: 無料で使えますか？
**A:** 無料プランがあり、2027年1月時点では毎月50クレジットを使えます。クレジットは、依頼の内容と選んだモデルに応じて消費されます。複雑な依頼やSpecのタスク実行では、多く消費します。有料プランとの違いは[料金ページ](https://kiro.dev/pricing/)で確認してください。

## 基本的な使い方

### Q7: 最初に何をすればよいですか？
**A:** 以下の順序で進めることをお勧めします：
1. [Kiro紹介ドキュメント](../chapter1/kiro-introduction.md)を読む
2. [テトリスチュートリアル](../chapter1/tetris-tutorial.md)を実践する
3. [Playwright MCPテスト](../chapter1/playwright-mcp-testing.md)を試す

### Q8: プロジェクトを作成するにはどうすればよいですか？
**A:** 空のフォルダを作り、Kiroで開きます。初期化のコマンドは不要です。

```bash
mkdir my-project
```

Kiroの「File」→「Open Folder」で`my-project`を選びます。Specは、Kiroパネルから作るか、チャットで「ログイン機能のSpecを作成してください」のように頼みます。`.kiro`フォルダは、SpecやSteeringを作ったときに追加されます。

### Q9: AIとどのように対話すればよいですか？
**A:** 効果的な対話のコツ：
- **具体的に**: 「ログイン機能を作って」より「メールアドレスとパスワードでのログイン機能を作って」
- **段階的に**: 複雑な機能は小さな部分に分けて依頼
- **コンテキストを活用**: `#file`や`#folder`で対象を渡す

## スペック機能について

### Q10: スペックとは何ですか？
**A:** 機能開発のための3つの文書です。`.kiro/specs/`の下に作られます：
- **requirements.md**: 何を作るか
- **design.md**: どのように作るか
- **tasks.md**: どの順で実装するか

### Q11: スペックを作成するメリットは？
**A:** 実装の前に、作るものの認識のずれに気付けます。決めた内容がファイルに残るので、チームで確認したり、後から見直したりできます。

### Q12: スペックの作成にどのくらい時間がかかりますか？
**A:** 機能の大きさと、レビューにかける時間によって変わります。初めてのときは、1つの画面や1つの操作など、小さな機能で試してください。

## MCP（Model Context Protocol）について

### Q13: MCPとは何ですか？
**A:** AIと外部のツールをつなぐための共通の仕組みです。たとえば、ブラウザの操作、AWSのドキュメントの検索、GitHubの情報の取得に使います。

### Q14: MCPサーバーを追加するにはどうすればよいですか？
**A:** `.kiro/settings/mcp.json`に追加します。次はMicrosoft公式のPlaywright MCPの例です。Node.js 20以上が必要です。

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"],
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

MCPサーバーは自分のパソコンでプログラムを実行します。必ず公式の説明書でパッケージ名を確認してください。

### Q15: 自分でMCPサーバーを作成できますか？
**A:** はい、可能です。詳細は[MCP公式ドキュメント](https://modelcontextprotocol.io/)を参照してください。

## Steering機能について

### Q16: Steeringファイルとは何ですか？
**A:** プロジェクトのルールをAIに伝えるMarkdownファイルです。使用するライブラリ、命名規則、設計の方針、背景の情報などを書きます。

### Q17: Steeringファイルはどこに配置しますか？
**A:** プロジェクト用は`.kiro/steering/`、すべてのプロジェクトで使うものは`~/.kiro/steering/`に置きます。いつ適用されるかは、ファイル名ではなく、ファイルの先頭の`inclusion`で決まります。

### Q18: Steeringファイルが適用されているか確認する方法は？
**A:** ルールが必要になる小さな依頼を出し、結果が従っているか確認します。「参照したSteeringファイルの名前を教えてください」と聞く方法は手掛かりになりますが、AIの回答なので確実ではありません。

## 開発プロセスについて

### Q19: テスト駆動開発（TDD）はできますか？
**A:** できます。「先に失敗するテストを書き、失敗を確認してから実装してください」と頼みます。毎回そうしたい場合は、Steeringファイルに書きます。

### Q20: チーム開発での使い方は？
**A:** SteeringファイルとSpecをGitで共有すると、全員が同じルールと設計を使えます。詳細は[チーム開発ガイド](../chapter3/team-development-setup.md)を参照してください。

### Q21: CI/CDパイプラインとの連携は可能ですか？
**A:** KiroにGitHub Actionsなどの設定ファイルの作成を頼めます。作られた設定は、権限と秘密情報の扱いを確認してから使います。[CI/CDテンプレート](../../templates/cicd/README.md)も参考にしてください。

## トラブルシューティング

### Q22: Kiroが動作しない場合はどうすればよいですか？
**A:** [よくある問題](./common-issues.md)を確認してください。ログの場所と問い合わせ方法も載せています。

### Q23: 生成されるコードが期待と異なる場合は？
**A:** 期待する動作を具体的に書き、関連するファイルを`#file`で渡します。同じ指摘を繰り返す場合は、Steeringファイルに書きます。

### Q24: 動作が遅い場合は？
**A:** 新しいセッションを始め、渡すファイルを必要なものだけに絞ります。詳細は[動作が遅い](./common-issues.md#8-動作が遅い)を参照してください。

## 学習とスキルアップ

### Q25: Kiroを効果的に学習するには？
**A:** 以下の順序をお勧めします：

**はじめて使う方:**
1. [Kiro紹介](../chapter1/kiro-introduction.md)
2. [テトリスチュートリアル](../chapter1/tetris-tutorial.md)
3. [Playwright MCPテスト](../chapter1/playwright-mcp-testing.md)

**Webアプリを作りたい方:**
1. [Steeringと設計原則](../chapter2/steering-design-principles.md)
2. [設計から実装まで](../chapter2/design-review-implementation.md)
3. [実装とテスト](../chapter2/implementation-testing.md)

**チームで使いたい方:**
1. [チーム開発セットアップ](../chapter3/team-development-setup.md)
2. [Steeringの管理](../chapter3/steering-management.md)
3. [コンテキスト管理](../chapter3/context-memory-management.md)

### Q26: どのくらいの期間で習得できますか？
**A:** 経験によって変わります。まず第1章を最後まで進め、自分の小さなプロジェクトで試すと、次に学ぶことが分かります。

### Q27: 他の開発者と情報交換する場はありますか？
**A:** [公式のDiscord](https://kiro.dev/discord)と[公式のGitHub](https://github.com/kirodotdev/Kiro)があります。

## ライセンスとプライバシー

### Q28: 商用利用は可能ですか？
**A:** 利用条件は[Kiroのライセンス](https://kiro.dev/license/)で確認してください。業務で使う場合は、所属する組織のルールも確認が必要です。

### Q29: 生成されたコードの著作権は？
**A:** 国や使い方によって扱いが異なるため、この教材では判断できません。[Kiroのライセンス](https://kiro.dev/license/)を確認し、必要に応じて専門家に相談してください。

### Q30: 入力した内容はサービスの改善に使われますか？
**A:** 無料プランと個人の有料プランでは、入力した内容やコードがサービスの改善に使われることがあります。設定で停止できます。手順は[公式のデータ保護の説明](https://kiro.dev/docs/privacy-and-security/data-protection/)を参照してください。

### Q31: オフライン環境で使用できますか？
**A:** AIの機能にはインターネット接続が必要です。

## サポートとヘルプ

### Q32: 新機能の要望や不具合はどこに報告しますか？
**A:** [公式のGitHub Issues](https://github.com/kirodotdev/Kiro/issues)で同じ内容がないか探し、なければ投稿します。再現手順、エラーメッセージ、OSとKiroのバージョンを書きます。秘密情報は取り除いてください。

### Q33: この教材の誤りを見つけたらどうすればよいですか？
**A:** [この教材のGitHub Issues](https://github.com/yoshidashingo/getting-started-with-kiro/issues)で報告してください。

## 各機能の使い方について

### Q34: 権限モードの違いは何ですか？
**A:** エージェントの作業をどこで止めるかが異なります。Supervisedでは、編集を含む作業の区切りごとに止まり、変更を確認できます。変更はその時点でファイルに書き込まれていて、取り消すこともできます。

> 📖 **詳細**: [権限モードのガイド](../features/autonomy-modes.md)

### Q35: チャットにファイルやエラーを渡すには？
**A:** `#`を入力して候補から選びます。よく使うのは`#file`、`#folder`、`#problems`、`#terminal`、`#git diff`、`#codebase`です。

> 📖 **詳細**: [Chat Context完全ガイド](../features/chat-context.md)

### Q36: Specsで次の段階に進めるには？
**A:** 内容を確認し、「要件を承認します。設計に進んでください」のように、次にしてほしいことを伝えます。

> 📖 **詳細**: [Specsワークフロー完全ガイド](../features/specs-workflow.md)

### Q37: Steeringの4つのinclusionモードとは？
**A:** `always`（常に適用）、`fileMatch`（パターンに合うファイルを扱うとき）、`manual`（`#ファイル名`や`/ファイル名`で呼び出したとき）、`auto`（説明文に合う依頼だとKiroが判断したとき）の4つです。

> 📖 **詳細**: [Steering高度な使用方法ガイド](../features/steering-advanced.md)

### Q38: Steeringファイルで外部ファイルを参照するには？
**A:** ワークスペースのルートからのパスを書きます。

```markdown
## OpenAPI仕様
#[[file:docs/openapi.yaml]]
```

> 📖 **詳細**: [Steering高度な使用方法ガイド](../features/steering-advanced.md)

### Q39: Hooksとは何ですか？
**A:** エージェントがファイルを変更した後など、決まったタイミングでコマンドや依頼を自動実行する機能です。たとえば、ファイルの変更後にリントを実行できます。自分でエディタから保存しただけでは動きません。

> 📖 **詳細**: [Hooks完全ガイド](../features/hooks-guide.md)

### Q40: MCPの設定ファイルは2つありますが、どう使い分けますか？
**A:** チームで共有する設定は`.kiro/settings/mcp.json`、自分だけが使う設定は`~/.kiro/settings/mcp.json`に書きます。両方に同じ名前がある場合は、プロジェクトの設定が優先されます。トークンは、どちらにも直接書かないでください。

> 📖 **詳細**: [MCP設定完全ガイド](../features/mcp-configuration.md)

### Q41: uvxとは何ですか？
**A:** Pythonで作られたツールを、自動でダウンロードして実行するコマンドです。`uv`をインストールすると使えます。`uvx install`というコマンドは不要です。導入方法は[uvの公式手順](https://docs.astral.sh/uv/getting-started/installation/)を参照してください。

### Q42: MCPサーバーが使われているか確認するには？
**A:** ツール名を挙げて頼み、チャットにそのツールの実行が表示されるか確認します。「Amazon S3について教えて」だけでは、MCPを使わずに答えることがあるため、確認になりません。

> 📖 **詳細**: [MCPサーバーのテスト](../features/mcp-configuration.md#mcpサーバーのテスト)

## 関連リンク

- [Kiro公式ドキュメント](https://kiro.dev/docs/)
- [Kiro公式のFAQ](https://kiro.dev/faq/)

---

### 🔗 関連リソース
- [🛠️ よくある問題](common-issues.md)
- [📁 サンプルプロジェクト](../../examples/)
- [📖 目次](../../README.md)

<!-- footer:start 自動生成。変更は scripts/update-footers.js -->

---

- **困ったとき** 2 / 2 ■■
- **読む時間の目安** 約11分（演習を除く）

| 前のページ | 目次 | 次のページ |
|:---|:---:|---:|
| [← よくある問題](common-issues.md) | [🏠 目次](../../README.md) | なし |

[↑ このページの先頭へ戻る](#よくある質問faq)

<!-- footer:end -->
