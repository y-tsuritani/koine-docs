# 手元の DuckDB で使う

同じデータを、自分のパソコンで回数の制限なく分析できます。

1. [DuckDB をインストール](https://duckdb.org/install/)します（無料）。
2. ターミナルで `duckdb` と打って起動します。
3. 下の SQL を貼ると、アプリと同じ表の名前で使えます。

```sql
CREATE OR REPLACE VIEW stations AS SELECT * FROM read_parquet('https://d1jajvrii7b5lv.cloudfront.net/data/stations.parquet');
CREATE OR REPLACE VIEW water AS SELECT * FROM read_parquet(['https://d1jajvrii7b5lv.cloudfront.net/data/water_2024.parquet', 'https://d1jajvrii7b5lv.cloudfront.net/data/water_2025.parquet', 'https://d1jajvrii7b5lv.cloudfront.net/data/water_2026.parquet']);
CREATE OR REPLACE VIEW rain AS SELECT * FROM read_parquet(['https://d1jajvrii7b5lv.cloudfront.net/data/rain_2024.parquet', 'https://d1jajvrii7b5lv.cloudfront.net/data/rain_2025.parquet', 'https://d1jajvrii7b5lv.cloudfront.net/data/rain_2026.parquet']);
CREATE OR REPLACE VIEW dam AS SELECT * FROM read_parquet(['https://d1jajvrii7b5lv.cloudfront.net/data/dam_2024.parquet', 'https://d1jajvrii7b5lv.cloudfront.net/data/dam_2025.parquet', 'https://d1jajvrii7b5lv.cloudfront.net/data/dam_2026.parquet']);
CREATE OR REPLACE VIEW tourism AS SELECT * FROM read_parquet('https://d1jajvrii7b5lv.cloudfront.net/data/tourism.parquet');
CREATE OR REPLACE VIEW theft AS SELECT * FROM read_parquet('https://d1jajvrii7b5lv.cloudfront.net/data/theft.parquet');
CREATE OR REPLACE VIEW food_permits AS SELECT * FROM read_parquet('https://d1jajvrii7b5lv.cloudfront.net/data/food_permits.parquet');
CREATE OR REPLACE VIEW population AS SELECT * FROM read_parquet('https://d1jajvrii7b5lv.cloudfront.net/data/population.parquet');
CREATE OR REPLACE VIEW municipalities AS SELECT * FROM read_parquet('https://d1jajvrii7b5lv.cloudfront.net/data/municipalities.parquet');
CREATE OR REPLACE VIEW foreign_residents AS SELECT * FROM read_parquet('https://d1jajvrii7b5lv.cloudfront.net/data/foreign_residents.parquet');
```

アプリの左のメニューの「手元の DuckDB」からも、同じ SQL をコピーできます。年が変わってファイルが増えたときは、アプリの SQL のほうが新しくなります。

## 試す

```sql
SELECT count(*) AS 件数, min(observed_at) AS 最初, max(observed_at) AS 最後 FROM water;
```

何度も使うときは、ファイルを手元に保存してから読むと速くなります。
