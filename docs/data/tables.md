# 表と列

10 分ごとの観測値の表が 3 つ、観測所の表が 1 つ、観光や防犯などの表が 6 つあります。時刻は日本時間で、値がないところは `NULL` です。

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

## tourism（観光アンケート）

1 行が 1 人の回答です。県内に住む人の回答も入っているので、観光客だけを見るときは `home_pref <> '富山県'` で絞ります。

| 列 | 型 | 意味 |
| --- | --- | --- |
| `answered_on` | DATE | 回答した日。訪れた日とは限らない |
| `answered_city` | VARCHAR | 回答した場所の市町村 |
| `stay_city` | VARCHAR | 県内 1 泊目の市町村 ※ |
| `home_pref` | VARCHAR | 住んでいる都道府県 |
| `gender`、`age_group`、`occupation`、`companion` | VARCHAR | 性別、年代、職業、同行者 |
| `nights_total`、`nights_toyama` | VARCHAR | 全行程の泊数、県内の泊数（「1泊」など） |
| `visits` | VARCHAR | 直近 5 年で何回目か |
| `revisit` | VARCHAR | また来たいか |
| `income` | VARCHAR | 世帯年収 |
| `transport_to`、`transport_in` | VARCHAR | 富山県に来た交通手段、県内の交通手段 ※ |
| `purposes` | VARCHAR | 訪問の目的 ※ |
| `info_digital`、`info_other` | VARCHAR | 参考にした情報源 ※ |
| `compared_prefs` | VARCHAR | 旅行先として比べた都道府県 ※ |
| `places`、`seafood` | VARCHAR | 訪れた場所、食べた海の幸 ※ |
| `spend_transport_yen`、`spend_food_yen`、`spend_lodging_yen`、`spend_shopping_yen`、`spend_activity_yen` | INTEGER | 1 人あたりの消費額（円）。金額の幅で答えたものを、幅の真ん中の額に直した目安 |
| `sat_transport`、`sat_food`、`sat_lodging`、`sat_shopping`、`sat_activity`、`sat_overall` | VARCHAR | 満足度。「大いに満足」から「大いに不満」までの 5 段階。`sat_transport` には「公共交通を利用していない」「その他」もある |
| `recommend` | INTEGER | おすすめ度（0〜10） |

※ 複数の答えを「｜」でつないだ文字列です。

## theft（窃盗の発生情報）

警察が認知した窃盗のうち、7 つの手口です。1 行が 1 件です。

| 列 | 型 | 意味 |
| --- | --- | --- |
| `year` | INTEGER | 警察が認知した年 |
| `method` | VARCHAR | 手口（「自転車盗」「車上ねらい」など） |
| `police_station` | VARCHAR | 警察署 |
| `city` | VARCHAR | 発生した市町村 |
| `occurred_on` | DATE | 発生した日。`year` より前の年のこともある |
| `hour` | INTEGER | 発生した時（0〜23） |
| `place`、`place_detail` | VARCHAR | 発生した場所の種類 |
| `locked` | VARCHAR | 施錠の状況。自動車盗とオートバイ盗は「キーあり」「キーなし」 |
| `victim_age`、`victim_job` | VARCHAR | 被害者の年代と職業。職業は自転車盗だけ |
| `cash_stolen`、`stolen_item` | VARCHAR | 現金の被害の有無、盗まれた物 |

## food_permits（食品営業の許可）

1 行が 1 つの許可です。富山市は市の所管なので、ほとんど入っていません。

| 列 | 型 | 意味 |
| --- | --- | --- |
| `city` | VARCHAR | 市町村 |
| `business` | VARCHAR | 業種（「飲食店営業」など） |
| `detail` | VARCHAR | 業種の詳細。空が多い |
| `first_permitted_on` | DATE | 最初に許可された日 |
| `permitted_from`、`permitted_until` | DATE | 許可の期間の始まりと終わり |

## population（富山市の人口）

各年の 3 月時点です。

| 列 | 型 | 意味 |
| --- | --- | --- |
| `year` | INTEGER | 年（2024、2025） |
| `district`、`town` | VARCHAR | 地区、町丁 |
| `age` | INTEGER | 年齢。101 は 101 歳以上。空の行は、人数が少なく年齢が伏せられた町丁の合計 |
| `male`、`female`、`total` | INTEGER | 男性、女性、合計の人数 |

## municipalities（市町村の指標）

1 行が 1 つの市町村です。

| 列 | 型 | 意味 |
| --- | --- | --- |
| `city` | VARCHAR | 市町村 |
| `population_ja` | INTEGER | 日本人の人口（2024 年 10 月 1 日） |
| `births`、`deaths`、`natural_change` | INTEGER | 出生、死亡、自然増減（2024 年） |
| `marriages`、`divorces` | INTEGER | 婚姻、離婚（2024 年） |
| `doctors`、`dentists`、`pharmacists` | INTEGER | その市町村で働く医師、歯科医師、薬剤師の人数（2024 年 12 月 31 日） |
| `foreigners` | INTEGER | 外国人住民の数（2026 年 1 月 1 日） |

## foreign_residents（外国人住民数の推移）

| 列 | 型 | 意味 |
| --- | --- | --- |
| `as_of` | DATE | 各年の 1 月 1 日（2013〜2026 年） |
| `city` | VARCHAR | 市町村 |
| `foreigners` | INTEGER | 外国人住民の数 |

## 載せていない項目

個人が推測されるおそれのある項目は、公開元にあっても載せていません。アンケートの自由記述、窃盗の町丁目と交番の名前、食品営業の屋号・住所・電話番号・許可番号です。

## 出典

[富山データ連携基盤](https://ckan.tdcp.pref.toyama.jp/)の「県・河川水位データ」「県・降水量データ」「ダム諸量データ」「富山県観光ウェブアンケートデータ」（とやま観光推進機構、クリエイティブ・コモンズ 表示）「犯罪発生情報（窃盗）」「食品製造・販売、飲食店、喫茶店一覧」「富山市人口データ」「人口動態統計」「医師・歯科医師・薬剤師統計」「富山県内における外国人住民数」を加工して作成。Koine は「富山データ連携基盤」の各データおよび各種機能を使用していますが、サービスの内容は富山県によって保証されたものではありません。
