/* ページ設定とマスタデータのみ。共通処理は shop-core.js。 */
const STORAGE_KEY = "storedData8";
const CSV_FILE_NAME = 'data/tower.csv';
const OUTPUT_FILENAME = 'tower_medal.csv';
const ID_FIELD = 'towerId';
const NAME_FIELD = 'towerName';
const SELECT_ID = 'tower';
const ITEM_LABEL = 'タワーメダル';
const NAME_LABEL = 'タワー名';
const BADGE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="6"/><path d="M8.5 9L5 3h5l2 4 2-4h5l-3.5 6"/></svg>';
const BADGE_LABEL = 'TOWER COLLECTION';
const CSV_HEADER = ['タワーID', 'タワー名'];
const ICON_DEFAULT = 'img/medaru.png';
const ICON_DONE = 'img/get.jpeg';
const MAP_CENTER = [38.0, 137.0];
const MAP_ZOOM = 5;
const HAS_DATE = false;
const REGION_MAP = null;

const MASTER_LIST = {
    "1": "JRタワー", "2": "さっぽろテレビ塔", "3": "五稜郭タワー", "4": "マリオス", "5": "銚子ポートタワー",
    "6": "千葉ポートタワー", "7": "東京タワー", "8": "東京スカイツリー", "9": "クロスランドタワー", "10": "東尋坊タワー",
    "11": "東山スカイタワー", "12": "中部電力 MIRAI TOWER", "13": "京都タワー", "14": "あべのハルカス", "15": "通天閣",
    "16": "コスモタワー", "17": "夢みなとタワー", "18": "ゴールドタワー", "19": "海峡ゆめタワー", "20": "福岡タワー",
    "21": "別府タワー", "22": "古宇利オーシャンタワー"
};
