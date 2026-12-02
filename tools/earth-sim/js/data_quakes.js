// Historical earthquakes for the disaster simulation (reference values based on
// published JMA / USGS figures). maxShindo uses the JMA scale ("5-" = 5弱, "5+" = 5強,
// "6-" = 6弱, "6+" = 6強). World events have maxShindo = "" (not officially measured).
window.ES_QUAKES = [
  { name: "1923年 関東地震（関東大震災）", year: 1923, lat: 35.33, lon: 139.13, depthKm: 23, M: 7.9, maxShindo: "7" },
  { name: "1944年 東南海地震", year: 1944, lat: 33.8, lon: 136.6, depthKm: 40, M: 7.9, maxShindo: "6" },
  { name: "1946年 南海地震", year: 1946, lat: 33.0, lon: 135.7, depthKm: 30, M: 8.0, maxShindo: "5" },
  { name: "1968年 十勝沖地震", year: 1968, lat: 40.73, lon: 143.58, depthKm: 35, M: 7.9, maxShindo: "5" },
  { name: "1978年 宮城県沖地震", year: 1978, lat: 38.15, lon: 142.17, depthKm: 40, M: 7.4, maxShindo: "5" },
  { name: "1983年 日本海中部地震", year: 1983, lat: 40.36, lon: 139.08, depthKm: 14, M: 7.7, maxShindo: "5" },
  { name: "1993年 北海道南西沖地震", year: 1993, lat: 42.78, lon: 139.4, depthKm: 35, M: 7.8, maxShindo: "5" },
  { name: "1995年 兵庫県南部地震（阪神・淡路大震災）", year: 1995, lat: 34.6, lon: 135.07, depthKm: 16, M: 7.2, maxShindo: "7" },
  { name: "2000年 鳥取県西部地震", year: 2000, lat: 35.27, lon: 133.35, depthKm: 9, M: 7.3, maxShindo: "6+" },
  { name: "2004年 新潟県中越地震", year: 2004, lat: 37.29, lon: 138.87, depthKm: 13, M: 6.8, maxShindo: "7" },
  { name: "2007年 新潟県中越沖地震", year: 2007, lat: 37.54, lon: 138.61, depthKm: 17, M: 6.8, maxShindo: "6+" },
  { name: "2008年 岩手・宮城内陸地震", year: 2008, lat: 39.03, lon: 140.88, depthKm: 8, M: 7.2, maxShindo: "6+" },
  { name: "2011年 東北地方太平洋沖地震（東日本大震災）", year: 2011, lat: 38.3, lon: 142.37, depthKm: 24, M: 9.0, maxShindo: "7" },
  { name: "2016年 熊本地震（本震）", year: 2016, lat: 32.75, lon: 130.76, depthKm: 12, M: 7.3, maxShindo: "7" },
  { name: "2018年 北海道胆振東部地震", year: 2018, lat: 42.69, lon: 141.93, depthKm: 37, M: 6.7, maxShindo: "7" },
  { name: "2024年 能登半島地震", year: 2024, lat: 37.5, lon: 137.27, depthKm: 16, M: 7.6, maxShindo: "7" },
  { name: "1960年 チリ地震（世界最大）", year: 1960, lat: -38.14, lon: -73.41, depthKm: 25, M: 9.5, maxShindo: "" },
  { name: "1964年 アラスカ地震", year: 1964, lat: 60.91, lon: -147.34, depthKm: 25, M: 9.2, maxShindo: "" },
  { name: "2004年 スマトラ島沖地震", year: 2004, lat: 3.3, lon: 95.98, depthKm: 30, M: 9.1, maxShindo: "" },
  { name: "2010年 チリ地震（マウレ）", year: 2010, lat: -36.12, lon: -72.9, depthKm: 23, M: 8.8, maxShindo: "" },
  { name: "1906年 サンフランシスコ地震", year: 1906, lat: 37.75, lon: -122.55, depthKm: 8, M: 7.9, maxShindo: "" },
  { name: "2008年 四川大地震", year: 2008, lat: 31.0, lon: 103.4, depthKm: 19, M: 7.9, maxShindo: "" },
  { name: "2010年 ハイチ地震", year: 2010, lat: 18.44, lon: -72.57, depthKm: 13, M: 7.0, maxShindo: "" },
  { name: "2015年 ネパール地震", year: 2015, lat: 28.23, lon: 84.73, depthKm: 8, M: 7.8, maxShindo: "" }
];
