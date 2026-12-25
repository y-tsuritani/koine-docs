// アプリが公開している表の説明（gold.json）から、docs/data/daily.md を作り直す：npm run daily
import { writeFile } from "node:fs/promises";

const DATA = "https://d1jajvrii7b5lv.cloudfront.net/data/";
const res = await fetch(`${DATA}gold.json`);
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const { recipes } = await res.json();
const cell = (s) => s.replaceAll("|", "\\|");

const parts = recipes.map((r) => `## ${r.title} {#${r.name.replaceAll("_", "-")}}

${r.question}が分かります。

\`\`\`sql
SELECT * FROM '${DATA}${r.file}';
\`\`\`

| 列 | 意味 |
| --- | --- |
${r.columns.map((c) => `| \`${c.name}\` | ${cell(c.about)} |`).join("\n")}

${r.notes.map((n) => `- ${n}`).join("\n")}

::: details 作り方の SQL
\`\`\`sql
${r.sql}
\`\`\`
:::
`);

await writeFile(new URL("../docs/data/daily.md", import.meta.url), `---
editLink: false
---

<!-- npm run daily で作る。直接は直さない -->

# 日ごとの表と品質の表

10 分ごとの観測値を、使いやすい形にまとめた表です。アプリの「みんなの切り口」にあるものと同じです。

${parts.join("\n")}`);
