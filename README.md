# Koine ドキュメント

[Koine](https://d1jajvrii7b5lv.cloudfront.net/)（オープンデータに、ふつうの言葉で話しかけられるサービス）の使い方のサイトです。

公開先：<https://y-tsuritani.github.io/koine-docs/>

## 誤りを見つけたら

Issue で知らせるか、プルリクエストで直してください。書き方は[誤りを知らせる・直す](docs/contribute.md)にあります。セキュリティの弱点と個人の情報は、Issue に書かないでください。

## 手元で見る

Node.js 22 以上が要ります。

```sh
npm ci
npm run dev
```

- ページは `docs/` の Markdown です。ページを足したら、`docs/.vitepress/config.mjs` の `sidebar` にも足します
- `docs/data/daily.md` は、アプリのデータから `npm run daily` で作ります。直接は直しません
- 番号の付いた手順は `<div class="steps">` で番号リストを囲み、質問の例は `<div class="try">` で書きます（例：`docs/start.md`）。ページの説明の1文は、行末に `{.lede}` を付けます
- `main` に取り込むと、GitHub Actions がサイトに反映します
