# テスト

## 自動テスト

```sh
npm ci
composer install
npm run lint:js
npm run lint:css
composer lint
npm run test:unit
npm run build
npm run plugin:zip
unzip -tq od-header-controller.zip
```

Playwright の検証は wp-env のテストサイトに対して実行する。フィクスチャーは専用のスラッグでページやテンプレートパーツを作成する。統合テストではテストサイト上でプラグインを無効化してから再有効化する。

```sh
npx playwright install
WP_ENV_PORT=8890 WP_ENV_TESTS_PORT=8891 npm run env:start
npm run env:fixtures
OD_HC_TEST_URL=http://localhost:8891 npm run test:e2e
```

| 検証 | 主な確認項目 |
|---|---|
| JavaScript 単体 | 色の種類、数値の正規化、項目別のフォールバックと明示的なゼロ |
| WordPress 統合 | 無効化と再有効化、アンカー、テンプレートパーツ、ロゴ、ナビゲーション、範囲外属性 |
| Playwright | 各配置、領域確保とリサイズ、管理バー、複数インスタンス、しきい値、履歴とアンカー、動きを減らす設定、モバイルナビゲーション、JavaScript 無効時、アセットの条件付き読み込み、サイトエディターの保存と再編集 |

他のブロックテーマで確認するときは、テスト環境で対象テーマを有効にして `wp-env run tests-cli wp eval-file wp-content/plugins/od-header-controller/tests/integration/provision.php` を実行する。テストには `OD_HC_TEST_THEME` でテーマのディレクトリ名を渡す。最小テーマは `tests/fixtures/od-hc-test` にある。

## 表示確認

既存ヘッダーをラップする前後で、通常配置時の横幅、左右余白、直後のブロックとの間隔を確認する。続いて [仕様書の各パターン](specification.md#26-mvp-の完成イメージ)について、背景色、ぼかし、ヘッダーの領域、本文のクリック可否を確認する。

Playwright は Chromium、Firefox、WebKit で DOM と計算済みスタイルを確認する。CI は WordPress とテーマの組み合わせごとに、ダイジェストで固定した Playwright の Ubuntu 24.04（linux/amd64）イメージを使用する。CI を再実行すると、配置、透明・半透明の背景とぼかし、管理バー、モバイルメニュー、プラグイン無効化時のスクリーンショットを `playwright-<WordPress バージョン>-<テーマのスラッグ>` 成果物から取得できる。

無効化時の撮影には、同じテーマでフィクスチャーを用意し、プラグインを無効化した別のテスト用サイトを使う。ローカルでこの撮影を実行する場合は、そのサイトの URL を `OD_HC_TEST_DISABLED_URL` で渡す。通常の E2E がアクセスする `OD_HC_TEST_URL` のサイトではプラグインを有効にする。

レイアウトの回帰は DOM の位置と計算済みスタイルで検出する。失敗時のトレースも同じ出力先に保存される。実機ブラウザーの確認範囲は [互換性記録](compatibility.md) を参照。
