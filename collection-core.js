/* collection-core.js
   御翔印 / 城メダルページの共通処理。
   ページ側ファイル（goshoin.js / castle-medal.js）は設定と CASTLE_MASTER だけを持つ。
   設定: STORAGE_KEY / csvFileName / DOWNLOAD_NAME / LABEL / ICON_DEFAULT / ICON_DONE /
         BADGE_ICON / LIST_TITLE / DELETE_TITLE / ITEM_NAME / HEADER_CLASS / ITEM_CLASS / CHECK_PREFIX */

// common.js が読めていない場合の保険（通常は common.js の showToast を使う）
if (typeof showToast === "undefined") { var showToast = function (m) { alert(m); }; }


document.addEventListener("DOMContentLoaded", function () {
    const toggleButton = document.getElementById("toggleButton");
    const sidebar = document.getElementById("sidebar");
    const mapzone = document.getElementById("mapzone");
    const content = document.getElementById("content");

    if (toggleButton && sidebar) {
        toggleButton.addEventListener("click", function () {
            sidebar.classList.toggle("hidden");
            if (mapzone) mapzone.classList.toggle("active");
            if (content) content.classList.toggle("expanded");

            // ボタンのテキストを切り替え
            if (sidebar.classList.contains("hidden")) {
                toggleButton.textContent = "＞";  // メニューが隠れているときは右向きの矢印
            } else {
                toggleButton.textContent = "＜";  // メニューが表示されているときは左向きの矢印
            }
        });
    }

    displayStoredData();

    // もし最初から「未訪問リスト」を表示させたいなら、ボタンの文字も変える
    const nameListDiv = document.getElementById("nameList");
    const unvisitedBtn = document.getElementById("btn-toggle-unvisited");
    if (nameListDiv && unvisitedBtn && nameListDiv.innerHTML !== "") {
        unvisitedBtn.textContent = "未訪問の御翔印を隠す";
    }
});


function updateCastlePicker() {
    const regionSelect = document.getElementById("region");
    const citySelect = document.getElementById("catsle");
    if (!citySelect) return;
    // 城メダルのように region セレクトがないページでは、ページのCSVをそのまま使う
    const selectedcsv = regionSelect ? "data/" + regionSelect.value : csvFileName;

    // console.log("--- デバッグ開始 ---");
    // console.log("選択されたCSV:", selectedcsv);

    fetch(selectedcsv)
        .then(response => response.text())
        .then(csvData => {
            const castleLocations2 = parseCSV2(csvData);

            // 💡 チェックポイント1: ローカルストレージの中身
            const rawData = localStorage.getItem(STORAGE_KEY); // ここを実際に使っているキーに変えてください
            const storedData = JSON.parse(rawData) || [];
            const visitedNames = storedData.map(data => data.castleName.trim());

            console.log("LocalStorageから取得した生の文字列:", rawData);
            console.log("訪問済みリスト(visitedNames):", visitedNames);

            citySelect.innerHTML = '<option value="">未選択</option>';

            castleLocations2.forEach(function (castle) {
                const cName = castle.name.trim();
                const isVisited = visitedNames.includes(cName);

                // 💡 チェックポイント2: 個別の比較ログ
                // 特定のお城（例: 志苔館）が消えない場合に特に有効
                if (cName.includes("志苔")) {
                    console.log(`比較テスト [${cName}] は訪問済みか？ ->`, isVisited);
                }

                if (!isVisited) {
                    const option = document.createElement("option");
                    option.textContent = castle.name;
                    option.value = castle.name;
                    citySelect.appendChild(option);
                }
            });

            // console.log("最終的なプルダウンの選択肢数:", citySelect.options.length - 1);
            // console.log("--- デバッグ終了 ---");
        });
}

// --- イベントの設定 ---

document.addEventListener("DOMContentLoaded", function () {
    const regionSelect = document.getElementById("region");

    // 💡 変更イベントに紐付け（region があるページだけ）
    if (regionSelect) {
        regionSelect.addEventListener("change", updateCastlePicker);
    }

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

    // 中身が空（非表示状態）なら表示する
    if (nameListDiv.innerHTML === "") {
        getAllCastleIds(); // 既存の表示関数を呼び出す
        btn.textContent = "未取得の御翔印を隠す";
        btn.classList.add("active"); // 必要ならスタイル変更用
    } else {
        kakusu(); // 既存の非表示関数を呼び出す
        btn.textContent = "未取得の御翔印を表示";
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
// （ページ側の設定constが初期化された後に呼ぶため DOMContentLoaded で実行）
document.addEventListener("DOMContentLoaded", function () { displayStoredData(); });


// 城リストを最新の状態（取得済みを除外）に更新する関数
function refreshCastleList() { updateCastlePicker(); }


document.addEventListener("DOMContentLoaded", function () {
    // 初期表示の実行
    refreshCastleList();
    displayStoredData();

    // もし弾選択(region)がある場合は、切り替え時にも動くようにする
    const regionElem = document.getElementById("region");
    if (regionElem) {
        regionElem.addEventListener("change", refreshCastleList);
    }
});

function hideMarkers() {
    markers.forEach(marker => {
        map.removeLayer(marker); // マーカーを地図から削除
    });
    markers = [];
}


// CSV形式のデータを配列に変換する関数
function parseCSV2(csv) {
    const lines = csv.split('\n'); // 改行で分割して各行を取得
    const data = []; // データを格納する配列
    const castleMap2 = new Map();

    // 各行を処理してデータを取得
    for (let i = 1; i < lines.length; i++) { // 最初の行はヘッダーなのでスキップする
        const line = lines[i].trim(); // 前後の空白を削除
        if (line) { // 空行でない場合のみ処理する
            const parts = line.split(','); // カンマで区切って各要素を取得
            const name = parts[1]; // 名称を取得
            const latitude = parseFloat(parts[2]); // 北緯を数値に変換
            const longitude = parseFloat(parts[3]); // 東経を数値に変換
            data.push({ name, location: [latitude, longitude] }); // データを配列に追加
            castleMap2.set(name, parts[0]);
            // idMap.set(parts[0], name);
        }
    }

    const catsleSelect = document.getElementById("catsle");

    // // castleMapの全ての名前をセレクトメニューに追加する
    // console.log(castleMap);
    // castleMap2.forEach((key, value) => {
    //     const option = document.createElement("option");
    //     option.textContent = value;
    //     option.value = value;
    //     console.log(key);
    //     console.log(value);
    //     catsleSelect.appendChild(option);
    // });


    return data;
}


async function saveData() {
    const selectedCastle = document.getElementById("catsle").value;
    // const selectedDate = document.getElementById("selectedDate").value;
    // 入力されているかをチェック
    // if (selectedCastle.trim() === '' || selectedDate.trim() === '') {
    if (selectedCastle.trim() === '') {
        // どちらかの入力が空の場合はエラーメッセージを表示するなどの処理を行う
        showToast(LABEL + 'が入力されていません。', { type: 'error' });
        return;
    }

    const id = castleMap.get(selectedCastle);

    console.log("id:", id);
    console.log("name:", selectedCastle);
    console.log("date:", selectedDate);


    const beforeSave = localStorage.getItem(STORAGE_KEY);
    // ローカルストレージから既存のデータを取得
    let storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // すでに同じ城IDが存在するか確認
    const existingIndex = storedData.findIndex(data => data.castleId === id);

    if (existingIndex !== -1) {
        // すでに存在する場合は確認メッセージを表示
        const confirmOverwrite = await CastleUI.confirm("この" + LABEL + "はすでに保存されています。上書きしますか？", { okLabel: "上書きする" });

        if (!confirmOverwrite) {
            return; // 上書きしない場合は処理を中止
        }

        // 上書きする場合は既存のデータを削除
        storedData.splice(existingIndex, 1);
    }

    storedData.push({ castleId: id, castleName: selectedCastle, date: selectedDate });

    const selectedCastleLocation = castleLocations.find(castle => castle.name === selectedCastle)?.location;
    if (selectedCastleLocation) {
        // 地図の中心を選択された城の位置に設定
        map.setView(selectedCastleLocation, 9); // 10はズームレベルの例です。適宜調整してください。
    }
    // マーカーの色を赤色に変更
    markerChangeColor(selectedCastle);

    // ローカルストレージに保存
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedData));
    refreshCastleList();

    displayStoredData();
    updateCastlePicker();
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
    displayRecords();

}

async function displayStoredData() {
    // 1. ローカルストレージから取得済みデータを取得 (storedData3)
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    storedData.sort((a, b) => a.castleId - b.castleId);
    const cardCount = storedData.length;

    // 2. CSVファイルから全件数を取得
    let totalCount = 0;
    try {
        const response = await fetch(csvFileName);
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
            <div class="badge-icon">${BADGE_ICON}</div>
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
            console.log('クリックされた空港:', castleName);
            moveToCastleLocation(castleName, 10);
            // ここにクリックされた空港を使用した任意の処理を追加する
            // スムーズスクロール
            const mapElement = document.getElementById('map');
            if (mapElement) {
                mapElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });
}

function displayStoredData2() {
    // ローカルストレージからデータを取得
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // 日付でソート
    storedData.sort((a, b) => new Date(a.date) - new Date(b.date));

    // HTMLに表示
    const savedDataDiv = document.getElementById("savedData");
    savedDataDiv.innerHTML = "";

    storedData.forEach(function (data) {
        // savedDataDiv.innerHTML += `<p>${data.castleId}, ${LABEL}: <a>${data.castleName}<\a>, 日付: ${data.date}</p>`;
        savedDataDiv.innerHTML += `<p>${data.castleId}, ${LABEL}: <a href="#"  class="castle-link">${data.castleName}</a>, 日付: ${data.date}</p>`;
    });
}

// クリックされた空港の位置に地図を移動する関数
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
    csvArray.push(['城ID', LABEL]);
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
        link.setAttribute('download', DOWNLOAD_NAME);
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
        console.log(line);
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
        console.log(cells);
        return {
            id: cells[0], // 城ID
            name: cells[1] // 空港
        };
    });
}

function displayData(data) {
    const output = document.getElementById('output');
    output.textContent = "読み込んだデータ\n"
    // カスタムフォーマットで出力
    const formattedData = data.map(item => `${item.id}, ${LABEL}: ${item.name}`).join('\n');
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
    // ページをリロードする
    location.reload();

}
function getAllCastleIds() {
    // ローカルストレージからデータを取得（御翔印用 STORAGE_KEY）
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const castleIds = storedData.map(data => data.castleId);

    // 未登録のIDを抽出
    const unregisteredNumbers = allNumbers.filter(number => !castleIds.includes(number));

    const nameListDiv = document.getElementById("nameList");

    // HTML組み立て（グリッドレイアウト適用）
    let html = `
        <div class="list-header ${HEADER_CLASS}">
            <h3>${LIST_TITLE}</h3>
            <div class="progress-info">
                <p>全 ${allNumbers.length} 枚中</p>
                <p class="remaining-count">残り <span>${unregisteredNumbers.length}</span> 枚</p>
            </div>
        </div>
        <div class="castle-grid">`;

    unregisteredNumbers.forEach(number => {
        const name = getCatsleName(String(number));
        if (name) {
            html += `
                <div class="castle-item unvisited ${ITEM_CLASS}">
                    <span class="id-badge">${number}</span>
                    <a href="#" class="castle-link2">${name}</a>
                </div>`;
        }
    });

    html += `</div>`;
    nameListDiv.innerHTML = html;

    // イベントリスナー
    const castleLinks2 = document.querySelectorAll('.castle-link2');
    castleLinks2.forEach(link => {
        link.addEventListener('click', function (event) {
            event.preventDefault();
            const airportName = this.textContent;
            console.log('クリックされた空港:', airportName);

            moveToCastleLocation(airportName, 10);

            // 地図へスムーズスクロール
            const mapElement = document.getElementById('map');
            if (mapElement) {
                mapElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });
}


function kakusu() {
    const nameListDiv = document.getElementById("nameList");
    nameListDiv.innerHTML = null;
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
                refreshCastleList();
                displayStoredData();
                displayRecords();
            }
        });
    }
    markers = [];
    loadCSV();
    kakusu();
    refreshCastleList();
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

// CSV形式のデータを配列に変換する関数
function parseCSV(csv) {
    const lines = csv.split('\n'); // 改行で分割して各行を取得
    const data = []; // データを格納する配列

    // 各行を処理してデータを取得
    for (let i = 1; i < lines.length; i++) { // 最初の行はヘッダーなのでスキップする
        const line = lines[i].trim(); // 前後の空白を削除
        if (line) { // 空行でない場合のみ処理する
            const parts = line.split(','); // カンマで区切って各要素を取得
            const name = parts[1]; // 名称を取得
            const latitude = parseFloat(parts[2]); // 北緯を数値に変換
            const longitude = parseFloat(parts[3]); // 東経を数値に変換
            data.push({ name, location: [latitude, longitude] }); // データを配列に追加
            castleMap.set(name, parts[0]);
            idMap.set(parts[0], name);
        }
    }

    const catsleSelect = document.getElementById("catsle");

    // castleMapの全ての名前をセレクトメニューに追加する
    // console.log(castleMap);
    // castleMap.forEach((key, value) => {
    //     const option = document.createElement("option");
    //     option.textContent = value;
    //     option.value = value;
    //     console.log(key);
    //     console.log(value);
    //     catsleSelect.appendChild(option);
    // });


    return data;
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
        iconUrl: ICON_DEFAULT, // 赤いアイコンのURL
        iconSize: [25, 41], // アイコンのサイズ
        iconAnchor: [12, 41], // アイコンのアンカーポイント
        popupAnchor: [1, -34] // ポップアップのアンカーポイント
    });

    const redMarkerIcon = L.icon({
        iconUrl: ICON_DONE, // 赤いアイコンのURL
        iconSize: [25, 41], // アイコンのサイズ
        iconAnchor: [12, 41], // アイコンのアンカーポイント
        popupAnchor: [1, -34] // ポップアップのアンカーポイント
    });

    // ローカルストレージから空港のリストを取得
    const storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // 城のマーカーを地図上に表示
    castleLocations.forEach(castle => {
        // すでに同じマーカーが登録されているかどうかを確認
        if (!markers.some(marker => marker.getLatLng().equals(castle.location))) {

            // 空港に応じて適切なアイコンを選択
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
        iconUrl: ICON_DONE, // 赤いアイコンのURL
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

    // 御翔印用データ（STORAGE_KEY）を取得
    let storedData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // --- ID順（昇順）に並べ替え ---
    storedData.sort((a, b) => Number(a.castleId) - Number(b.castleId));

    // ヘッダーを追加（御翔印用のクラス goshouin-header を使用）
    let html = `
        <div class="list-header delete-header ${HEADER_CLASS}">
            <h3>${DELETE_TITLE}</h3>
            <p>削除したい項目にチェックを入れてください</p>
        </div>
        <div class="castle-grid">`;

    storedData.forEach(record => {
        html += `
            <div class="castle-item delete-item ${ITEM_CLASS}">
                <input type="checkbox" id="check-${CHECK_PREFIX}-${record.castleId}" value="${record.castleName}" class="delete-checkbox">
                <label for="check-${CHECK_PREFIX}-${record.castleId}" class="delete-label">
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
                    選択した${ITEM_NAME}を削除する
                </button>
            </div>`;
    } else {
        html += `<p style="text-align:center; padding:20px; color:#666;">取得済みの${ITEM_NAME}がありません。</p>`;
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

        // チェックボックスで選択された空港を取得
        const selectedValues = checkboxes.map(checkbox => checkbox.value);

        // 元に戻す用に、消す記録を取っておく
        const deleted = storedData.filter(record => selectedValues.includes(record.castleName));

        // 選択された空港を除外して新しいデータを作成
        const updatedData = storedData.filter(record => !selectedValues.includes(record.castleName));

        // ローカルストレージを更新
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedData));

        // マーカーの色を更新
        const castleIcon = L.icon({
            iconUrl: ICON_DEFAULT, // 赤いアイコンのURL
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
        refreshCastleList();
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
                refreshCastleList();
                displayRecords();
                displayStoredData();
            }
        });
    }
}






function getCatsleName(castleID) {
    return CASTLE_MASTER[castleID] || "不明";
}

function getCastleID(name) {
    for (const id in CASTLE_MASTER) {
        if (CASTLE_MASTER[id] === name) return id;
    }
    return undefined;
}
