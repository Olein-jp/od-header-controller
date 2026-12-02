# OD Header Controller

ブロックテーマのサイトヘッダーに、固定配置やスクロール前後の外観の切り替えを追加する WordPress プラグインです。ヘッダーのテンプレートパーツ、ロゴ、ナビゲーションは、引き続きサイトエディターで編集できます。

## インストールと使い方

WordPress 7.1 以降、PHP 7.4 以降のブロックテーマに対応します。

1. [GitHub Releases](https://github.com/Olein-jp/od-header-controller/releases) から `od-header-controller.zip` を入手し、WordPress の「プラグインを追加」からアップロードして有効化します。
2. サイトエディターで、ヘッダーを表示するテンプレートを開きます。「ヘッダーコントローラー」を挿入し、リストビューで既存のヘッダーテンプレートパーツをその内側へ移動します。グループやナビゲーションなどを直接入れることもできます。
3. 設定タブで配置を選びます。スクロールに応じて外観を切り替える場合は「スクロール状態を有効にする」をオンにして、切り替えのしきい値を指定します。
4. スタイルタブで初期状態とスクロール後の外観を設定します。ブロックツールバーの「プレビュー状態」で外観を切り替え、配置と重ね合わせは公開ページで確認します。

### 設定例

| 表示したいヘッダー | 設定 |
|---|---|
| 画面上部に追従 | 配置を Sticky、配置位置を上端にする |
| ファーストビューに重なる透明ヘッダー | Fixed で「コンテンツに重ねる」をオンにし、初期背景色を「透明」にする |
| スクロール後に半透明へ切り替わるヘッダー | 上の設定に加え、しきい値を 70px、スクロール後の背景色を白、不透明度を 90%、ぼかしを 12px、トランジションを 300ms にする |
| ヘッダーの高さ分だけ領域を確保 | Fixed で「コンテンツに重ねる」をオフにする |
| ページ上部に重ねて一緒にスクロール | Absolute で「コンテンツに重ねる」をオンにする |

### 画面幅別の配置

設定タブの「画面幅別の配置」で、タブレット（601〜782px）とモバイル（600px 以下）の配置方式とオフセットを個別に変更できます。未指定項目と 783px 以上の表示には基本設定が適用されます。配置位置、重なり順、重ね合わせは共通です。画面幅の判定には JavaScript が必要です。

### スクロール方向による表示

Fixed または Sticky では「下方向にスクロールすると隠す」を有効にできます。上方向に戻るかページ先頭に到達すると再表示します。ヘッダー内にフォーカスがある間やコアナビゲーションのメニューが開いている間は表示を保ちます。スクロール前後の外観は、表示制御と独立して切り替わります。

### 配置と外観の注意点

- Sticky は祖先要素の `overflow`、高さ、スクロールコンテナーやグリッドの設定に影響されます。Fixed や Absolute も `transform`、`filter`、`contain` などで基準となる要素が変わります。領域を確保する場合、その領域はブロックを挿入した場所にできます。
- ラップによってテーマの余白、`blockGap`、全幅指定の適用先が変わる場合があります。Fixed と Absolute はそれぞれの包含ブロックの横幅に合わせます。内側の幅と左右の余白は、テンプレートパーツ内のグループなどで調整してください。
- 内側の不透明な背景はコントローラーの背景を覆います。内側のブロックに直接設定された文字色やリンク色も優先されます。背景画像と重ねる場合は文字やロゴのコントラストを公開ページで確認してください。
- 上端に Fixed で配置する場合は「アンカーとフォーカスを見える位置にする」を有効にすると、隠れるアンカーやスキップリンクの移動先、キーボードフォーカスをヘッダーの直下へ補正します。ページ先頭までスクロールしても移動先が隠れる場合は、ヘッダーの領域を確保するか、テーマで対象の手前に余白を設けてください。
- Fixed と Absolute は JavaScript が無効な場合、通常フローに戻ります。非対応ブラウザーでは背景が指定色のまま表示され、ぼかしはブラウザーが対応する場合に表示されます。
- プラグインを無効化すると配置と外観の制御が解除され、保存したヘッダーとテンプレートパーツは表示されます。編集画面では未登録ブロックとして扱われる場合があります。その状態でブロックの削除や HTML への変換を行うと、再有効化時の設定復元に影響します。

追加の互換性情報は [互換性記録](docs/compatibility.md) にあります。

## 開発者向けインターフェース

ブロック名は `od-header-controller/header-controller`、ルートクラスは `.wp-block-od-header-controller-header-controller` です。

| ルートの属性 | 値 |
|---|---|
| `data-position` | `default`、`sticky`、`fixed`、`absolute` |
| `data-placement` | 配置指定時に `top` または `bottom` |
| `data-overlay` | Fixed または Absolute のときに `true` または `false` |
| `data-scroll-state` | 有効時に `initial` または `scrolled` |

画面幅を切り替えると、公開属性は現在の配置に更新されます。各インスタンスに付く公開 CSS Custom Properties は `--od-hc-offset`、`--od-hc-z-index`、`--od-hc-header-height`、`--od-hc-transition-duration` です。高さは領域を確保する Fixed / Absolute で計測されます。状態別の値は `--od-hc-initial-*` と `--od-hc-scrolled-*` の `background-color`、`background-opacity`、`color`、`backdrop-blur` です。不透明度は百分率です。

```css
.wp-block-od-header-controller-header-controller[data-scroll-state="scrolled"]
	.wp-block-site-logo {
	/* スクロール後のロゴに適用するスタイル */
}
```

## ローカル開発

Node.js 24、npm、PHP、Composer、Docker を使います。

```sh
npm ci
composer install
npm run build
npm run env:start
```

起動時に表示される開発サイトでプラグインを確認できます。ポートは `npm run env:status` で確認できます。継続的なビルドは `npm run start`、開発環境の停止は `npm run env:stop` を使います。テスト手順は [テストガイド](docs/testing.md) にまとめています。

### 翻訳

日本語訳は `languages/od-header-controller-ja.po` で管理しています。wp-env の起動後、POT の更新と PO の編集を行い、MO と JavaScript 用の JSON を生成します。

```sh
npm run i18n:pot
npm run i18n:mo
npm run i18n:json
```

### パッケージ

`npm run build` に続けて `npm run plugin:zip` を実行すると ZIP を生成できます。GitHub ではプラグインヘッダーと同じバージョンのタグをプッシュすると、Release ワークフローが ZIP を Releases に添付します。
