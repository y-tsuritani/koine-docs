---
editLink: false
---

<!-- npm run daily で作る。直接は直さない -->

# 日ごとの表と品質の表

10 分ごとの観測値を、使いやすい形にまとめた表です。アプリの「みんなの切り口」にあるものと同じです。

## 日ごとのダム {#dam-daily}

どの日に、どのダムへ水が多く流れ込み、どれだけ流したかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_dam_daily.parquet';
```

| 列 | 意味 |
| --- | --- |
| `day` | 日。0 時 10 分から翌日の 0 時までの観測値をまとめる |
| `station_id` | ダムの番号（ダムの中での番号） |
| `name` | ダムの名前 |
| `lat` | 緯度 |
| `lon` | 経度 |
| `max_level_m` | 1 日の最高の貯水位（m） |
| `avg_inflow_m3s` | 流入量の平均（m³/s） |
| `max_inflow_m3s` | 流入量の最大（m³/s） |
| `avg_outflow_m3s` | 放流量の平均（m³/s） |
| `max_outflow_m3s` | 放流量の最大（m³/s） |
| `filled_pct` | 値のある割合（%）。貯水位・流入量・放流量のうち、値がいちばん少ないもので計算 |

- 平均は、値のある時刻だけで計算している。filled_pct が低い日は、1 日の平均とずれることがある
- 決めた範囲の外の値は除いて集計している。範囲の中にも、計器の異常とみられる急な値が残っている。最大値を使うときは、前後の 10 分ごとの値も確かめる（例：2026-07-30 の熊野川ダムの流入量 731.53 m³/s）

::: details 作り方の SQL
```sql
SELECT CAST(d.observed_at - INTERVAL 10 MINUTE AS DATE) AS day,
       d.station_id, s.name, s.lat, s.lon,
       max(d.level_m) AS max_level_m,
       round(avg(d.inflow_m3s), 2) AS avg_inflow_m3s,
       max(d.inflow_m3s) AS max_inflow_m3s,
       round(avg(d.outflow_m3s), 2) AS avg_outflow_m3s,
       max(d.outflow_m3s) AS max_outflow_m3s,
       round(100.0 * least(count(d.level_m), count(d.inflow_m3s), count(d.outflow_m3s)) / 144, 1) AS filled_pct
FROM dam d JOIN stations s ON s.dataset = 'dam' AND s.station_id = d.station_id
GROUP BY ALL
ORDER BY day DESC, d.station_id
```
:::

## 日ごとの雨量 {#rain-daily}

どの日に、どこで、どれだけ雨が降ったかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_rain_daily.parquet';
```

| 列 | 意味 |
| --- | --- |
| `day` | 日。0 時 10 分から翌日の 0 時までの観測値をまとめる |
| `station_id` | 観測所の番号（雨量の中での番号） |
| `name` | 観測所の名前 |
| `lat` | 緯度 |
| `lon` | 経度 |
| `rain_mm` | 1 日の雨量（mm）。値がある 10 分雨量の合計 |
| `max_60min_mm` | 60 分間の雨量の最大（mm） |
| `max_10min_mm` | 10 分間の雨量の最大（mm） |
| `filled_pct` | 値のある割合（%）。144 個（10 分ごと × 24 時間）のうち、値があった割合 |

- filled_pct が 100 より小さい日は、実際の雨量がもっと多い可能性がある
- 雨量が空の日は、雨が降らなかったのではなく、値が 1 つもなかった日

::: details 作り方の SQL
```sql
-- 1 時間雨量は、10 分雨量が 6 個そろった所だけで計算する（公開元の 1 時間雨量は、値がないことが多いため）
WITH obs AS (
  SELECT station_id, observed_at, rain_10min_mm,
         CASE WHEN count(rain_10min_mm) OVER hour = 6 THEN sum(rain_10min_mm) OVER hour END AS rain_60min_mm
  FROM rain
  WINDOW hour AS (PARTITION BY station_id ORDER BY observed_at RANGE BETWEEN INTERVAL 50 MINUTE PRECEDING AND CURRENT ROW)
)
SELECT CAST(o.observed_at - INTERVAL 10 MINUTE AS DATE) AS day,
       o.station_id, s.name, s.lat, s.lon,
       round(sum(o.rain_10min_mm), 1) AS rain_mm,
       round(max(o.rain_60min_mm), 1) AS max_60min_mm,
       max(o.rain_10min_mm) AS max_10min_mm,
       round(100.0 * count(o.rain_10min_mm) / 144, 1) AS filled_pct
FROM obs o JOIN stations s ON s.dataset = 'rain' AND s.station_id = o.station_id
GROUP BY ALL
ORDER BY day DESC, o.station_id
```
:::

## 観測所ごとのデータの品質 {#station-quality}

どの観測所のデータなら、安心して使えるかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_station_quality.parquet';
```

| 列 | 意味 |
| --- | --- |
| `dataset` | データの種類（water：水位、rain：雨量、dam：ダム） |
| `station_id` | 観測所の番号（種類ごとの番号） |
| `name` | 観測所の名前 |
| `lat` | 緯度 |
| `lon` | 経度 |
| `first_value_at` | 最初に値があった時刻 |
| `last_value_at` | 最後に値があった時刻 |
| `value_count` | 値があった数 |
| `filled_pct` | 全期間のうち、値のある割合（%）。期間は、その種類のデータの最初から最後まで |
| `filled_pct_30d` | 最後の 30 日間のうち、値のある割合（%） |
| `out_of_range_count` | 物理的にありえない値として除いた数 |

- 値の有無は、水位は水位、雨量は 10 分雨量、ダムは貯水位で数えている
- 値が少ない理由（休止、冬の間の停止、通信の不良など）は、公開元のデータからは分からない
- 割合の低い順に並べている

::: details 作り方の SQL
```sql
WITH obs AS (
  SELECT 'water' AS dataset, station_id, observed_at, level_m AS value, is_out_of_range FROM water
  UNION ALL
  SELECT 'rain', station_id, observed_at, rain_10min_mm, is_out_of_range FROM rain
  UNION ALL
  SELECT 'dam', station_id, observed_at, level_m, is_out_of_range FROM dam
),
period AS (
  SELECT dataset, max(observed_at) AS last_at, date_diff('minute', min(observed_at), max(observed_at)) / 10 + 1 AS expected
  FROM obs GROUP BY dataset
)
SELECT o.dataset, o.station_id, s.name, s.lat, s.lon,
       min(o.observed_at) FILTER (o.value IS NOT NULL) AS first_value_at,
       max(o.observed_at) FILTER (o.value IS NOT NULL) AS last_value_at,
       count(o.value) AS value_count,
       round(100.0 * count(o.value) / any_value(p.expected), 1) AS filled_pct,
       round(100.0 * count(o.value) FILTER (o.observed_at > p.last_at - INTERVAL 30 DAY) / (30 * 144), 1) AS filled_pct_30d,
       count(*) FILTER (o.is_out_of_range) AS out_of_range_count
FROM obs o JOIN period p USING (dataset) JOIN stations s USING (dataset, station_id)
GROUP BY ALL
ORDER BY filled_pct, o.dataset, o.station_id
```
:::

## 日ごとの川の水位 {#water-daily}

どの日に、どの川の水位が高くなったか。基準の水位に届いたかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_water_daily.parquet';
```

| 列 | 意味 |
| --- | --- |
| `day` | 日。0 時 10 分から翌日の 0 時までの観測値をまとめる |
| `station_id` | 観測所の番号（水位の中での番号） |
| `name` | 観測所の名前 |
| `lat` | 緯度 |
| `lon` | 経度 |
| `max_level_m` | 1 日の最高水位（m） |
| `min_level_m` | 1 日の最低水位（m） |
| `caution_m` | 氾濫注意水位（m） |
| `evacuate_m` | 避難判断水位（m） |
| `danger_m` | 氾濫危険水位（m） |
| `filled_pct` | 値のある割合（%）。144 個（10 分ごと × 24 時間）のうち、値があった割合 |

- 水位の基準になる高さは観測所ごとに違う。別の観測所と、水位の大きさをそのまま比べない
- 基準の水位は、いちばん新しい値を全部の日に当てはめている。空の観測所は、公開元に値がない
- filled_pct が 100 より小さい日は、実際の最高水位がもっと高い可能性がある

::: details 作り方の SQL
```sql
SELECT CAST(w.observed_at - INTERVAL 10 MINUTE AS DATE) AS day,
       w.station_id, s.name, s.lat, s.lon,
       max(w.level_m) AS max_level_m,
       min(w.level_m) AS min_level_m,
       s.caution_m, s.evacuate_m, s.danger_m,
       round(100.0 * count(w.level_m) / 144, 1) AS filled_pct
FROM water w JOIN stations s ON s.dataset = 'water' AND s.station_id = w.station_id
GROUP BY ALL
ORDER BY day DESC, w.station_id
```
:::
