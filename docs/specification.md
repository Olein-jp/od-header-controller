# OD Header Controller 開発仕様書

## 1. プロジェクト概要

### 1.1 基本情報

| 項目 | 内容 |
|---|---|
| プラグイン名 | OD Header Controller |
| プラグインスラッグ | `od-header-controller` |
| GitHub リポジトリ名 | `od-header-controller` |
| ブロック名 | `od-header-controller/header-controller` |
| ブロック表示名 | Header Controller |
| Text Domain | `od-header-controller` |
| 開発元 | Olein Design |
| ライセンス | GPL-2.0-or-later |
| 初期バージョン | 0.1.0 |
| 対象 WordPress | 7.1 以降 |
| 互換性検証対象 | WordPress 7.2 |
| 対象テーマ | ブロックテーマ |
| Block API Version | 3 |
| 対応言語 | 英語・日本語 |
| 開発環境 | wp-env |
| 配布方法 | GitHub Releases |

### 1.2 開発目的

WordPress のブロックテーマにおいて、サイトヘッダーのデザインや構造は既存のコアブロックおよびテンプレートパーツに任せながら、その配置、スクロール追従、スクロールに伴う状態変化などを制御できる独自のラッパーブロックを開発する。

WordPress 標準機能だけでは実現が難しい、以下のようなサイトヘッダーを、サイトエディターの操作によって実装可能にする。

- 常時固定されるヘッダー
- ファーストビューに重なる透明ヘッダー
- スクロールすると背景色が変化するヘッダー
- スクロールすると文字色が変化するヘッダー
- 背景にぼかし効果を持つヘッダー
- 任意の位置や重なり順を持つヘッダー

### 1.3 開発思想

本プラグインは、サイトヘッダーそのものを作成するためのプラグインではない。

既存のサイトヘッダーに対して、配置と振る舞いを追加するためのプラグインとする。

以下の原則を遵守すること。

- コアブロックを最大限活用する。
- 独自のナビゲーションやロゴブロックを開発しない。
- 内包するブロックのデザインに不用意に干渉しない。
- 初期状態では装飾や配置を強制しない。
- 特定のテーマへの依存を作らない。
- フロントエンドの処理を可能な限り軽量にする。
- WordPress 標準の UI と操作性を尊重する。
- プラグイン無効化時にもヘッダーのコンテンツを維持する。
- 将来的な機能追加を考慮するが、過剰な抽象化は行わない。

---

## 2. ブロックの基本仕様

### 2.1 ブロック構造

InnerBlocks を利用したコンテナーブロックとして実装する。

想定するブロック構造は以下のとおり。

```text
Template
├── Header Controller
│   └── Header Template Part
│       └── Group
│           ├── Site Logo
│           ├── Navigation
│           └── Buttons
├── Main Content
└── Footer Template Part
```

テンプレートパーツを内包する構造に加えて、任意のブロックを直接内包できるようにする。

```text
Header Controller
└── Group
    ├── Site Logo
    ├── Navigation
    └── Buttons
```

### 2.2 InnerBlocks

- 任意のブロックを内包可能とする。
- コアブロックとサードパーティーブロックの両方に対応する。
- `allowedBlocks` による制限は原則設けない。
- テンプレートロックは強制しない。
- 初期状態で特定のテンプレートパーツを自動生成しない。
- 独自ブロックの自己ネストはサポート対象外とし、可能な範囲で防止する。

### 2.3 HTML のセマンティクス

ラッパー要素は `div` とする。

内包するテンプレートパーツなどが `header` 要素を持つ可能性があるため、独自ブロック自体は `header` 要素を使用しない。

```html
<div class="wp-block-od-header-controller-header-controller">
    <header class="wp-block-template-part">
        <!-- Header content -->
    </header>
</div>
```

ヘッダーのランドマークは内包するブロック側で適切に設定されることを前提とする。

### 2.4 初期状態

ブロックを挿入した直後は、通常のコンテンツフローに配置する。

以下のスタイルは強制しない。

- 背景色
- 文字色
- パディング
- マージン
- ボーダー
- ボーダー半径
- シャドウ
- 最大幅
- flex レイアウト
- grid レイアウト
- overflow
- z-index
- 固定配置

初期状態では可能な限り透明な、振る舞いを持たないラッパーとして機能すること。

ただし、ブロックのラップによって WordPress のレイアウトや blockGap の適用対象が変わる可能性があるため、実際のブロックテーマで検証すること。

---

## 3. 配置制御機能

### 3.1 Position

インスペクターから以下の配置方式を選択できるようにする。

| 設定値 | 表示名 | CSS |
|---|---|---|
| `default` | Default | 通常配置 |
| `sticky` | Sticky | `position: sticky` |
| `fixed` | Fixed | `position: fixed` |
| `absolute` | Absolute | `position: absolute` |

初期値は `default` とする。

### 3.2 配置位置

Sticky、Fixed、Absolute の場合に以下を選択できるようにする。

- Top
- Bottom

初期値は Top とする。

Default の場合は設定を表示しない。

### 3.3 オフセット

固定位置と画面端、または包含ブロックの端との距離を設定可能にする。

対応単位は以下とする。

- px
- rem
- em

初期値は `0px` とする。

WordPress 標準の単位付き入力コンポーネントを優先的に利用する。

任意の CSS 文字列の入力は許可せず、数値と許可された単位を検証すること。

### 3.4 z-index

重なり順を設定可能にする。

- 初期設定：未指定
- Fixed、Sticky、Absolute の有効化時の推奨値：100
- 入力形式：整数
- リセット機能を提供する。

テーマや他のプラグインに対するグローバルな z-index の上書きは行わない。

### 3.5 横幅

Fixed または Absolute を利用する場合は、左右の位置を指定し、基本的に利用可能な横幅いっぱいに表示する。

ただし、Absolute は包含ブロックを基準とするため、常にビューポート幅になるとは限らない。

内包するブロックのコンテンツ幅、wideSize、左右パディングなどは可能な限り尊重すること。

### 3.6 Sticky の制約

Sticky は祖先要素の CSS によって正常に機能しない場合がある。

特に以下を考慮すること。

- overflow
- 祖先要素の高さ
- スクロールコンテナー
- flex および grid レイアウト
- 包含ブロックの範囲

Sticky を実装するために、テーマ全体の overflow などを強制的に変更してはならない。

### 3.7 Fixed および Absolute の制約

祖先要素の transform、filter、contain などによって包含ブロックが変化する可能性がある。

テーマ側の既存スタイルを破壊するような回避処理は行わない。

制約について README および必要に応じてインスペクターのヘルプテキストに記載する。

---

## 4. コンテンツへの重ね合わせ

### 4.1 機能概要

Fixed または Absolute を選択した場合に、ヘッダーの高さに相当する領域を通常のコンテンツフロー内に確保するかどうかを選択できるようにする。

設定名：

Overlay Content

日本語表示名：

コンテンツに重ねる

### 4.2 有効時

ヘッダーの高さに相当する領域を確保しない。

ファーストビューのカバーブロックや画像などにヘッダーを重ねることができる。

```text
┌───────────────────────┐
│ Header                │
│                       │
│ Hero Image            │
│                       │
├───────────────────────┤
│ Main Content          │
└───────────────────────┘
```

### 4.3 無効時

ヘッダーの高さに相当する領域を確保する。

```text
┌───────────────────────┐
│ Header                │
├───────────────────────┤
│ Hero Image            │
│                       │
├───────────────────────┤
│ Main Content          │
└───────────────────────┘
```

### 4.4 高さの計測

ヘッダーの高さを固定値で管理しない。

`ResizeObserver` を利用してヘッダーの実際の高さを計測し、必要に応じて CSS Custom Property に反映する。

```css
--od-hc-header-height: 80px;
```

高さの変化が発生する以下の状況にも対応する。

- ウィンドウのリサイズ
- Web フォントの読み込み
- ロゴ画像の読み込み
- ナビゲーションの折り返し
- レスポンシブレイアウトの切り替え

プレースホルダーのための領域と実際に固定する要素を分離すること。

計測対象の変更によって ResizeObserver の無限ループが発生しないようにする。

初回描画時のレイアウトシフトも可能な限り抑制する。

### 4.5 初期値

Overlay Content の初期値は `false` とする。

Sticky および Default の場合は通常のコンテンツフローを維持し、この設定は表示しない。

---

## 5. スクロール状態管理

### 5.1 スクロール状態

以下の2種類の状態を管理する。

| 状態 | 属性値 |
|---|---|
| 初期状態 | `initial` |
| スクロール後 | `scrolled` |

フロントエンドでは対象要素に以下の属性を付与する。

```html
data-scroll-state="initial"
```

または、

```html
data-scroll-state="scrolled"
```

### 5.2 スクロール状態変更の有効化

インスペクターにトグルを設ける。

英語：

Enable Scroll State

日本語：

スクロール状態を有効にする

初期値は `false` とする。

### 5.3 スクロール閾値

スクロール後の状態へ切り替わる閾値を設定できるようにする。

- 単位：px
- 初期値：50
- 最小値：0
- 最大値：1000
- 数値による直接入力を可能にする。

判定条件は以下とする。

```js
const isScrolled = window.scrollY > threshold;
```

スクロール位置が閾値以下に戻った場合、初期状態に復帰する。

閾値はビューポートを基準としたドキュメントのスクロール量とする。

独自スクロールコンテナーへの対応は初期リリースの対象外とする。

### 5.4 初期化

ページ読み込み時点で現在のスクロール位置を取得する。

以下の場合に適切な状態になること。

- 通常のページ読み込み
- ページの再読み込み
- ブラウザーの戻る・進む
- スクロール位置の復元
- アンカーリンク付き URL へのアクセス

`pageshow` イベントなども必要に応じて利用する。

### 5.5 パフォーマンス

- スクロールイベントは passive listener とする。
- 必要に応じて requestAnimationFrame で処理を集約する。
- スクロールのたびに不要な DOM 更新を行わない。
- 状態が変化した場合にのみ属性やスタイルを更新する。
- 複数の Header Controller が存在する場合も独立して動作する。
- 可能な限り共通のスクロールイベント処理を利用する。

---

## 6. 状態別の外観設定

### 6.1 基本方針

独自ブロックは、ヘッダーの状態に応じた外観の変化を提供する。

通常のデザインに関する設定は内包するコアブロックに任せる。

### 6.2 設定対象

以下の設定を初期状態とスクロール後で個別に管理できるようにする。

| 設定項目 | 初期状態 | スクロール後 |
|---|---|---|
| 背景色 | 対応 | 対応 |
| 背景の不透明度 | 対応 | 対応 |
| 文字色 | 対応 | 対応 |
| 背景のぼかし | 対応 | 対応 |

すべての設定は初期状態では未指定とする。

未指定の設定は CSS を強制的に上書きしない。

スクロール後の設定が未指定の場合は、その項目について初期状態の設定を維持する。

### 6.3 背景色

WordPress のカラーパレットと連携する。

以下に対応する。

- テーマのカラーパレット
- ユーザーが追加したカラーパレット
- WordPress のデフォルトパレット
- カスタムカラー
- 明示的な透明背景
- 設定のリセット

テーマがカスタムカラーを無効化している場合は、その設定を尊重する。

プリセットカラーを選択した際は、可能な限り固定された HEX 値ではなくプリセットの参照情報を保存する。

```css
var(--wp--preset--color--base)
```

テーマのカラーパレットが変更された場合にも追従すること。

### 6.4 未指定と透明の区別

背景色の設定では以下の状態を明確に区別する。

| 状態 | 意味 |
|---|---|
| 未指定 | 背景色を上書きしない |
| 透明 | 明示的に透明背景を指定する |
| カラープリセット | テーマのカラーを参照する |
| カスタムカラー | 任意のカラーを指定する |

### 6.5 背景の不透明度

0〜100% の範囲で設定可能にする。

ヘッダー全体に `opacity` を適用してはならない。

背景色のみに透明度を適用することで、ロゴ、文字、ナビゲーションなどの不透明度を維持する。

実装方法は `color-mix()` などを候補とし、ブラウザー互換性を検証した上で決定する。

### 6.6 文字色

ラッパー要素に対する CSS の `color` を利用する。

ただし、内部のブロックに独自の文字色やリンク色が明示的に設定されている場合は、内部ブロック側の設定を優先する。

以下のような強制的な上書きは行わない。

```css
.header-controller * {
    color: white !important;
}
```

ナビゲーション、リンク、SVG アイコンなどについては、継承される場合と独自の色指定が優先される場合を検証し、制約をドキュメント化する。

### 6.7 背景のぼかし

`backdrop-filter: blur()` を利用する。

- 単位：px
- 最小値：0
- 最大値：40
- 初期値：未指定

背景が完全に不透明な場合には、ぼかし効果が視覚的に確認できないことをヘルプテキストで説明する。

backdrop-filter によってスタッキングコンテキストや包含ブロックが生成されることを考慮し、ナビゲーションのモーダル表示を妨げない構造を検討する。

必要に応じて背景描画専用の疑似要素を利用する。

### 6.8 内包するブロックとの関係

内部のグループブロックなどに不透明な背景色が設定されている場合は、ラッパーの背景色が見えなくなる可能性がある。

この場合でも、内部ブロックの背景色をプラグインから強制的に変更しない。

インスペクターのヘルプテキストおよび README に記載する。

---

## 7. トランジション

### 7.1 対象プロパティ

以下のプロパティについて状態変更時のトランジションを提供する。

- background-color
- color
- backdrop-filter

`transition: all` は使用しない。

### 7.2 設定項目

- トランジションの有効・無効
- トランジション時間

トランジション時間の仕様：

- 単位：ms
- 初期値：300
- 最小値：0
- 最大値：2000

イージングは MVP では `ease` とする。

### 7.3 アクセシビリティ

`prefers-reduced-motion: reduce` が設定されている場合には、トランジションを無効化する。

---

## 8. CSS Custom Properties

設定値は可能な限り CSS Custom Properties として出力する。

独自の名前空間として `--od-hc-` を使用する。

```css
--od-hc-offset: 0px;
--od-hc-z-index: 100;
--od-hc-header-height: 80px;

--od-hc-initial-background-color: transparent;
--od-hc-scrolled-background-color: #ffffff;

--od-hc-initial-background-opacity: 1;
--od-hc-scrolled-background-opacity: 0.9;

--od-hc-initial-color: #ffffff;
--od-hc-scrolled-color: #222222;

--od-hc-initial-backdrop-blur: 0px;
--od-hc-scrolled-backdrop-blur: 12px;

--od-hc-transition-duration: 300ms;
```

上記の変数名および値は設計例とする。

未指定の設定について不要な CSS Custom Property を出力しない。

変数のスコープは各 Header Controller の内部に限定する。

---

## 9. 開発者向け拡張性

### 9.1 状態属性

フロントエンドで以下の状態情報を利用可能にする。

```html
data-position="fixed"
data-placement="top"
data-overlay="true"
data-scroll-state="scrolled"
```

属性は各ブロックインスタンスに対して管理する。

### 9.2 外部 CSS からの利用

テーマや他のプラグインから、状態属性を利用したスタイル設定が可能であること。

```css
.wp-block-od-header-controller-header-controller
[data-example] {
    /* Custom styling */
}
```

実際の状態属性を利用する場合は、例えば以下のように記述できる。

```css
.wp-block-od-header-controller-header-controller[data-scroll-state="scrolled"]
.wp-block-site-logo {
    /* Styling after scrolling */
}
```

### 9.3 公開インターフェース

以下を開発者向けの公開インターフェースとして README に記載する。

- ブロックの名前空間
- フロントエンドのルートクラス
- 状態を示す data 属性
- 公開対象となる CSS Custom Properties

将来のバージョンで不用意に変更しない。

JavaScript の独自イベントや公開 API については必要性を検討するが、MVP での実装は必須としない。

---

## 10. インスペクターの UI

### 10.1 基本方針

WordPress 標準のコンポーネントを使用し、コアブロックの操作感と統一する。

独自の UI フレームワークやコンポーネントライブラリは導入しない。

安定した公開 API を優先し、experimental または private API への依存は可能な限り避ける。

### 10.2 パネル構成

```text
Header Controller
│
├── Position
│   ├── Position Type
│   ├── Placement
│   ├── Offset
│   ├── Z-index
│   └── Overlay Content
│
├── Scroll State
│   ├── Enable Scroll State
│   └── Scroll Threshold
│
├── Initial Appearance
│   ├── Background Color
│   ├── Background Opacity
│   ├── Text Color
│   └── Backdrop Blur
│
├── Scrolled Appearance
│   ├── Background Color
│   ├── Background Opacity
│   ├── Text Color
│   └── Backdrop Blur
│
├── Transition
│   ├── Enable Transition
│   └── Duration
│
└── Advanced
    ├── HTML Anchor
    └── Additional CSS Class(es)
```

配置とスクロール関連の設定は設定タブに、外観に関する設定は可能な範囲でスタイルタブに配置する。

### 10.3 条件付き表示

設定内容に応じて不要なコントロールを表示しない。

| 条件 | 表示する設定 |
|---|---|
| Default | 配置方式 |
| Sticky | 配置位置・オフセット・z-index |
| Fixed / Absolute | 配置位置・オフセット・z-index・重ね合わせ |
| スクロール状態が有効 | 閾値・スクロール後の外観 |
| トランジションが有効 | トランジション時間 |

非表示になった設定値は原則維持する。

ただし、無効な機能に関する設定値はフロントエンドへ適用しない。

### 10.4 リセット

各外観設定を未指定の状態に戻せるようにする。

可能であれば WordPress 標準の ToolsPanel に準拠した操作方法を採用する。

---

## 11. エディター上の振る舞い

### 11.1 基本方針

サイトエディターおよびブロックエディターでは、実際の Sticky、Fixed、Absolute を適用しない。

エディターの操作性を優先する。

以下を妨げてはならない。

- ブロックの選択
- リストビューの操作
- ドラッグ＆ドロップ
- 内部ブロックの選択
- ブロックツールバーの操作
- テンプレートパーツの編集

### 11.2 外観プレビュー

エディター上で Initial と Scrolled の外観を切り替えて確認できるようにする。

ブロックツールバーに状態切り替え用のコントロールを設ける。

```text
Preview State
[ Initial ] [ Scrolled ]
```

この状態は編集用の一時的な UI 状態であり、ブロック属性として保存しない。

スクロール状態が無効な場合には Scrolled を選択できないようにする。

### 11.3 エディターとフロントエンドの差異

エディターでは配置方式を再現しないため、実際の重ね合わせやスクロール追従についてはフロントエンドで確認する必要があることを明示する。

iframe 化されたエディターにも対応する。

---

## 12. WordPress 管理バーへの対応

### 12.1 基本方針

ログインユーザーに対して管理バーが表示されている場合でも、ヘッダーが管理バーの背後に隠れないようにする。

### 12.2 対応内容

- デスクトップの管理バー
- モバイルの管理バー
- 管理バーの高さの変化
- 管理バーが画面外にスクロールする場合
- 管理バーを非表示にしているユーザー

WordPress が提供する CSS Custom Properties やコアの管理バー関連 CSS を調査する。

必要に応じて管理バーの実際の高さおよびビューポート内の表示位置を取得する。

固定された 32px または 46px のみを前提とする実装は避ける。

Bottom 配置の場合は不要な上部オフセットを適用しない。

---

## 13. Block Supports

### 13.1 有効化する機能

必要最小限の Block Supports を利用する。

候補：

```json
{
    "supports": {
        "html": false,
        "anchor": true,
        "customClassName": true
    }
}
```

### 13.2 原則有効化しない機能

以下は内包するブロック側で設定することを基本とする。

- Typography
- Spacing
- Border
- Shadow
- Dimensions
- Background Image
- Layout
- WordPress 標準の Position

独自の状態別外観設定と競合する標準の Color Support についても、初期段階では有効化しない。

ただし、テーマのルートパディングや alignfull との互換性確保に必要なサポートについては検証の上で採用する。

---

## 14. ブロック属性

以下の属性構造を初期設計案とする。

```json
{
    "positionType": {
        "type": "string",
        "default": "default"
    },
    "placement": {
        "type": "string",
        "default": "top"
    },
    "offset": {
        "type": "string",
        "default": "0px"
    },
    "zIndex": {
        "type": "number"
    },
    "overlayContent": {
        "type": "boolean",
        "default": false
    },
    "scrollStateEnabled": {
        "type": "boolean",
        "default": false
    },
    "scrollThreshold": {
        "type": "number",
        "default": 50
    },
    "initialAppearance": {
        "type": "object",
        "default": {}
    },
    "scrolledAppearance": {
        "type": "object",
        "default": {}
    },
    "transitionEnabled": {
        "type": "boolean",
        "default": false
    },
    "transitionDuration": {
        "type": "number",
        "default": 300
    }
}
```

Appearance オブジェクトの例：

```json
{
    "backgroundColor": {
        "type": "preset",
        "value": "base"
    },
    "backgroundOpacity": 90,
    "textColor": {
        "type": "custom",
        "value": "#222222"
    },
    "backdropBlur": 12
}
```

カラーの type は以下を候補とする。

- `preset`
- `custom`
- `transparent`

属性が存在しない場合は未指定とする。

既存の WordPress Color API との整合性や属性の移行性を調査した上で、最終的な構造を決定する。

属性構造の変更を行った場合には設計ドキュメントに記録する。

---

## 15. レンダリング設計

### 15.1 基本方針

プラグイン無効化時のコンテンツ維持を最優先とする。

InnerBlocks のコンテンツは必ず保存する。

`save()` が `null` を返す完全動的ブロックにはしない。

### 15.2 保存構造

初期設計として `useBlockProps.save()` および `useInnerBlocksProps.save()` を利用する。

```jsx
export default function save() {
    const blockProps = useBlockProps.save();
    const innerBlocksProps =
        useInnerBlocksProps.save(blockProps);

    return <div {...innerBlocksProps} />;
}
```

このコードは基本的な保存構造の例である。

実際の構造では、固定配置用の要素と高さを確保する要素の分離を考慮する。

### 15.3 動的レンダリング

PHP による動的レンダリングを採用する場合も、保存済みの InnerBlocks とフォールバック用 HTML を維持すること。

動的レンダリングでは以下を行うことを検討する。

- ブロック属性の検証
- CSS Custom Properties の生成
- data 属性の生成
- 必要なラッパー構造の生成
- WordPress のプリセットカラーとの連携

保存された内部コンテンツを二重に出力しないこと。

### 15.4 フロントエンド構造の例

```html
<div class="wp-block-od-header-controller-header-controller"
     data-position="fixed"
     data-placement="top"
     data-overlay="true"
     data-scroll-state="initial">

    <div class="od-hc-positioner">
        <header class="wp-block-template-part">
            <!-- Existing header content -->
        </header>
    </div>

</div>
```

外側のラッパーがレイアウト上の領域を管理し、内側の positioner が固定配置を担当する構成を候補とする。

ただし Sticky の場合、内側の要素だけを sticky にすると祖先要素の高さに制約されて追従できない可能性がある。

Sticky は外側のラッパー自体に適用するなど、配置方式ごとに適切な対象要素を決定する。

---

## 16. フロントエンド JavaScript

### 16.1 技術選定

MVP では Vanilla JavaScript を採用する。

以下への依存を作らない。

- jQuery
- React のフロントエンド実行環境
- 外部アニメーションライブラリ

Interactivity API の利用は将来的な選択肢とするが、MVP では必須としない。

### 16.2 主な責務

- 各 Header Controller の初期化
- スクロール状態の管理
- ResizeObserver による高さの取得
- 管理バーの位置調整
- 状態属性の更新
- CSS Custom Properties の更新
- ページ復元時の状態更新

### 16.3 アセットの読み込み

`block.json` の `viewScript` または適切なブロック関連 API を使用する。

ブロックを使用していないページで不要なフロントエンド JavaScript を読み込まないこと。

CSS についても WordPress のブロックアセット読み込みの仕組みを利用し、実際の読み込み状況を検証する。

### 16.4 JavaScript 無効時

JavaScript が利用できない場合も、ヘッダーのコンテンツおよびナビゲーションが失われないこと。

高さの計測が必要な Fixed 配置などでは、コンテンツの重なりによる操作不能を避けるため、必要に応じて通常配置にフォールバックする。

---

## 17. レスポンシブ対応

MVP ではデスクトップ、タブレット、スマートフォンで同一の設定値を使用する。

ただし、以下についてはレスポンシブに動作すること。

- ヘッダーの高さ
- 横幅
- ナビゲーションの折り返し
- モバイルメニュー
- 管理バー
- ビューポートのサイズ変更

デバイス別の配置方式やオフセットを設定する UI は Phase 2 で検討する。

---

## 18. アクセシビリティ

以下を遵守する。

- キーボードによるナビゲーション操作が可能であること。
- スクリーンリーダーの利用を妨げないこと。
- 不要なランドマークを追加しないこと。
- `aria-hidden` をヘッダー全体に不用意に設定しないこと。
- コアナビゲーションのフォーカストラップを妨げないこと。
- モバイルメニューの開閉を妨げないこと。
- フォーカスされた要素が固定ヘッダーによって隠れないよう考慮すること。
- スキップリンクの動作を妨げないこと。
- アンカーリンクの移動先が固定ヘッダーに隠れる問題を考慮すること。
- prefers-reduced-motion に対応すること。

アンカーリンクへの対応については、scroll-padding や scroll-margin を候補とする。

グローバルな CSS への副作用が生じる場合は、任意設定または開発者向け CSS Custom Property の提供を検討する。

背景色と文字色のコントラストについては、ファーストビューの画像などに依存するため完全な自動判定は行わない。

設定者に適切なコントラストの確保を促す。

目標とするアクセシビリティ水準は WCAG 2.2 AA とする。

---

## 19. セキュリティ

- ブロック属性を信頼済みの値として扱わない。
- 設定値の型、範囲、許可値を検証する。
- CSS に任意の文字列を直接挿入しない。
- HTML 属性を適切にエスケープする。
- プリセットのスラッグを適切に検証する。
- PHP の出力処理では WordPress Coding Standards に従う。
- 不要な REST API エンドポイントを追加しない。
- 不要な AJAX 処理を追加しない。
- 外部サービスへの通信を行わない。
- テレメトリーやアクセス情報の収集を行わない。
- CDN からの外部アセット読み込みを行わない。

MVP では独自の管理画面やデータベーステーブルを作成しない。

---

## 20. プラグイン無効化時の動作

本項目は必須要件とする。

プラグインを無効化した場合、以下の状態となること。

- 固定配置などの独自機能が解除される。
- 内包するヘッダーのコンテンツが表示される。
- サイトロゴが表示される。
- ナビゲーションが表示される。
- ヘッダーテンプレートパーツが維持される。
- PHP エラーおよび JavaScript エラーが発生しない。
- 通常のコンテンツフローで表示される。

プラグインを再度有効化した場合は、保存された設定を利用して機能が復元されること。

プラグイン無効化中にエディターで未登録ブロックとして扱われる可能性については、WordPress 標準の動作としてドキュメントに記載する。

プラグインの独自機能が消失することと、ヘッダーコンテンツが消失することを区別する。

---

## 21. 多言語対応

ソースコード内のデフォルトの文言は英語とする。

以下を利用する。

- `@wordpress/i18n`
- WordPress PHP 翻訳関数
- `wp_set_script_translations()`

英語および日本語に対応する。

翻訳対象：

- ブロック名
- ブロックの説明
- インスペクターのラベル
- ヘルプテキスト
- ツールバーのラベル
- エディター上の警告
- プラグインの説明

POT、PO、MO、JavaScript 翻訳 JSON の生成方法を用意する。

---

## 22. ディレクトリ構成

以下を初期構成案とする。

```text
od-header-controller/
├── od-header-controller.php
├── package.json
├── package-lock.json
├── composer.json
├── composer.lock
├── readme.txt
├── README.md
├── CHANGELOG.md
├── AGENTS.md
├── LICENSE
├── .gitignore
├── .wp-env.json
├── phpcs.xml.dist
│
├── src/
│   └── header-controller/
│       ├── block.json
│       ├── index.js
│       ├── edit.js
│       ├── save.js
│       ├── render.php
│       ├── view.js
│       ├── style.scss
│       ├── editor.scss
│       ├── components/
│       └── utils/
│
├── build/
│
├── languages/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── docs/
│   ├── specification.md
│   ├── architecture.md
│   ├── compatibility.md
│   ├── testing.md
│   └── roadmap.md
│
└── .github/
    └── workflows/
        ├── ci.yml
        └── release.yml
```

実際の構成は WordPress 公式の開発ツールおよび最新の推奨構成を調査して調整してよい。

過剰なファイル分割は行わない。

---

## 23. 開発環境

以下の利用を基本とする。

- Node.js
- npm
- @wordpress/scripts
- @wordpress/env
- Composer
- PHP_CodeSniffer
- WordPress Coding Standards
- Playwright
- GitHub Actions

依存パッケージは開発開始時点の安定版を調査して利用する。

WordPress 本体に含まれるパッケージとの互換性を考慮する。

ロックファイルをリポジトリで管理する。

PHP の最低対応バージョンは対象 WordPress の要件および実際に利用する機能を確認した上で決定し、README とプラグインヘッダーに明記する。

### 23.1 npm scripts

以下に相当するコマンドを用意する。

```text
npm run start
npm run build
npm run lint:js
npm run lint:css
npm run test:unit
npm run test:e2e
npm run env:start
npm run env:stop
npm run plugin:zip
```

PHP の静的検査についても Composer scripts などで実行可能にする。

---

## 24. テスト仕様

### 24.1 WordPress バージョン

- WordPress 7.1 系の最新安定版
- WordPress 7.2 の最新 RC
- WordPress 7.2 正式版の公開後に再検証

Gutenberg プラグインを導入しなくても動作することを必須とする。

### 24.2 テーマ

最低限、以下のテーマで検証する。

- Twenty Twenty-Five
- Twenty Twenty-Six（Ipsum）
- 独自の最小構成ブロックテーマ

可能であれば OD BT Seed でも検証する。

OD BT Seed は必須依存関係としない。

### 24.3 ブラウザー

開発時点の最新安定版を対象とする。

- Google Chrome
- Safari
- Firefox
- Microsoft Edge
- iOS Safari
- Android Chrome

Playwright の Chromium、Firefox、WebKit による自動テストを基本とし、実機での確認が必要な項目を分けて管理する。

Playwright の WebKit によるテストを実際の Safari や iOS Safari の動作保証と同一視しない。

### 24.4 ビューポート

最低限、以下の幅で検証する。

- 1440px
- 1024px
- 768px
- 390px
- 320px

管理バーのブレークポイント付近についても個別に検証する。

### 24.5 機能テスト

- [ ] ブロックをサイトエディターに挿入できる。
- [ ] テンプレートパーツを内包できる。
- [ ] 任意のコアブロックを内包できる。
- [ ] 保存後にブロック検証エラーが発生しない。
- [ ] Default が通常配置になる。
- [ ] Sticky が正常に追従する。
- [ ] Fixed が正常に固定される。
- [ ] Absolute が正しく配置される。
- [ ] Top / Bottom の切り替えができる。
- [ ] オフセットが正しく適用される。
- [ ] z-index が正しく適用される。
- [ ] コンテンツに重ねる設定が機能する。
- [ ] コンテンツに重ねない設定が機能する。
- [ ] ヘッダーの高さが変化しても領域が調整される。
- [ ] 指定したスクロール閾値で状態が変化する。
- [ ] ページ上部へ戻ると初期状態に復帰する。
- [ ] 初期状態とスクロール後の背景色が適用される。
- [ ] 文字色が適切に継承される。
- [ ] 背景の不透明度が正しく適用される。
- [ ] 背景のぼかしが正しく適用される。
- [ ] テーマのプリセットカラーの変更に追従する。
- [ ] 未指定と透明背景を区別できる。
- [ ] トランジションが正しく動作する。
- [ ] prefers-reduced-motion に対応する。
- [ ] 管理バーと重ならない。
- [ ] モバイルナビゲーションを操作できる。
- [ ] キーボード操作を妨げない。
- [ ] エディターのプレビュー状態を切り替えられる。
- [ ] 複数のブロックが独立して動作する。
- [ ] ブラウザーの戻る・進むで状態が復元される。
- [ ] JavaScript 無効時にもヘッダーを利用できる。
- [ ] プラグイン無効化時にヘッダーが維持される。
- [ ] 再有効化時に設定が復元される。
- [ ] 未使用ページに不要な JavaScript が読み込まれない。
- [ ] PHP エラーが発生しない。
- [ ] JavaScript エラーが発生しない。

### 24.6 ビジュアルリグレッションテスト

Playwright を利用して主要な表示パターンのスクリーンショットを取得し、表示崩れを検出できるようにする。

最低限の対象：

- 通常配置
- Sticky
- Fixed
- Fixed + Overlay
- 透明ヘッダー
- スクロール後の背景変化
- 背景ぼかし
- 管理バー表示時
- モバイルメニュー展開時
- プラグイン無効化時

スクリーンショット比較だけでなく、DOM、computed style、要素の位置などを利用した機能テストも行う。

---

## 25. GitHub Actions

### 25.1 CI

Pull Request および main ブランチへの変更時に以下を実行する。

- JavaScript lint
- CSS lint
- PHP Coding Standards
- PHP syntax check
- JavaScript unit test
- ビルド
- E2E テスト

可能な範囲で WordPress バージョン別のマトリクステストを行う。

### 25.2 Release

バージョンタグの作成を契機として、インストール可能なプラグイン ZIP を生成できるようにする。

ZIP には実行に必要なファイルのみを含める。

以下は原則として含めない。

- node_modules
- テストコード
- 開発用設定ファイル
- Git 関連ファイル
- GitHub Actions の定義
- 開発専用の依存パッケージ
- ローカル環境の設定

GitHub Releases への公開処理を用意する。

ただし、明示的な指示がない限り、リリースタグの作成や外部への公開は実行しない。

---

## 26. MVP の完成イメージ

以下のサイトヘッダーを、利用者が追加 CSS や JavaScript を記述せずに実装できることを主要な受け入れ条件とする。

### パターン A：通常の追従ヘッダー

- Position：Sticky
- Placement：Top
- Offset：0px
- Overlay：無効
- Scroll State：無効

### パターン B：透明固定ヘッダー

- Position：Fixed
- Placement：Top
- Offset：0px
- Overlay：有効
- Initial Background：Transparent
- Scroll State：無効

### パターン C：スクロール後に背景が変化するヘッダー

- Position：Fixed
- Placement：Top
- Offset：0px
- Overlay：有効
- Scroll State：有効
- Scroll Threshold：70px
- Initial Background：Transparent
- Initial Text Color：White
- Scrolled Background：White
- Scrolled Text Color：Dark
- Scrolled Background Opacity：90%
- Scrolled Backdrop Blur：12px
- Transition Duration：300ms

### パターン D：コンテンツ領域を確保する固定ヘッダー

- Position：Fixed
- Placement：Top
- Offset：0px
- Overlay：無効
- Scroll State：任意

### パターン E：追従しない重ね合わせヘッダー

- Position：Absolute
- Placement：Top
- Overlay：有効
- Initial Background：Transparent
- Scroll State：無効

これらを実際のブロックテーマで再現できること。

---

## 27. 将来的な拡張機能

以下は MVP の開発対象に含めない。

### Phase 2

- スクロール方向による表示・非表示
- 下方向にスクロールした際にヘッダーを隠す機能
- 上方向にスクロールした際にヘッダーを表示する機能
- デバイス別の Position 設定
- デバイス別のオフセット設定
- スクロール後のヘッダーの縮小
- 状態別のパディング
- 状態別のシャドウ
- アニメーションのイージング選択
- アンカーリンクの位置調整オプション

### Phase 3

- 状態別のサイトロゴ切り替え
- 複数ヘッダーの切り替え
- IntersectionObserver による特定要素を基準とした状態変更
- セクションごとのヘッダー状態変更
- 他のブロックに対する状態情報の提供
- JavaScript の公開イベント API
- ヘッダープリセットの提供
- GitHub 経由の自動アップデート機能

### 開発対象外

本プラグインの責務に含めないもの：

- 独自ナビゲーションブロック
- 独自サイトロゴブロック
- メガメニュー
- ヘッダービルダー
- フルサイトビルダー
- テーマ独自のデザインシステム
- 汎用アニメーション機能
- 汎用条件分岐機能

これらの機能を追加することで、サイトヘッダーの振る舞いを制御するという本来の目的が失われないようにする。

---

## 28. 開発フェーズと GitHub Issues

開発開始時に、以下に相当する GitHub Issues またはローカルの開発タスクを作成する。

| Issue | 内容 |
|---|---|
| 01 | 技術調査・現行 WordPress API の確認 |
| 02 | リポジトリと開発環境の構築 |
| 03 | ラッパーブロックの基本実装 |
| 04 | 保存構造と無効化時の動作検証 |
| 05 | Position 制御の実装 |
| 06 | Overlay と高さ計測の実装 |
| 07 | スクロール状態管理の実装 |
| 08 | 状態別カラー設定の実装 |
| 09 | 背景の不透明度とぼかしの実装 |
| 10 | トランジションの実装 |
| 11 | エディターの状態プレビュー実装 |
| 12 | 管理バーへの対応 |
| 13 | モバイルナビゲーションとの互換性検証 |
| 14 | テーマのレイアウトとの互換性検証 |
| 15 | アクセシビリティ検証 |
| 16 | セキュリティとパフォーマンス検証 |
| 17 | 多言語対応 |
| 18 | 自動テストと CI の整備 |
| 19 | ドキュメントの整備 |
| 20 | リリース用 ZIP の生成と最終検証 |

Issue の番号は実際の GitHub Issue 番号とは区別する。

実際の Issue 作成時には依存関係を明確にする。

---

## 29. 開発の進め方

### Step 1：技術調査

まず以下を WordPress の公式ドキュメントおよび対象バージョンのコアソースコードから調査する。

1. InnerBlocks 内へのテンプレートパーツ配置
2. プラグイン無効化時のテンプレートパーツのレンダリング
3. 静的保存と動的レンダリングの組み合わせ
4. WordPress のレイアウトと blockGap
5. alignfull とルートパディング
6. WordPress のカラー設定 API
7. iframe 化されたサイトエディター
8. 管理バーの CSS と動作
9. コアナビゲーションのモーダル表示
10. ブロックアセットの条件付き読み込み

調査結果を `docs/architecture.md` および `docs/compatibility.md` に記録する。

### Step 2：最小構成の実装

装飾や配置制御を持たないラッパーブロックを実装する。

以下を先に確認する。

- ブロックの挿入
- テンプレートパーツの内包
- 保存と再編集
- フロントエンドの表示
- プラグイン無効化時の表示
- テーマレイアウトとの互換性

これらが確認できるまでは、スクロールによる外観変更などの追加機能の開発に進まない。

### Step 3：配置機能の実装

Default、Sticky、Fixed、Absolute を実装する。

配置方式ごとの HTML 構造および CSS の適用対象を検証する。

### Step 4：スクロール状態管理の実装

閾値判定と data 属性の変更を実装する。

この段階では外観の変更を必須としない。

### Step 5：外観設定の実装

カラー、透明度、ぼかし、トランジションを実装する。

テーマのプリセットとの連携を検証する。

### Step 6：UI と互換性の改善

エディターのプレビュー、管理バー、モバイルナビゲーション、アクセシビリティへの対応を行う。

### Step 7：テストとドキュメント

テストを整備し、MVP の受け入れ条件を満たしていることを確認する。

---

## 30. AGENTS.md に記載する開発ルール

以下のルールをプロジェクトの AGENTS.md に記載する。

- WordPress 公式ドキュメントとコアソースコードを一次情報として利用する。
- 実際に存在する API であることを確認してから利用する。
- 非公開 API に安易に依存しない。
- コアファイルを変更しない。
- 特定テーマのためのハードコードを行わない。
- グローバルな CSS の上書きを避ける。
- 不要な依存パッケージを追加しない。
- 既存のブロック構造を破壊しない。
- テストを実行せずに機能が完成したと判断しない。
- テストできなかった項目は明示する。
- 仕様変更を行った場合は理由をドキュメントに記載する。
- MVP の範囲外の機能を無断で追加しない。
- 作業は可能な限り小さな単位で分割する。
- 既存の未コミット変更を不用意に削除しない。
- 外部公開、リリース、破壊的な Git 操作は明示的な指示なく行わない。

---

## 31. 完成条件

MVP は以下の条件をすべて満たした段階で完成とする。

1. サイトエディターから Header Controller を利用できる。
2. 既存のヘッダーテンプレートパーツを内包できる。
3. 初期状態では不要なスタイルが適用されない。
4. 各配置方式が正常に機能する。
5. コンテンツへの重ね合わせを制御できる。
6. スクロール状態が正常に管理される。
7. 状態別の外観設定が機能する。
8. モバイルナビゲーションを妨げない。
9. 管理バーへの対応ができている。
10. テーマのカラーパレットを利用できる。
11. プラグイン無効化時にもヘッダーが維持される。
12. 主要なテストが成功している。
13. 既知の制約がドキュメント化されている。
14. インストール可能な ZIP を生成できる。
15. 日本語および英語で利用できる。

---

## 32. 公式参考資料

### WordPress

- Block Editor Handbook  
  https://developer.wordpress.org/block-editor/

- Nested Blocks: Using InnerBlocks  
  https://developer.wordpress.org/block-editor/how-to-guides/block-tutorial/nested-blocks-inner-blocks/

- The block wrapper  
  https://developer.wordpress.org/block-editor/getting-started/fundamentals/block-wrapper/

- Static or Dynamic rendering of a block  
  https://developer.wordpress.org/block-editor/getting-started/fundamentals/static-dynamic-rendering/

- Block Metadata  
  https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/

- Block Supports  
  https://developer.wordpress.org/block-editor/reference-guides/block-api/block-supports/

- Block API Versions  
  https://developer.wordpress.org/block-editor/reference-guides/block-api/block-api-versions/

- Edit and Save  
  https://developer.wordpress.org/block-editor/reference-guides/block-api/block-edit-save/

- Block Editor Components  
  https://developer.wordpress.org/block-editor/reference-guides/components/

- @wordpress/block-editor  
  https://developer.wordpress.org/block-editor/reference-guides/packages/packages-block-editor/

- @wordpress/scripts  
  https://developer.wordpress.org/block-editor/reference-guides/packages/packages-scripts/

- @wordpress/env  
  https://developer.wordpress.org/block-editor/reference-guides/packages/packages-env/

- WordPress Coding Standards  
  https://developer.wordpress.org/coding-standards/

- Sticky position block support  
  https://make.wordpress.org/core/2023/03/07/sticky-position-block-support/

- WordPress 7.2 Field Guide  
  https://make.wordpress.org/core/2026/11/20/wordpress-7-2-field-guide/

### Web Standards

- CSS Positioned Layout  
  https://www.w3.org/TR/css-position-3/

- Resize Observer  
  https://www.w3.org/TR/resize-observer/

- CSS Color Module Level 5  
  https://www.w3.org/TR/css-color-5/

- WCAG 2.2  
  https://www.w3.org/TR/WCAG22/

### テスト

- Playwright  
  https://playwright.dev/docs/intro

---

## 33. Codex への最初の指示

本仕様書をプロジェクトの `docs/specification.md` として保存すること。

最初に現在のリポジトリの状態を確認し、既存のファイル、設定、Git の状態を把握すること。

その上で、以下を実施すること。

1. 本仕様書に基づいて必要な技術調査を行う。
2. WordPress 7.1 および 7.2 における実装可能性を確認する。
3. 技術的な制約や仕様の矛盾があれば明文化する。
4. `AGENTS.md` を作成する。
5. 開発ロードマップを作成する。
6. 必要な開発タスクを整理する。
7. 開発環境の構築方法を決定する。
8. リポジトリおよび利用可能な権限を確認し、可能であれば GitHub Issues を作成する。
9. 最小構成のラッパーブロックを実装するための準備を行う。

最初からすべての機能を一括実装しないこと。

特に、ラッパーブロックの保存構造、テンプレートパーツの内包、プラグイン無効化時の挙動、テーマとのレイアウト互換性については、他の機能を実装する前に検証すること。

初回作業の終了時には、以下を報告すること。

- 調査した内容
- 参照した一次情報の URL
- 確認できた実装可能性
- 技術的な課題
- 作成・変更したファイル
- 作成した Issue
- 開発ロードマップ
- 仕様書から変更を提案する箇所
- 次に着手すべき作業

調査結果によって仕様変更が必要となった場合には、変更内容と理由を明示すること。