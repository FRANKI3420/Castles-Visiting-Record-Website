/* ページ設定とマスタデータのみ。共通処理は collection-core.js。 */
const STORAGE_KEY = "storedData5";
const csvFileName = 'data/goshoin.csv';
const DOWNLOAD_NAME = 'goshoin.csv';
const LABEL = '空港';
const ICON_DEFAULT = 'img/kuukou.png';
const ICON_DONE = 'img/hono.png';
const BADGE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>';
const LIST_TITLE = '未取得の御翔印一覧';
const DELETE_TITLE = '削除する御翔印の選択';
const ITEM_NAME = '御翔印';
const HEADER_CLASS = 'goshouin-header';
const ITEM_CLASS = 'goshouin-item';
const CHECK_PREFIX = 'goshouin';

const CASTLE_MASTER = {
    "1": "伊丹空港", "2": "羽田空港", "3": "那覇空港", "4": "新千歳空港", "5": "新潟空港", "6": "中部国際空港", "7": "福岡空港", "8": "松山空港", "9": "小松空港", "10": "出雲空港", "11": "青森空港", "12": "花巻空港", "13": "但馬空港", "14": "徳島空港", "15": "熊本空港", "16": "大分空港", "17": "長崎空港", "18": "鹿児島空港", "19": "函館空港", "20": "南紀白浜空港", "21": "関西国際空港", "22": "岡山空港", "23": "成田国際空港", "24": "宮崎空港", "25": "高知空港", "26": "高松空港", "27": "山口宇部空港", "28": "広島空港", "29": "秋田空港", "30": "釧路空港", "31": "仙台空港", "32": "札幌空港丘珠", "33": "女満別空港", "34": "北九州空港", "35": "三沢空港", "36": "山形空港", "37": "旭川空港", "38": "帯広空港", "39": "種子島空港", "40": "喜界空港", "41": "奄美空港", "42": "徳之島空港", "43": "与論空港", "44": "沖永良部空港", "45": "久米島空港", "46": "宮古空港", "47": "多良間空港", "48": "新石垣空港", "49": "与那国空港", "50": "隠岐空港", "51": "北大東空港", "52": "南大東空港", "53": "屋久島空港", "54": "奥尻空港", "55": "利尻空港"
};
