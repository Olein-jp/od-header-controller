# GitHub Releases 経由の更新

[Issue #9](https://github.com/Olein-jp/od-header-controller/issues/9) の調査結果と実装案。

## オプトインと通信範囲

現行版はプラグインヘッダーに `Update URI` を持ち、GitHub Releases から ZIP を手動で入れ替える方式を採用している。Phase 3 では、既定の外部通信なしに加えて、管理者が `wp-config.php` で `OD_HC_GITHUB_UPDATES` を明示的に `true` に設定した場合にだけ、GitHub への更新確認とダウンロードを可能にする案を採る。WordPress のプラグイン単位の自動更新設定は別に扱い、GitHub への通信許可だけで自動インストールを有効化しない。

| 操作 | 通信先と用途 |
|---|---|
| 更新確認 | `api.github.com` の `Olein-jp/od-header-controller` の公開 Releases API から最新の正式リリースを取得する。必要なときだけ、同じリリースに付いた更新メタデータを取得する |
| インストール | 通知済みのタグを Releases API で再確認し、同じタグの `od-header-controller.zip` を取得する |
| アセット取得 | `github.com` の固定リポジトリーのダウンロードパスから開始し、実装・検証時に確認した GitHub の配信ホストへだけ HTTPS の転送を許可する |
| 公開ページ、エディター、プレビュー | 更新確認用の通信は発生しない |

HTTP リクエストには固定の User-Agent を明示し、WordPress HTTP API の既定値に含まれるサイト URL を送らない。認証トークン、Cookie、インストール済みプラグイン一覧、サイトのバージョンやロケールを GitHub に送らない。接続元 IP と取得したリリースやファイル名は通常の HTTP 通信として GitHub 側で観測できる。GitHub のトークンはリリースを作成する Actions 内で使用する。公開データの閲覧は認証なしで利用できる。 [Releases API](https://docs.github.com/en/rest/releases/releases#get-the-latest-release) · [WordPress HTTP API](https://developer.wordpress.org/reference/functions/wp_safe_remote_get/)

## コアへの接続とキャッシュ

- `update_plugins_github.com` で、現在のプラグインのファイルキーと完全一致する `Update URI` にだけ応答する。許可が有効で、現在版より新しい互換リリースが検証できた場合に、`version`、`slug`、`url`、`requires_php`、`package` を WordPress に返す。対象外のプラグインや `autoupdate` の値は変更しない。
- WordPress の定期確認と更新画面を使う。調査した 7.1.5 の `wp_update_plugins()` では WordPress.org への更新確認が失敗するとこのフックの手前で終了する。その場合はコアの次回確認か手動 ZIP の経路を利用する。
- 検証済みの候補は12時間有効とする。専用の site transient は7日間保持し、12時間を過ぎたデータは再検証にだけ使う。GitHub の ETag があれば条件付きリクエストを送り、304 が返った場合は保存済みの候補を再利用して有効期間を更新する。再検証に失敗した場合、期限切れの候補をコアへ返さない。ネットワーク障害や 5xx は次回確認まで短い待機を入れ、403・429 は `Retry-After` やレート制限の解除時刻を尊重する。公開 API の未認証枠は送信元 IP 単位なので、即時のリトライを繰り返さない。
- 許可を取り消したら専用キャッシュを破棄し、コアの更新一覧からこの機能が提供した通知だけを除く。無効化時も自分の通知を消す。期限切れや撤回済みの候補からインストールしようとした場合は、再確認で有効性が確認できるまで更新を止める。

[コアの更新フック](https://developer.wordpress.org/reference/hooks/update_plugins_hostname/) · [wp_update_plugins()](https://developer.wordpress.org/reference/functions/wp_update_plugins/) · [GitHub API のレート制限](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)

## タグ、ZIP、更新メタデータの契約

現在の Release ワークフローは、タグとプラグインの `Version` の一致を検証してから ZIP を添付する。拡張案では、CI で完成した ZIP から以下の `update.json` を生成し、ZIP と同じリリースに添付する。両方がそろったことを確認してから正式版として公開する。

| 項目 | 検証 |
|---|---|
| `schema` | 対応するスキーマ版 `1` |
| `version` | 正規の `X.Y.Z`。タグ、ZIP 内のプラグインヘッダーと一致 |
| `plugin_file` | `od-header-controller/od-header-controller.php` と一致 |
| `requires_wp`、`requires_php` | CI が ZIP 内のヘッダーから抽出。更新前にサイトの WordPress と PHP が要件を満たすことを確認 |
| `asset`、`size`、`sha256` | ファイル名が `od-header-controller.zip` で一意。GitHub のアセットデータと生成した ZIP のサイズ・SHA-256 が一致 |

正式版の公開済みリリースだけを対象にし、タグとメタデータが一致して現在版より新しいことを確認する。下書き、プレリリース、同一版、ダウングレード、ZIP・メタデータ不足、形式不正、互換性不足は更新候補から外す。通常の ZIP と自動更新用の ZIP は同じ成果物とし、公開済みの版を修正する場合は新しいタグで配布する。SHA-256 は取得した ZIP を照合するために使う。配布元の信頼は固定したリポジトリーとタグ、GitHub Actions の権限管理に依存する。 [GitHub のアセット情報](https://docs.github.com/en/rest/releases/assets#get-a-release-asset)

## インストール時の検証と障害時の動作

更新通知が参照する `package` は、そのタグに対応する内部識別子（例 `od-hc-release://od-header-controller/0.2.0/od-header-controller.zip`）とする。WordPress 7.1.5 で、この識別子を `download_url()` に渡すとエラーになることを確認した。`upgrader_pre_download` はこの検証より先に実行されるため、このプラグインの更新だけを処理し、検証済み ZIP の一時パスを返す案を採る。許可の取り消しや無効化で検証処理が働かない場合は、通知がキャッシュに残っていてもコアの通常経路ではダウンロードできない。管理画面の単体・一括更新と自動更新がこの識別子をフックまで渡すことは実装時の検証項目とする。 [upgrader_pre_download](https://developer.wordpress.org/reference/hooks/upgrader_pre_download/) · [download_url()](https://developer.wordpress.org/reference/functions/download_url/)

1. ダウンロード直前に許可、対象ファイル、通知時のタグを確かめる。同じタグのリリースを再取得し、ダイジェストと互換性を照合する。URL は固定リポジトリー、タグ、アセット名から組み立てる。
2. WordPress の安全な HTTP API で ZIP を一時ファイルへ取得し、サイズと SHA-256 を照合する。異常時は一時ファイルを削除して `WP_Error` を返す。外部リダイレクトは各転送先を確認する。
3. コアの展開後、`upgrader_source_selection` で想定のフォルダーとプラグインファイルが存在し、`Version` と最低要件がメタデータと一致するかを確認する。WordPress 7.1.5 のコアは、このフックを現在のインストール先の入れ替えより先に呼び出す。
4. 各検証が成功した場合はコアの更新処理に続ける。取得・検証エラーでは既存版を実行可能な状態で維持し、WordPress の更新画面に失敗を返す。必要に応じて公開済みの ZIP を使って手動更新できる。 [WP_Upgrader::install_package()](https://developer.wordpress.org/reference/classes/wp_upgrader/install_package/)

## 既存サイトの移行と実装時の検証

`0.1.0` の公開 ZIP の SHA-256 が GitHub のアセット情報と一致し、ZIP 内のプラグインヘッダーで `Version: 0.1.0`、最低 WordPress 7.1、最低 PHP 7.4、現在の `Update URI` を確認した。この版のアセットは ZIP のみ。 [0.1.0 リリース](https://github.com/Olein-jp/od-header-controller/releases/tag/0.1.0)

既存サイトでは、更新確認機能を含む最初の版を GitHub Releases から手動で入れ替える。従来のディレクトリ名とプラグインファイル名であれば WordPress の同じプラグインとして扱われる。ブロック属性・テンプレート・保存済みコンテンツの移行は不要。オプトイン後の次の正式版から更新画面を利用できる。マルチサイトではネットワーク有効化の形態と、ネットワークで共有される更新キャッシュを検証する。

| 実装時のケース | 合格条件 |
|---|---|
| 初期状態・許可の取り消し | GitHub への通信は発生せず、他プラグインの更新通知は保たれる |
| 通知とインストール | 手動 ZIP 版から移行し、対応する次版だけを管理画面に表示。単体・一括更新とコアで明示的に許可した自動更新が通る |
| レート制限と障害 | 304、403、429、5xx、タイムアウト、オフラインで再確認の間隔を守り、未検証パッケージを使用しない |
| 公開データ・ZIP の異常 | 不正タグ、ダイジェスト不一致、要件不一致、欠落、誤ったフォルダー、撤回済みのリリースで入れ替え前に停止する |
| 活性化の形態 | 単一サイトとネットワーク有効化を検証し、設定解除後に残った通知からのダウンロードも停止する |
| 通信の内容 | オプトインした確認と取得のみに限定し、送信ヘッダーにサイト URL や認証情報が含まれない |

現行 ZIP の照合と内部識別子の拒否は実測済み。更新フィルターを組み込んだ管理画面・自動更新の検証は上表に従って実装時に行う。
