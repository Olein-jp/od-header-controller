# 設計

## 保存とレンダリング

Block API v3 で登録し、`useBlockProps.save()` と `useInnerBlocksProps.save()` によって単一の `div` と内部ブロックを保存する。アンカーや追加 CSS クラスはコアの仕組みに任せる。初期状態はレイアウト、色、配置を強制しない。コアの `WP_Block::render()` が親ブロック未登録時も子ブロックをレンダリングするため、無効化時にも `core/template-part`、`core/site-logo`、`core/navigation` が利用できる。

登録時の render callback は型と範囲を検証し、`WP_HTML_Tag_Processor` で保存済みラッパーを更新する。内部 HTML はコアによるレンダリング結果を使用する。Fixed と Absolute のときだけ内側の positioner を追加し、表示する要素と領域を確保する要素を分ける。Sticky はルートの `div` に適用する。

- [InnerBlocks の公式ガイド](https://developer.wordpress.org/block-editor/how-to-guides/block-tutorial/nested-blocks-inner-blocks/)
- [保存と動的レンダリング](https://developer.wordpress.org/block-editor/getting-started/fundamentals/static-dynamic-rendering/)
- [WP_Block::render()](https://developer.wordpress.org/reference/classes/wp_block/render/)
- [WP_HTML_Tag_Processor](https://developer.wordpress.org/reference/classes/wp_html_tag_processor/)

## エディターと外観

サイトエディターの iframe では通常フローを維持し、プレビュー状態を React の一時状態で管理する。パレットは `useSettings()` と `ColorPalette` を使い、パレット色のスラッグを保存する。色名が同じ場合も、コアの CSS 変数が示す色に追従する。カスタムカラーは色ピッカーが返す HEX に絞る。透明と未指定は別々に保存できる。不透明度は指定済みの背景色にのみ適用する。

WordPress 7.1.5 の単位付き入力は `__experimentalUnitControl` で公開されているため、安定した TextControl と SelectControl を組み合わせた。配置のオフセットは px、rem、em に限定する。各外観の未指定へのリセットには標準の Button を使う。

- [ブロック設定の useSettings](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-block-editor/#usesettings)
- [ColorPalette](https://developer.wordpress.org/block-editor/reference-guides/components/color-palette/)
- [Block API バージョン](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-api-versions/)

## フロントエンド

ブロックメタデータの `style` と `viewScript` でアセットを登録する。スクロールはページで共有する passive listener とアニメーションフレームで処理する。しきい値をまたいだ場合だけ状態属性を書き換える。Fixed / Absolute で領域を確保する場合は、positioner を ResizeObserver で計測し、ルートの最小高を更新する。管理バーに対しては表示位置を測り、上端配置に反映する。

画面幅別の設定はブロックコメントに保存し、既存の保存マークアップを維持する。幅の境界をまたぐと `matchMedia()` で配置とオフセットを切り替え、領域の計測、管理バー、アンカー補正の対象を更新する。固定・絶対配置を使える設定では共通の内側要素を用意し、通常・Sticky の幅では `display: contents` にする。

背景の不透明度は `color-mix()` で調整する。ぼかしはクリックを受け取らない疑似要素に適用し、コアナビゲーションのモーダルに対して新しい固定配置の包含ブロックを作らない。状態のトランジションは背景色、文字色、ぼかしを対象とし、システムの動きを減らす設定に従う。

- [ブロックメタデータとアセット](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/)
- [コアブロックの Sticky サポート](https://make.wordpress.org/core/2023/03/07/sticky-position-block-support/)
- [Resize Observer](https://www.w3.org/TR/resize-observer/)
- [CSS Color Module Level 5](https://www.w3.org/TR/css-color-5/)

## 既存のひな形からの変更

最低 WordPress バージョンを仕様どおり 7.1 に更新した。PHP の最低バージョンは WordPress 7.1 と同じ 7.4 とした。GitHub 更新チェッカーは初期ひな形に含まれていたが、仕様では外部通信を伴う自動更新が Phase 3 に位置付けられているため、MVP の配布は Releases の ZIP に統一した。

[WordPress 7.1 のサーバー互換性](https://make.wordpress.org/hosting/handbook/compatibility/version/7-1/)
