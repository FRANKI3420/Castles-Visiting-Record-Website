/* ページ設定とマスタデータのみ。共通処理は collection-core.js。 */
const STORAGE_KEY = "storedData6";
const csvFileName = 'data/medaru.csv';
const DOWNLOAD_NAME = 'catsle_medal.csv';
const LABEL = '城名';
const ICON_DEFAULT = 'img/medaru.png';
const ICON_DONE = 'img/get.jpeg';
const BADGE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="6"/><path d="M8.5 9L5 3h5l2 4 2-4h5l-3.5 6"/></svg>';
const LIST_TITLE = '未取得の城メダル一覧';
const DELETE_TITLE = '削除する記録の選択';
const ITEM_NAME = '城メダル';
const HEADER_CLASS = '';
const ITEM_CLASS = '';
const CHECK_PREFIX = 'stored6';

const CASTLE_MASTER = {
    "1": "五稜郭", "2": "弘前城", "3": "館山城", "4": "小田原城", "5": "上田城", "6": "松本城", "7": "浜松城", "8": "岡崎城", "9": "犬山城", "10": "小牧城", "11": "清洲城", "12": "名古屋城", "13": "岐阜城", "14": "墨俣城", "15": "大垣城", "16": "長浜城", "17": "彦根城", "18": "二条城", "19": "大阪城", "20": "和歌山城", "21": "姫路城", "22": "岡山城", "23": "福山城", "24": "広島城", "25": "松江城", "26": "岩国城", "27": "丸亀城", "28": "今治城", "29": "松山城", "30": "小倉城", "31": "佐賀城", "32": "唐津城", "33": "平戸城", "34": "島原城", "35": "熊本城", "36": "首里城"
};
