/* card-core.js
   城カード（100名城 / 続100名城）ページの共通処理。
   ページ側ファイル（castle-card-100.js / castle-card-zoku.js）は
   設定（STORAGE_KEY / csvFileName）と CASTLE_MASTER だけを持つ。
   parseCSV2 は続版の安全な実装に統一した。 */

// common.js が読めていない場合の保険（通常は common.js の showToast を使う）
if (typeof showToast === "undefined") { var showToast = function (m) { alert(m); }; }

document.addEventListener("DOMContentLoaded", function () {
    // 1. UI制御の初期化
    const toggleButton = document.getElementById("toggleButton");
    const sidebar = document.getElementById("sidebar");
    const mapzone = document.getElementById("mapzone");
    const content = document.getElementById("content");

    if (toggleButton) {
        toggleButton.addEventListener("click", function () {
            sidebar.classList.toggle("hidden");
            mapzone.classList.toggle("active");
            content.classList.toggle("expanded");
            toggleButton.textContent = sidebar.classList.contains("hidden") ? "＞" : "＜";
        });
    }

    // 2. イベントの設定
    const regionSelect = document.getElementById("region");
    if (regionSelect) {
        regionSelect.addEventListener("change", updateCastlePicker);
    }

    // 3. 初期データの読み込みと表示
    loadCSV(); // これにより allNumbers 等がセットされる
    displayStoredData();
    displayRecords();
});

function updateCastlePicker() {
    const regionSelect = document.getElementById("region");
    const citySelect = document.getElementById("catsle");
    const selectedcsv = "data/" + regionSelect.value;

    // 1. 保存済みデータを取得（除外用）
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const visitedNames = storedData.map(data => data.castleName.trim());

    citySelect.innerHTML = '<option value="">読み込み中...</option>';

    fetch(selectedcsv)
        .then(response => response.text())
        .then(csvData => {
            const castleLocations2 = parseCSV2(csvData); // CSV解析（※注：この関数内でoption追加をしないよう修正が必要）

            citySelect.innerHTML = '<option value="">未選択</option>';

            let count = 0;
            castleLocations2.forEach(castle => {
                const cName = castle.name.trim();

                // 💡 訪問済みリストに含まれていない場合のみ追加
                if (!visitedNames.includes(cName)) {
                    const option = document.createElement("option");
                    option.textContent = castle.name;
                    option.value = castle.name;
                    citySelect.appendChild(option);
                    count++;
                }
            });

            // 全て訪問済みだった場合
            if (count === 0 && castleLocations2.length > 0) {
                const option = document.createElement("option");
                option.textContent = "すべて訪問済みです！";
                option.disabled = true;
                citySelect.appendChild(option);
            }
        })
        .catch(error => {
            console.error('読み込みエラー:', error);
            citySelect.innerHTML = '<option value="">エラー発生</option>';
        });
}

// --- イベントの設定 ---

document.addEventListener("DOMContentLoaded", function () {
    const regionSelect = document.getElementById("region");

    // 💡 変更イベントに紐付け
    regionSelect.addEventListener("change", updateCastlePicker);

    // 💡 初期表示時にも実行（これで最初から除外される）
    updateCastlePicker();

    // 他の初期化処理
    if (typeof displayStoredData === "function") displayStoredData();
});

/**
 * 未訪問リストの表示/非表示を切り替える
 */
function toggleUnvisitedList() {
    const nameListDiv = document.getElementById("nameList");
    const btn = document.getElementById("btn-toggle-unvisited");
    if (!nameListDiv || !btn) return;

    // 中身が空（非表示状態）なら表示する
    if (nameListDiv.innerHTML === "") {
        getAllCastleIds(); // 既存の表示関数を呼び出す
        btn.textContent = "未取得のお城カードを隠す";
        btn.classList.add("active"); // 必要ならスタイル変更用
    } else {
        kakusu(); // 既存の非表示関数を呼び出す
        btn.textContent = "未取得のお城カードを表示";
        btn.classList.remove("active");
    }
}

/**
 * 削除リストの表示/非表示を切り替える
 */
function toggleDeleteList() {
    const recordListDiv = document.getElementById("recordList");
    const btn = document.getElementById("btn-toggle-delete");

    // ディスプレイ設定が none なら表示する
    if (recordListDiv.style.display === 'none') {
        getRcordList(); // 既存の表示関数を呼び出す
        // getRcordList内でstyle.display='block'されるのでここではテキスト変更のみ
        btn.textContent = "削除リストを閉じる";
    } else {
        kakusu3(); // 既存の非表示（style.display='none'）関数を呼び出す
        btn.textContent = "削除リストを表示";
    }
}

const castleMap = new Map();
const idMap = new Map();


let selectedDate;
let selectedCastleId;
// ページが読み込まれたときに保存されたデータを表示
document.addEventListener("DOMContentLoaded", function () { displayStoredData(); });

document.getElementById("region").addEventListener("change", function () {
    const selectedcsv = "data/" + this.value;
    const citySelect = document.getElementById("catsle");

    // 1. まずプルダウンをクリアして「読み込み中」にする
    citySelect.innerHTML = "<option>読み込み中...</option>";

    fetch(selectedcsv)
        .then(response => response.text())
        .then(csvData => {
            const castleLocations2 = parseCSV2(csvData); // CSV解析

            // 2. 地図の更新
            hideMarkers();
            initMap(castleLocations2);

            // 3. 保存済みデータを取得（除外用）
            const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
            const visitedNames = storedData.map(data => data.castleName); // 名前で比較する場合

            // 4. プルダウンの生成
            citySelect.innerHTML = '<option value="">未選択</option>'; // 初期化

            castleLocations2.forEach(function (castle) {
                // 💡 すでに訪問済みリスト（visitedNames）に入っていない城だけを追加
                if (!visitedNames.includes(castle.name)) {
                    const option = document.createElement("option");
                    option.textContent = castle.name;
                    option.value = castle.name;
                    citySelect.appendChild(option);
                }
            });

            // 全部訪問済みだった場合の処理
            if (citySelect.options.length === 1) {
                const option = document.createElement("option");
                option.textContent = "この弾はすべて訪問済みです！";
                option.disabled = true;
                citySelect.appendChild(option);
            }
        })
        .catch(error => {
            console.error('ファイルの読み込みエラー:', error);
            citySelect.innerHTML = "<option>エラーが発生しました</option>";
        });
});

function hideMarkers() {
    markers.forEach(marker => {
        map.removeLayer(marker); // マーカーを地図から削除
    });
    markers = [];
}

function parseCSV(csv) {
    const lines = csv.split('\n');
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line) {
            const parts = line.split(',');
            const name = parts[1];
            const latitude = parseFloat(parts[2]);
            const longitude = parseFloat(parts[3]);
            data.push({ name, location: [latitude, longitude] });

            castleMap.set(name, parts[0]);
            idMap.set(parts[0], name);
        }
    }
    return data;
}

function parseCSV2(csv) {
    if (!csv) return [];
    const lines = csv.split('\n');
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line) {
            const parts = line.split(',');
            // parts[1] や parts[2] が存在するかチェック
            if (parts.length >= 4 && parts[1]) {
                const name = parts[1].trim();
                const latitude = parseFloat(parts[2]);
                const longitude = parseFloat(parts[3]);

                if (name) {
                    data.push({ name, location: [latitude, longitude] });
                    castleMap.set(name, parts[0].trim());
                }
            }
        }
    }
    return data;
}


async function saveData() {
    const selectedCastle = document.getElementById("catsle").value;

    if (selectedCastle.trim() === '') {
        showToast('城名が入力されていません。', { type: 'error' });
        return;
    }

    const id = castleMap.get(selectedCastle);

    const beforeSave = localStorage.getItem(STORAGE_KEY);
    // ローカルストレージから既存のデータを取得
    let storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // 重複チェック
    const existingIndex = storedData.findIndex(data => data.castleId === id);
    if (existingIndex !== -1) {
        const confirmOverwrite = await CastleUI.confirm("この城名はすでに保存されています。上書きしますか？", { okLabel: "上書きする" });
        if (!confirmOverwrite) return;
        storedData.splice(existingIndex, 1);
    }

    storedData.push({
        castleId: id,
        castleName: selectedCastle,
        date: selectedDate || new Date().toISOString().split('T')[0]
    });

    // 地図の移動と色変更
    const castle = castleLocations.find(c => c.name === selectedCastle);
    if (castle) {
        map.setView(castle.location, 9);
        markerChangeColor(selectedCastle);
    }

    // ローカルストレージに保存
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedData));

    updateCastlePicker(); // プルダウンから今保存した城を消す
    displayStoredData();  // 取得済みリスト（🏯 取得率など）を更新
    displayRecords();     // 削除用リストなどを更新

    showToast("データが保存されました", {
        actionLabel: "元に戻す",
        onAction: function () {
            if (beforeSave === null) localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, beforeSave);
            displayStoredData();
            displayRecords();
            if (window.CastleShared) CastleShared.refresh();
        }
    });
    console.log("データが保存されました:", storedData);
}
async function displayStoredData() {
    // 1. ローカルストレージから取得済みデータを取得 (STORAGE_KEY)
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    storedData.sort((a, b) => a.castleId - b.castleId);
    const cardCount = storedData.length;

    // 2. CSVファイルから全件数を取得
    let totalCount = 0;
    try {
        const response = await fetch('data/catsle_card.csv');
        const csvText = await response.text();
        const lines = csvText.trim().split('\n');
        // ヘッダー行を除いた行数が全件数
        totalCount = lines.length - 1;
    } catch (error) {
        console.error("CSV読み込みエラー:", error);
        totalCount = 100; // エラー時のフォールバック
    }

    // 3. 取得率の計算
    const completionRate = totalCount > 0 ? Math.round((cardCount / totalCount) * 100) : 0;

    // 4. HTMLの構築
    const savedDataDiv = document.getElementById("savedData");
    savedDataDiv.innerHTML = "";

    const statsHtml = `
    <div class="card-stats-wrapper">
        <div class="card-badge">
            <div class="badge-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21v-9H2.8V8.2h2.7V5.6h2.9v2.6h2.4V5.6h2.4v2.6h2.4V5.6h2.9v2.6h2.7V12H20v9"/><path d="M10 21v-3.6a2 2 0 0 1 4 0V21"/></svg></div>
            <div class="badge-text">
                <span class="badge-label">CARD COLLECTION</span>
                <span class="badge-number"><strong>${cardCount}</strong> / ${totalCount} <small>枚</small></span>
            </div>
        </div>
        <div class="card-status-msg">
            現在の取得率: <strong>${completionRate}%</strong>
            ${completionRate === 100 ? '<span style="color: #d32f2f; font-weight: bold;"> コンプリート！</span>' : ''}
        </div>
    </div>
    `;

    savedDataDiv.innerHTML = statsHtml;
    if (storedData.length === 0) {
        savedDataDiv.innerHTML += '<div class="empty-state">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21v-9H2.8V8.2h2.7V5.6h2.9v2.6h2.4V5.6h2.4v2.6h2.4V5.6h2.9v2.6h2.7V12H20v9"/><path d="M10 21v-3.6a2 2 0 0 1 4 0V21"/></svg>' +
            '<p>まだ記録がありません</p><p>右下の「記録する」から最初の1件を登録してみてください</p></div>';
    }

    // 5. 取得済みリストの表示
    storedData.forEach(function (data) {
        savedDataDiv.innerHTML += `
        <div class="castle-item">
            <span class="id-badge">${data.castleId}</span>
            <div class="castle-info">
                <a href="#" class="castle-link">${data.castleName}</a>
            </div>
        </div>`;
    });

    // castle-link クラスを持つすべての要素にイベントリスナーを追加する
    const castleLinks = document.querySelectorAll('.castle-link');
    castleLinks.forEach(link => {
        link.addEventListener('click', function (event) {
            // クリックされた城の名前を取得する
            event.preventDefault();

            const castleName = this.textContent;
            console.log('クリックされた城名:', castleName);
            moveToCastleLocation(castleName, 10);
            // スムーズスクロール
            const mapElement = document.getElementById('map');
            if (mapElement) {
                mapElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });

    // 未取得の地域別一覧を最新の記録で再描画
    if (window.CastleShared) CastleShared.refresh();
}



// クリックされた城名の位置に地図を移動する関数
function moveToCastleLocation(clickedCastleName) {
    // castleLocationsから対応する城の位置情報を取得
    console.log(clickedCastleName);
    const castle = castleLocations.find(castle => castle.name === clickedCastleName);
    if (castle) {

        map.setView(castle.location); // 地図の中心をクリックされた城の位置に移動
        // マーカーを作成して地図に追加し、ポップアップをバインド
        const marker = L.marker(castle.location).addTo(map).bindPopup(castle.name);
        marker.openPopup();

        // 3秒後にポップアップを閉じる
        setTimeout(() => {
            marker.closePopup();
            map.removeLayer(marker);

        }, 3000);
    } else {
        showToast(`${clickedCastleName} の位置情報が見つかりませんでした。`, { type: 'error' });
    }
}

// CSV形式に変換する関数
function convertToCSV(dataArray) {
    const csvArray = [];
    // ヘッダーを追加
    csvArray.push(['城ID', '城名']);
    // データを追加
    dataArray.forEach(function (data) {
        csvArray.push([data.castleId, data.castleName]);
    });
    // CSV形式の文字列に変換して返す
    return csvArray.map(row => row.join(',')).join('\n');
}

async function outputCSV() {
    const confirmation = await CastleUI.confirm('csv形式でデータを出力しますか', { okLabel: '出力する' });
    if (confirmation) {


        // ローカルストレージからデータを取得
        const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

        // データをCSV形式に変換
        const csvData = convertToCSV(storedData);

        // CSVデータをUTF-8形式で保存
        const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvData], { type: 'text/csv;charset=utf-8;' });

        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', 'catsle_card.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

function getAllNumber(csvFileName) {
    const lines = csvFileName.split('\n'); // 改行で分割して各行を取得
    const allNumbers = []; // データを格納する配列

    // 各行を処理してデータを取得
    for (let i = 1; i < lines.length; i++) { // 最初の行はヘッダーなのでスキップする
        const line = lines[i].trim(); // 前後の空白を削除
        // console.log(line);
        if (line) { // 空行でない場合のみ処理する
            const parts = line.split(','); // カンマで区切って各要素を取得
            // allNumbers.push(parseInt(parts[0], 10));
            allNumbers.push(parts[0]);
        }
    }
    return allNumbers;
}

parsedData = []

function inputCSV() {
    const fileInput = document.getElementById('csvInput');
    const file = fileInput.files[0];

    if (!file) {
        showToast('CSVファイルを選択してください。', { type: 'error' });
        return;
    }

    const reader = new FileReader();
    reader.onload = function (event) {
        const csvContent = event.target.result;
        parsedData = parseInputCSV(csvContent);
        displayData(parsedData);
    };
    reader.onerror = function () {
        showToast('ファイルを読み込む際にエラーが発生しました。', { type: 'error' });
    };
    reader.readAsText(file, 'UTF-8');
    // ファイルが選ばれた後にボタンを表示
    document.getElementById('loadButton').style.display = 'inline';
}

function parseInputCSV(data) {
    const rows = data.split('\n');
    // ヘッダーをスキップして、データ部分のみ処理
    return rows.slice(1).map(row => {
        const cells = row.split(',').map(cell => cell.trim());
        // console.log(cells);
        return {
            id: cells[0], // 城ID
            name: cells[1] // 城名
        };
    });
}

function displayData(data) {
    const output = document.getElementById('output');
    output.textContent = "読み込んだデータ\n"
    // カスタムフォーマットで出力
    const formattedData = data.map(item => `${item.id}, 城名: ${item.name}`).join('\n');
    output.textContent += formattedData;
}

function addData() {
    // 追加データを表示する処理
    const addedCount = parsedData.filter(item =>
        !(JSON.parse(localStorage.getItem(STORAGE_KEY)) || []).some(existingItem => existingItem.castleName === item.name)
    ).length;
    showToast(addedCount > 0 ? `データを${addedCount}件追加しました。` : "追加するデータがありませんでした。");

    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // 新しいデータを追加（重複しないデータのみ）
    parsedData.forEach(item => {
        // IDがすでにstoredDataに存在しない場合のみ追加
        if (!storedData.some(existingItem => existingItem.castleName === item.name)) {
            console.log("追加するデータ");
            console.log(item.id);
            console.log(item.name);
            // storedData.push(item);
            storedData.push({ castleId: item.id, castleName: item.name });

        }
    });

    // 新しいデータを再びローカルストレージに保存
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedData));

    displayRecords(); // 更新後の記録を再表示
    displayStoredData();
    getAllCastleIds();
    // ページをリロードする
    location.reload();

}

function getAllCastleIds() {
    // ローカルストレージからデータを取得（城カード用 STORAGE_KEY）
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const castleIds = storedData.map(data => data.castleId);

    // 全IDリスト（allNumbers）から未登録分を抽出
    const unregisteredNumbers = allNumbers.filter(number => !castleIds.includes(number));

    const nameListDiv = document.getElementById("nameList");
    if (!nameListDiv) return;

    // HTML組み立て開始
    let html = `
        <div class="list-header card-header">
            <h3>未取得の城カード一覧</h3>
            <div class="progress-info">
                <p>全 ${allNumbers.length} 枚中</p>
                <p class="remaining-count">残り <span>${unregisteredNumbers.length}</span> 枚</p>
            </div>
        </div>
        <div class="castle-grid">`; // 共通のグリッドクラスを使用

    unregisteredNumbers.forEach(number => {
        const name = getCatsleName(String(number));
        if (name) {
            html += `
                <div class="castle-item unvisited card-item">
                    <span class="id-badge">${number}</span>
                    <a href="#" class="castle-link2">${name}</a>
                </div>`;
        }
    });

    html += `</div>`;
    nameListDiv.innerHTML = html;

    // イベントリスナーの追加
    const castleLinks2 = document.querySelectorAll('.castle-link2');
    castleLinks2.forEach(link => {
        link.addEventListener('click', function (event) {
            event.preventDefault();
            const castleName = this.textContent;

            // 地図の移動
            moveToCastleLocation(castleName, 10);

            // スムーズスクロール
            const mapElement = document.getElementById('map');
            if (mapElement) {
                mapElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });
}


function kakusu() {
    const nameListDiv = document.getElementById("nameList");
    if (nameListDiv) nameListDiv.innerHTML = null;
}
function kakusu2() {
    const nameListDiv = document.getElementById("savedData");
    nameListDiv.innerHTML = null;
}
function kakusu3() {
    const nameListDiv = document.getElementById("recordList");
    document.getElementById('recordList').style.display = 'none';
    nameListDiv.innerHTML = null;
}


async function reset() {
    const snapshot = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const confirmation = await CastleUI.confirm('保存されたデータをすべてリセットします。よろしいですか？', { okLabel: 'リセットする', danger: true });
    if (confirmation) {
        localStorage.removeItem(STORAGE_KEY); // 特定のキーに関連付けられたデータを削除
        // リセット完了をトーストで知らせ、元に戻すこともできる
        showToast('データがリセットされました。', {
            actionLabel: '元に戻す',
            onAction: function () {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
                markers = [];
                loadCSV();
                displayStoredData();
                displayRecords();
            }
        });
    }
    markers = [];
    loadCSV();
    kakusu();
    displayStoredData();
    displayRecords();
}

castleLocations = [];
allNumbers = [];

// ファイル読み込み処理を実行する関数
function loadCSV() {
    fetch(csvFileName) // 指定したファイル名でファイルを取得
        .then(response => response.text()) // テキストデータとして取得
        .then(csvData => {
            castleLocations = parseCSV(csvData); // CSVデータを解析して配列に変換
            allNumbers = getAllNumber(csvData);
            initMap(castleLocations); // 地図を初期化する関数を呼び出す

        })
        .catch(error => console.error('ファイルの読み込みエラー:', error));
}

// ページ読み込み時にファイルを読み込む
window.onload = function () {
    loadCSV();
    displayRecords();
};


// マーカーを格納する配列
markers = [];

const map = L.map('map').setView([35.6895, 139.6917], 7); // 初期表示は東京を中心に設定

function initMap(castleLocations) {
    // 地図タイルレイヤーを追加(OpenStreetMapを使用)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    const catsleIcon = L.icon({
        iconUrl: 'img/siro.png', // 赤いアイコンのURL
        iconSize: [25, 41], // アイコンのサイズ
        iconAnchor: [12, 41], // アイコンのアンカーポイント
        popupAnchor: [1, -34] // ポップアップのアンカーポイント
    });

    const redMarkerIcon = L.icon({
        iconUrl: 'img/hono.png', // 赤いアイコンのURL
        iconSize: [25, 41], // アイコンのサイズ
        iconAnchor: [12, 41], // アイコンのアンカーポイント
        popupAnchor: [1, -34] // ポップアップのアンカーポイント
    });

    // ローカルストレージから城名のリストを取得
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // 城のマーカーを地図上に表示
    castleLocations.forEach(castle => {
        // すでに同じマーカーが登録されているかどうかを確認
        if (!markers.some(marker => marker.getLatLng().equals(castle.location))) {

            // 城名に応じて適切なアイコンを選択
            const castleIcon = storedData.some(data => data.castleName === castle.name) ? redMarkerIcon : catsleIcon;
            // マーカーを作成して地図に追加
            const marker = L.marker(castle.location, { icon: castleIcon }).addTo(map).bindPopup(castle.name);
            markers.push(marker);
        }
    });
}

function markerChangeColor(targetCastleName) {
    // 赤いマーカーアイコン
    const redMarkerIcon = L.icon({
        iconUrl: 'img/hono.png', // 赤いアイコンのURL
        iconSize: [25, 41], // アイコンのサイズ
        iconAnchor: [12, 41], // アイコンのアンカーポイントdd
        popupAnchor: [1, -34] // ポップアップのアンカーポイント
    });
    // console.log(targetCastleName);
    // console.log(markers);
    markers.forEach(marker => {
        if (marker.getPopup().getContent() === targetCastleName) {
            marker.setIcon(redMarkerIcon);
        }
    });
}


// 現在地を取得して地図の中心に設定する関数
function setCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(position => {
            const { latitude, longitude } = position.coords;
            map.setView([latitude, longitude], 8); // 現在地を中心にしてズームレベルを15に設定
            const marker = L.marker([latitude, longitude]).addTo(map).bindPopup();

        }, error => {
            console.error('現在地の取得に失敗しました:', error);
        });
    } else {
        console.error('Geolocation API がサポートされていません');
    }
}
// ページ読み込み時に現在地を取得して地図の中心に設定
setCurrentLocation();


// ローカルストレージから記録を取得し、チェックボックスリストを表示する関数
function displayRecords() {
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const recordList = document.getElementById("recordList");
    recordList.innerHTML = ""; // リストを初期化

    storedData.forEach(record => {
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = record.castleName; // お城のIDなどをvalueとして設定
        recordList.appendChild(checkbox);

        const label = document.createElement("label");
        label.textContent = record.castleName;
        recordList.appendChild(label);

        recordList.appendChild(document.createElement("br"));
    });
}
function getRcordList() {
    const recordListDiv = document.getElementById("recordList");
    recordListDiv.style.display = 'block';
    recordListDiv.innerHTML = ""; // 初期化

    // 城カード用データ（STORAGE_KEY）を取得
    let storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // --- ID順（昇順）に並べ替え ---
    storedData.sort((a, b) => Number(a.castleId) - Number(b.castleId));

    // ヘッダーを追加（カード版用のクラス card-header を使用）
    let html = `
        <div class="list-header delete-header card-header">
            <h3>削除する城カードの選択</h3>
            <p>削除したいカードにチェックを入れてください</p>
        </div>
        <div class="castle-grid">`;

    storedData.forEach(record => {
        html += `
            <div class="castle-item delete-item card-item">
                <input type="checkbox" id="check-card-${record.castleId}" value="${record.castleName}" class="delete-checkbox">
                <label for="check-card-${record.castleId}" class="delete-label">
                    <span class="id-badge">${record.castleId}</span>
                    ${record.castleName}
                </label>
            </div>`;
    });

    html += `</div>`;

    // 削除ボタンの追加
    if (storedData.length > 0) {
        html += `
            <div class="delete-action-area">
                <button onclick="remove()" class="btn-execute-delete">
                    選択したカード記録を削除する
                </button>
            </div>`;
    } else {
        html += `<p style="text-align:center; padding:20px; color:#666;">取得済みのカードがありません。</p>`;
    }

    recordListDiv.innerHTML = html;
}

async function remove() {
    const checkboxes = Array.from(document.querySelectorAll("input[type='checkbox']:checked")); // 配列に変換
    if (checkboxes.length === 0) {
        showToast("削除する記録を選択してください。", { type: 'error' });
        return;
    }

    const confirmation = await CastleUI.confirm('選択された記録を削除しますか？', { okLabel: '削除する', danger: true });
    if (confirmation) {
        // ローカルストレージから既存データを取得
        const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

        // チェックボックスで選択された城名を取得
        const selectedValues = checkboxes.map(checkbox => checkbox.value);

        // 元に戻す用に、消す記録を取っておく
        const deleted = storedData.filter(record => selectedValues.includes(record.castleName));

        // 選択された城名を除外して新しいデータを作成
        const updatedData = storedData.filter(record => !selectedValues.includes(record.castleName));

        // ローカルストレージを更新
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedData));

        // マーカーの色を更新
        const castleIcon = L.icon({
            iconUrl: 'img/siro.png', // 赤いアイコンのURL
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34]
        });

        markers.forEach(marker => {
            const markerCastleName = marker.getPopup().getContent();
            if (selectedValues.includes(markerCastleName)) {
                marker.setIcon(castleIcon);
            }
        });

        // UIを更新
        displayRecords();
        displayStoredData();

        // 削除完了をトーストで知らせ、元に戻すこともできる
        showToast(`${deleted.length}件の記録を削除しました。`, {
            actionLabel: '元に戻す',
            onAction: function () {
                const current = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
                deleted.forEach(function (rec) {
                    if (!current.some(function (c) { return c.castleName === rec.castleName; })) current.push(rec);
                });
                localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
                deleted.forEach(function (rec) { markerChangeColor(rec.castleName); });
                displayRecords();
                displayStoredData();
            }
        });
    }
}



/**
 * IDから城名を取得
 */
function getCatsleName(castleID) {
    return CASTLE_MASTER[castleID] || "不明な城";
}

/**
 * 城名からIDを取得
 */
function getCastleID(selectedCastleValue) {
    // オブジェクトの「値」から「キー」を探す
    const entry = Object.entries(CASTLE_MASTER).find(([id, name]) => name === selectedCastleValue);
    return entry ? entry[0] : "不明な城";
}
