# 互換性

## WordPress とテーマ

WordPress 7.1.5 を安定版の検証対象とし、7.2 系は 7.2 RC4 を使用した。Gutenberg プラグインは追加していない。次の組み合わせで WordPress 統合テストと Playwright を実行した。

| WordPress | ブロックテーマ | Playwright |
|---|---|---|
| 7.1.5 | Twenty Twenty-Five | 26 件成功 |
| 7.2 RC4 | Ipsum（Twenty Twenty-Six） | 26 件成功 |
| 7.2 RC4 | OD Header Controller Test（最小構成） | 26 件成功 |

各構成でサイトエディターの保存と基準画像の取得は Chromium のみで実行した。配布 ZIP のインストール、有効化、ブロック登録、日本語翻訳は独立した 7.1.5 環境で確認した。

- [WordPress リリース一覧](https://wordpress.org/download/releases/)
- [WordPress 7.2 RC4 の公開案内](https://wordpress.org/news/2026/12/wordpress-7-2-release-candidate-4/)
- [WordPress 7.2 Field Guide](https://make.wordpress.org/core/2026/11/20/wordpress-7-2-field-guide/)

## テーマのレイアウト

通常配置ではルートにレイアウトや寸法の CSS を適用しない。WordPress が直接の子要素を対象にするルートパディング、全幅指定、`blockGap` は、テンプレートパーツを包むことで適用先が変わることがある。テーマに合わせて、幅と余白をヘッダー内のグループに指定する。

Sticky はラッパーの外側に適用する。Sticky が効かない場合は、祖先の高さ、`overflow`、スクロールコンテナーを確認する。Fixed と Absolute は左右の inset を 0 にする。Absolute の範囲は包含ブロックで決まり、祖先の位置指定、`transform`、`filter`、`contain` に影響される。外部のスタッキングコンテキスト次第で z-index の調整が必要になる。

## ブラウザーとアクセシビリティ

Playwright の Chromium、Firefox、WebKit を使用する。テストには 1440、1024、768、390、320px と、管理バーの切り替え付近の 783、782、601、600px を含む。7.2 正式版、実機の iOS Safari／Android Chrome、デスクトップの Safari／Edge、スクリーンリーダーによる一連の操作、PHP 7.4 実行環境は別途検証対象とする。

`color-mix()` 非対応の場合は指定した背景色を使用する。`backdrop-filter` 非対応の場合は背景色が維持される。ナビゲーションの開閉、フォーカス管理とアイコンの色はコアの実装に従う。内部ブロックやテーマが明示した文字・リンク色が優先される。

JavaScript 無効時の Fixed / Absolute は通常フローに配置される。`scripting: none` に対応するブラウザーでは、このブロック内のコアナビゲーションのリンクを静的に表示する。上端の固定ヘッダーでは、アンカーとフォーカスの位置補正を有効にできる。テーマ独自のスクロールコンテナーやページ先頭付近では、テーマ側で余白を調整する。動きを減らす設定が有効なときはトランジションが無効になる。
