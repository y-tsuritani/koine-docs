import { defineConfig } from "vitepress";

const APP = "https://d1jajvrii7b5lv.cloudfront.net/";

export default defineConfig({
  lang: "ja",
  title: "Koine ドキュメント",
  description: "オープンデータに、ふつうの言葉で話しかけられるサービス Koine の使い方",
  base: "/koine-docs/",
  cleanUrls: true,
  lastUpdated: true,
  head: [["link", { rel: "icon", href: "/koine-docs/icon.svg", type: "image/svg+xml" }]],
  markdown: { theme: { light: "github-light-high-contrast", dark: "github-dark" } },
  themeConfig: {
    logo: "/icon.svg",
    siteTitle: "Koine ドキュメント",
    nav: [
      { text: "更新の履歴", link: "/changelog" },
      { text: "アプリを開く", link: APP },
    ],
    sidebar: [
      { text: "はじめに", items: [
        { text: "Koine でできること", link: "/" },
        { text: "最初の質問をする", link: "/start" },
      ] },
      { text: "使い方", items: [
        { text: "うまく頼むコツ", link: "/ask" },
        { text: "できたものを保存する", link: "/save" },
        { text: "データを探す", link: "/catalog" },
        { text: "グラフと SQL", link: "/sql" },
        { text: "手元の DuckDB で使う", link: "/duckdb" },
      ] },
      { text: "データの説明", items: [
        { text: "表と列", link: "/data/tables" },
        { text: "みんなの切り口の表", link: "/data/daily" },
        { text: "集計するときの注意", link: "/data/notes" },
      ] },
      { text: "困ったとき", items: [
        { text: "回数の上限", link: "/limit" },
        { text: "うまく動かないとき", link: "/trouble" },
        { text: "誤りを知らせる・直す", link: "/contribute" },
      ] },
      { text: "更新の履歴", link: "/changelog" },
    ],
    socialLinks: [{ icon: "github", link: "https://github.com/y-tsuritani/koine-docs" }],
    editLink: { pattern: "https://github.com/y-tsuritani/koine-docs/edit/main/docs/:path", text: "このページの修正を提案する" },
    footer: { message: `<a href="${APP}terms.html">利用規約</a>・<a href="${APP}privacy.html">プライバシーポリシー</a>（どちらもアプリのサイトにあります）` },
    outline: { label: "このページの中", level: [2, 3] },
    docFooter: { prev: "前のページ", next: "次のページ" },
    lastUpdated: { text: "最終更新", formatOptions: { dateStyle: "long", forceLocale: true } },
    darkModeSwitchLabel: "配色",
    lightModeSwitchTitle: "明るい配色にする",
    darkModeSwitchTitle: "暗い配色にする",
    sidebarMenuLabel: "目次",
    returnToTopLabel: "先頭へ戻る",
    skipToContentLabel: "本文へ移動",
    notFound: { title: "ページが見つかりません", quote: "移動したか、なくなった可能性があります。", linkLabel: "最初のページへ", linkText: "最初のページへ" },
    search: { provider: "local", options: {
      translations: {
        button: { buttonText: "検索", buttonAriaLabel: "検索" },
        modal: { displayDetails: "詳しく表示", resetButtonTitle: "消す", backButtonTitle: "閉じる", noResultsText: "見つかりません：", footer: { selectText: "開く", navigateText: "移動", closeText: "閉じる" } },
      },
      // 日本語は空白で区切られないので、単語に分けてから索引を作る（isWordLike は、Firefox が漢字を単語としないので使わない）
      miniSearch: { options: {
        tokenize: (text) => Array.from(new Intl.Segmenter("ja", { granularity: "word" }).segment(text)).map((s) => s.segment).filter((w) => /[\p{L}\p{N}]/u.test(w)),
      } },
    } },
  },
});
