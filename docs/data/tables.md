# 表と列

10 分ごとの観測値の表が 3 つと、観測所の表が 1 つあります。時刻は日本時間で、値がないところは `NULL` です。

## water（川の水位）

| 列 | 型 | 意味 |
| --- | --- | --- |
| `station_id` | INTEGER | 観測所の番号（水位の中での番号） |
| `observed_at` | TIMESTAMP | 観測の時刻 |
| `level_m` | DOUBLE | 水位（m） |
| `is_missing` | BOOLEAN | 値が欠けている |
| `is_out_of_range` | BOOLEAN | ありえない値として除いた |

## rain（雨量）

| 列 | 型 | 意味 |
| --- | --- | --- |
| `station_id` | INTEGER | 観測所の番号（雨量の中での番号） |
| `observed_at` | TIMESTAMP | 観測の時刻 |
| `rain_10min_mm` | DOUBLE | 10 分間の雨量（mm）。合計にはこれを使う |
| `rain_hour_mm` | DOUBLE | 1 時間の雨量（mm）。値がないことが多い |
| `rain_total_mm` | DOUBLE | 降り始めからの累加雨量（mm）。合計しない |
| `is_missing` | BOOLEAN | 値が欠けている |
| `is_out_of_range` | BOOLEAN | ありえない値として除いた |

## dam（ダム）

| 列 | 型 | 意味 |
| --- | --- | --- |
| `station_id` | INTEGER | ダムの番号（ダムの中での番号） |
| `observed_at` | TIMESTAMP | 観測の時刻 |
| `level_m` | DOUBLE | 貯水位（m） |
| `inflow_m3s` | DOUBLE | 流入量（m³/s） |
| `outflow_m3s` | DOUBLE | 放流量（m³/s） |
| `is_missing` | BOOLEAN | 値が欠けている |
| `is_out_of_range` | BOOLEAN | ありえない値として除いた |

## stations（観測所）

| 列 | 型 | 意味 |
| --- | --- | --- |
| `dataset` | VARCHAR | 種類。`water`、`rain`、`dam` のどれか |
| `station_id` | INTEGER | 観測所の番号。**種類ごとに別の番号** |
| `name` | VARCHAR | 名前 |
| `lat`、`lon` | DOUBLE | 緯度、経度 |
| `note` | VARCHAR | 公開元の注記（冬季の閉局など） |
| `standby_m` | DOUBLE | 水防団待機水位（m） |
| `caution_m` | DOUBLE | 氾濫注意水位（m） |
| `evacuate_m` | DOUBLE | 避難判断水位（m） |
| `danger_m` | DOUBLE | 氾濫危険水位（m） |

観測値の表とつなぐときは、`station_id` だけでなく `dataset` も条件に入れてください。

## 出典

[富山データ連携基盤](https://ckan.tdcp.pref.toyama.jp/)の「県・河川水位データ」「県・降水量データ」「ダム諸量データ」を加工して作成。Koine は「富山データ連携基盤」の各データおよび各種機能を使用していますが、サービスの内容は富山県によって保証されたものではありません。
