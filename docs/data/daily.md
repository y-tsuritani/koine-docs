---
editLink: false
---

<!-- npm run daily で作る。直接は直さない -->

# みんなの切り口の表

元のデータを、使いやすい形にまとめた表です。アプリの「みんなの切り口」にあるものと同じです。

## 自転車盗の被害者と施錠 {#bike-theft-by-victim}

どんな人の自転車が、鍵をかけないまま盗まれているかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_bike_theft_by_victim.parquet';
```

| 列 | 意味 |
| --- | --- |
| `year` | 警察が認知した年 |
| `victim_job` | 被害者の職業 |
| `theft_count` | 自転車盗の件数 |
| `unlocked_count` | そのうち、施錠していなかった件数 |
| `unlocked_pct` | 施錠していなかった割合（%） |

- 警察が認知した件数で、届け出のないものは含まない
- 盗まれていない自転車の施錠の割合は分からないので、施錠の効果はこの表だけでは言えない

::: details 作り方の SQL
```sql
SELECT year, victim_job, count(*) AS theft_count,
       count(*) FILTER (locked = '施錠せず') AS unlocked_count,
       round(100.0 * count(*) FILTER (locked = '施錠せず') / nullif(count(locked), 0), 1) AS unlocked_pct
FROM theft
WHERE method = '自転車盗' AND victim_job IS NOT NULL
GROUP BY ALL
ORDER BY year DESC, theft_count DESC, victim_job
```
:::

## 市町村のすがた {#city-profile}

人口・子ども・医療・外国人住民・飲食店・窃盗を、市町村で並べて比べるが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_city_profile.parquet';
```

| 列 | 意味 |
| --- | --- |
| `city` | 市町村 |
| `population_ja` | 日本人の人口（2024/10/01） |
| `births_per_1k` | 人口 1,000 人あたりの出生数（2024 年） |
| `deaths_per_1k` | 人口 1,000 人あたりの死亡数（2024 年） |
| `doctors_per_10k` | 人口 1 万人あたりの、そこで働く医師の数（2024/12/31） |
| `foreigners` | 外国人住民の数（2026/01/01） |
| `foreigners_growth_pct` | 外国人住民の、5 年前（2021/01/01）からの増えた割合（%） |
| `restaurants_per_10k` | 人口 1 万人あたりの飲食店営業の許可の数（2026/12/01）。富山市は市の所管で、データがない |
| `thefts_per_10k` | 人口 1 万人あたりの窃盗の件数（2025 年。7 つの手口） |

- 人口は、公開元の離婚の件数と率から逆算した。15 市町村の合計は、県の人口（国の推計）とは基準が違い、一致しない
- 1 万人あたりの値の分母は、どれも 2024/10/01 の日本人の人口
- 医師は働く場所で数えている。大きな病院のある市町村で多くなる

::: details 作り方の SQL
```sql
SELECT m.city, m.population_ja,
       round(1000.0 * m.births / m.population_ja, 1) AS births_per_1k,
       round(1000.0 * m.deaths / m.population_ja, 1) AS deaths_per_1k,
       round(10000.0 * m.doctors / m.population_ja, 1) AS doctors_per_10k,
       m.foreigners,
       round(100.0 * (m.foreigners - b.foreigners) / b.foreigners, 1) AS foreigners_growth_pct,
       CASE WHEN m.city <> '富山市' THEN round(10000.0 * coalesce(f.n, 0) / m.population_ja, 1) END AS restaurants_per_10k,
       round(10000.0 * coalesce(t.n, 0) / m.population_ja, 1) AS thefts_per_10k
FROM municipalities m
JOIN foreign_residents b ON b.city = m.city AND b.as_of = DATE '2021-01-01'
LEFT JOIN (SELECT city, count(*) AS n FROM food_permits WHERE business = '飲食店営業' GROUP BY city) f ON f.city = m.city
LEFT JOIN (SELECT city, count(*) AS n FROM theft WHERE year = 2025 GROUP BY city) t ON t.city = m.city
ORDER BY m.population_ja DESC
```
:::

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

## 市町村ごとの窃盗の件数 {#theft-by-city}

どの市町村で、どの手口の窃盗が多いか。人口の違いをならして比べるが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_theft_by_city.parquet';
```

| 列 | 意味 |
| --- | --- |
| `year` | 警察が認知した年 |
| `city` | 発生した市町村 |
| `method` | 手口 |
| `theft_count` | 件数 |
| `per_10k` | 人口 1 万人あたりの件数（人口は、どの年も 2024/10/01 の日本人の人口） |
| `unlocked_pct` | 施錠していなかった割合（%）。自転車盗と車上ねらいだけ |

- 警察が認知した件数で、届け出のないものは含まない
- 人口の少ない市町村では、1 件の違いで 1 万人あたりの値が大きく動く
- 件数が 0 の組み合わせは、行がない

::: details 作り方の SQL
```sql
SELECT t.year, t.city, t.method, count(*) AS theft_count,
       round(10000.0 * count(*) / any_value(m.population_ja), 2) AS per_10k,
       round(100.0 * count(*) FILTER (t.locked = '施錠せず') / nullif(count(*) FILTER (t.locked IN ('施錠した', '施錠せず')), 0), 1) AS unlocked_pct
FROM theft t JOIN municipalities m USING (city)
GROUP BY ALL
ORDER BY t.year DESC, per_10k DESC, t.city, t.method
```
:::

## 雨の量と、観光の満足度 {#tourism-and-rain}

雨の日は、旅の満足度が下がるかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_tourism_and_rain.parquet';
```

| 列 | 意味 |
| --- | --- |
| `rain_band` | 回答した日の雨の量（観測所の日雨量の平均） |
| `days` | 日数 |
| `respondents` | 回答した人数 |
| `overall_very_satisfied_pct` | 旅行全体に「大いに満足」の割合（%） |
| `activity_very_satisfied_pct` | 観光・体験に「大いに満足」の割合（%） |
| `avg_recommend` | 富山県のおすすめ度の平均（0〜10） |

- アンケートに答えた人の中での割合で、観光客全体の割合ではない
- 県外に住む人の回答だけ
- 回答した日の雨で分けた。訪れた日と違うことがある
- 雨は県内の観測所の平均で、回答した場所の雨ではない。季節や曜日の違いは、ならしていない

::: details 作り方の SQL
```sql
WITH station_day AS (
  SELECT (observed_at - INTERVAL 10 MINUTE)::DATE AS day, station_id, sum(rain_10min_mm) AS mm
  FROM rain GROUP BY ALL HAVING count(rain_10min_mm) >= 130
),
daily AS (SELECT day, avg(mm) AS mm FROM station_day GROUP BY day)
SELECT CASE WHEN d.mm < 1 THEN '1：1 mm 未満' WHEN d.mm < 10 THEN '2：1〜10 mm' WHEN d.mm < 30 THEN '3：10〜30 mm' ELSE '4：30 mm 以上' END AS rain_band,
       count(DISTINCT d.day) AS days, count(*) AS respondents,
       round(100.0 * count(*) FILTER (sat_overall = '大いに満足') / count(sat_overall), 1) AS overall_very_satisfied_pct,
       round(100.0 * count(*) FILTER (sat_activity = '大いに満足') / count(sat_activity), 1) AS activity_very_satisfied_pct,
       round(avg(recommend), 2) AS avg_recommend
FROM tourism t JOIN daily d ON d.day = t.answered_on
WHERE t.home_pref <> '富山県'
GROUP BY rain_band
ORDER BY rain_band
```
:::

## 泊まった市町村と、満足度・消費額 {#tourism-by-city}

どの市町村に泊まった人が、どれだけ満足し、いくら使ったかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_tourism_by_city.parquet';
```

| 列 | 意味 |
| --- | --- |
| `stay_city` | 県内で 1 泊目に泊まった市町村（2 つ以上選んだ人は、それぞれに数える） |
| `respondents` | 回答した人数 |
| `food_very_satisfied_pct` | 食べ物・料理に「大いに満足」の割合（%） |
| `lodging_very_satisfied_pct` | 宿泊施設に「大いに満足」の割合（%） |
| `overall_very_satisfied_pct` | 旅行全体に「大いに満足」の割合（%） |
| `avg_recommend` | 富山県のおすすめ度の平均（0〜10） |
| `avg_spend_yen` | 1 人あたりの消費額の平均（円。交通・飲食・宿泊・買い物・体験の合計） |

- アンケートに答えた人の中での割合で、観光客全体の割合ではない
- 県外に住む人の回答だけ
- 消費額は、幅で答えたものを幅の真ん中の額に直した目安。旅行全体の額で、その市町村で使った額ではない

::: details 作り方の SQL
```sql
SELECT x.stay_city, count(*) AS respondents,
       round(100.0 * count(*) FILTER (sat_food = '大いに満足') / count(sat_food), 1) AS food_very_satisfied_pct,
       round(100.0 * count(*) FILTER (sat_lodging = '大いに満足') / count(sat_lodging), 1) AS lodging_very_satisfied_pct,
       round(100.0 * count(*) FILTER (sat_overall = '大いに満足') / count(sat_overall), 1) AS overall_very_satisfied_pct,
       round(avg(recommend), 2) AS avg_recommend,
       round(avg(spend_transport_yen + spend_food_yen + spend_lodging_yen + spend_shopping_yen + spend_activity_yen), -2)::INTEGER AS avg_spend_yen
FROM tourism, unnest(string_split(stay_city, '｜')) AS x(stay_city)
WHERE home_pref <> '富山県'
GROUP BY x.stay_city
HAVING count(*) >= 30
ORDER BY respondents DESC, x.stay_city
```
:::

## 県内の交通手段と、旅の満足度 {#tourism-by-transport}

県外から来た人は、どの交通手段で不便を感じているかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_tourism_by_transport.parquet';
```

| 列 | 意味 |
| --- | --- |
| `transport` | 県内での交通手段（2 つまで選べる。両方に数える） |
| `respondents` | 交通の満足度を 5 段階で答えた人数 |
| `satisfied_pct` | 「大いに満足」「満足」の割合（%） |
| `dissatisfied_pct` | 「不満」「大いに不満」の割合（%） |
| `avg_recommend` | 富山県のおすすめ度の平均（0〜10） |

- アンケートに答えた人の中での割合で、観光客全体の割合ではない
- 県外に住む人の回答だけ。「公共交通を利用していない」と自由に書かれた答えは除いた
- 30 人より少ない手段は除いた

::: details 作り方の SQL
```sql
SELECT x.transport, count(*) AS respondents,
       round(100.0 * count(*) FILTER (sat_transport IN ('大いに満足', '満足')) / count(*), 1) AS satisfied_pct,
       round(100.0 * count(*) FILTER (sat_transport IN ('不満', '大いに不満')) / count(*), 1) AS dissatisfied_pct,
       round(avg(recommend), 2) AS avg_recommend
FROM tourism, unnest(string_split(transport_in, '｜')) AS x(transport)
WHERE home_pref <> '富山県' AND sat_transport IN ('大いに満足', '満足', '普通', '不満', '大いに不満')
GROUP BY x.transport
HAVING count(*) >= 30
ORDER BY dissatisfied_pct DESC, x.transport
```
:::

## 富山市の地区ごとの人口と高齢化 {#toyama-city-districts}

富山市のどの地区で、人口が減り、高齢化が進んでいるかが分かります。

```sql
SELECT * FROM 'https://d1jajvrii7b5lv.cloudfront.net/data/gold_toyama_city_districts.parquet';
```

| 列 | 意味 |
| --- | --- |
| `year` | 年（3 月時点） |
| `district` | 地区 |
| `population` | 人口 |
| `age_0_14_pct` | 15 歳未満の割合（%） |
| `age_65_over_pct` | 65 歳以上の割合（%） |
| `change_from_last_year` | 前の年からの増減（人）。最初の年は空 |

- 割合は、年齢が公開されている町丁だけで計算した。人数の少ない町丁は、年齢が伏せられている
- すべての町丁で年齢が伏せられている地区の割合は、空になる

::: details 作り方の SQL
```sql
SELECT year, district, sum(total)::INTEGER AS population,
       round(100.0 * sum(total) FILTER (age < 15) / nullif(sum(total) FILTER (age IS NOT NULL), 0), 1) AS age_0_14_pct,
       round(100.0 * sum(total) FILTER (age >= 65) / nullif(sum(total) FILTER (age IS NOT NULL), 0), 1) AS age_65_over_pct,
       (sum(total) - lag(sum(total)) OVER (PARTITION BY district ORDER BY year))::INTEGER AS change_from_last_year
FROM population
GROUP BY year, district
ORDER BY year DESC, age_65_over_pct DESC NULLS LAST, district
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
