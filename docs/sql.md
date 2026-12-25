# グラフと SQL

「グラフと SQL」では、地図から観測所を選んで、値の推移を見られます。

グラフの元になった SQL は、書き換えてその場で実行できます。計算はあなたのブラウザの中で動くので、AI の回数は減りません。書き方は [DuckDB](https://duckdb.org/docs/stable/sql/introduction) です。

最初の 1 回は、分析の部品を読み込むため時間がかかります。

## 例：2025 年 6 月に雨が多かった場所

```sql
SELECT s.name AS 観測所,
       round(sum(r.rain_10min_mm), 1) AS 雨量_mm,
       round(100.0 * count(r.rain_10min_mm) / (30 * 144), 1) AS 値の割合_pct
FROM rain r
JOIN stations s ON s.dataset = 'rain' AND s.station_id = r.station_id
WHERE r.observed_at > TIMESTAMP '2025-06-01'
  AND r.observed_at <= TIMESTAMP '2025-07-01'
GROUP BY s.name
ORDER BY 雨量_mm DESC
LIMIT 10
```

表の名前と列の意味は、[表と列](/data/tables)にあります。
