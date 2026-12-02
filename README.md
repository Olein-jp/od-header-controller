# OD Header Controller

サイトのヘッダーを制御するための WordPress プラグインの開発用ひな形です。

## ローカル開発

Node.js 22.13 以上、npm、PHP、Composer、Docker が必要です。

```sh
composer install
npm ci
npm run env:start
```

起動時に表示される開発サイトの URL を開きます。ポートは `npm run env:status` の `http port` でも確認できます。コード規約の確認には `composer lint`、環境の停止には `npm run env:stop` を使います。

## 翻訳

テキストドメインは `od-header-controller` です。原文は英語で、日本語翻訳は `languages/od-header-controller-ja.po` で管理します。開発環境を起動してから、次のコマンドで翻訳テンプレートと配布用の MO ファイルを更新できます。

```sh
npm run i18n:pot
npm run i18n:mo
```

## リリース

`od-header-controller.php` の `Version` をタグと同じ値にしてコミットし、`0.0.0` のようなタグをプッシュします。

```sh
git tag 0.0.0
git push origin 0.0.0
```

GitHub Actions が本番用の Composer 依存関係と翻訳を含む `od-header-controller.zip` を Releases に添付します。初回はその ZIP を WordPress にアップロードしてインストールします。以降は、インストール済みのバージョンより新しいリリースが WordPress のプラグイン更新画面に表示されます。
