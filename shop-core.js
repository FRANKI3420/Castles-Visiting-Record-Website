/* shop-core.js
   御菓印 / タワーメダルページの共通処理。
   ページ側ファイル（gokain.js / tower-medal.js）は設定とマスタデータだけを持つ。
   設定: STORAGE_KEY / CSV_FILE_NAME / OUTPUT_FILENAME / MASTER_LIST / REGION_MAP(任意) /
         ID_FIELD / NAME_FIELD / SELECT_ID / ITEM_LABEL / NAME_LABEL /
         BADGE_ICON / BADGE_LABEL / CSV_HEADER / ICON_DEFAULT / ICON_DONE /
         MAP_CENTER / MAP_ZOOM / HAS_DATE */

// common.js が読めていない場合の保険（通常は common.js の showToast を使う）
if (typeof showToast === "undefined") { var showToast = function (m) { alert(m); }; }

let castleLocations = [];
let allNumbers = [];
let markers = [];
let parsedData = [];
const castleMap = new Map();
const idMap = new Map();
const map = L.map('map').setView(MAP_CENTER, MAP_ZOOM);

document.addEventListener("DOMContentLoaded", function () {
    const regionSelect = document.getElementById("region");
    if (regionSelect) {
        regionSelect.addEventListener("change", updateCastlePicker);
    }
    loadCSV();
    displayStoredData();
    displayRecords();
});

function readData() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function displayRecords() {
    const storedData = readData();
    const recordList = document.getElementById("recordList");
    if (!recordList) return;
    recordList.innerHTML = "";

    storedData.forEach(record => {
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = record[NAME_FIELD];
        recordList.appendChild(checkbox);

        const label = document.createElement("label");
        label.textContent = record[NAME_FIELD];
        recordList.appendChild(label);
        recordList.appendChild(document.createElement("br"));
    });
}

function updateCastlePicker() {
    const regionSelect = document.getElementById("region");
    const citySelect = document.getElementById(SELECT_ID);
    if (!citySelect) return;

    const selectedRegion = regionSelect ? regionSelect.value : null;
    const storedData = readData();
    const visitedNames = storedData.map(data => String(data[NAME_FIELD]).trim());

    citySelect.innerHTML = '<option value="">未選択</option>';

    Object.keys(MASTER_LIST).forEach(id => {
        const name = MASTER_LIST[id];
        if (REGION_MAP && selectedRegion !== null && REGION_MAP[id] !== selectedRegion) return;
        if (!visitedNames.includes(name)) {
            const option = document.createElement("option");
            option.textContent = name;
            option.value = name;
            citySelect.appendChild(option);
        }
    });
}
function refreshCastleList() { updateCastlePicker(); }
function updateTowerPicker() { updateCastlePicker(); }
function refreshTowerList() { updateCastlePicker(); }

async function saveData() {
    const selectedName = document.getElementById(SELECT_ID).value;

    if (selectedName.trim() === '') {
        showToast(NAME_LABEL + 'が選択されていません。', { type: 'error' });
        return;
    }

    const id = Object.keys(MASTER_LIST).find(key => MASTER_LIST[key] === selectedName);

    const beforeSave = localStorage.getItem(STORAGE_KEY);
    let storedData = readData();
    const existingIndex = storedData.findIndex(data => String(data[ID_FIELD]) === String(id));

    if (existingIndex !== -1) {
        if (!(await CastleUI.confirm("この" + NAME_LABEL + "はすでに保存されています。上書きしますか？", { okLabel: "上書きする" }))) return;
        storedData.splice(existingIndex, 1);
    }

    const record = {};
    record[ID_FIELD] = id;
    record[NAME_FIELD] = selectedName;
    if (HAS_DATE) {
        record.date = document.getElementById("selectedDate")?.value || new Date().toISOString().split('T')[0];
    }
    storedData.push(record);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedData));

    const target = castleLocations.find(c => c.name === selectedName);
    if (target) {
        map.setView(target.location, 9);
        markerChangeColor(selectedName);
    }

    refreshCastleList();
    displayStoredData();
    displayRecords();
    showToast("保存しました！", {
        actionLabel: "元に戻す",
        onAction: function () {
            if (beforeSave === null) localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, beforeSave);
            refreshCastleList();
            displayStoredData();
            displayRecords();
        }
    });
}

function loadCSV() {
    fetch(CSV_FILE_NAME)
        .then(response => response.text())
        .then(csvData => {
            castleLocations = parseCSV(csvData);
            allNumbers = Object.keys(MASTER_LIST);
            initMap(castleLocations);
            updateCastlePicker();
        })
        .catch(error => console.error('CSV読み込みエラー:', error));
}

function parseCSV(csv) {
    const lines = csv.split('\n');
    const data = [];
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line) {
            const parts = line.split(',');
            const id = parts[0];
            const name = parts[1];
            const lat = parseFloat(parts[2]);
            const lng = parseFloat(parts[3]);
            data.push({ id, name, location: [lat, lng] });
            castleMap.set(name, id);
            idMap.set(id, name);
        }
    }
    return data;
}

function initMap(locs) {
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const defIcon = L.icon({ iconUrl: ICON_DEFAULT, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] });
    const visIcon = L.icon({ iconUrl: ICON_DONE, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] });

    const storedData = readData();

    markers.forEach(m => map.removeLayer(m));
    markers = [];

    locs.forEach(c => {
        const isVisited = storedData.some(d => d[NAME_FIELD] === c.name);
        const marker = L.marker(c.location, { icon: isVisited ? visIcon : defIcon })
            .addTo(map)
            .bindPopup(c.name);
        markers.push(marker);
    });
}

function markerChangeColor(name) {
    const visIcon = L.icon({ iconUrl: ICON_DONE, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] });
    markers.forEach(m => {
        if (m.getPopup().getContent() === name) m.setIcon(visIcon);
    });
}

function moveToCastleLocation(name) {
    const target = castleLocations.find(c => c.name === name);
    if (target) {
        map.setView(target.location, 11);
        const tempMarker = L.marker(target.location).addTo(map).bindPopup(target.name).openPopup();
        setTimeout(() => map.removeLayer(tempMarker), 3000);
    }
}

function setCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
            map.setView([pos.coords.latitude, pos.coords.longitude], 8);
            L.marker([pos.coords.latitude, pos.coords.longitude]).addTo(map).bindPopup("現在地").openPopup();
        });
    }
}

function renderStoredList(sortFn) {
    const storedData = readData();
    storedData.sort(sortFn);

    const totalCount = Object.keys(MASTER_LIST).length;
    const cardCount = storedData.length;
    const rate = totalCount > 0 ? Math.round((cardCount / totalCount) * 100) : 0;

    const savedDataDiv = document.getElementById("savedData");
    if (!savedDataDiv) return;

    savedDataDiv.innerHTML = `
    <div class="card-stats-wrapper">
        <div class="card-badge">
            <div class="badge-icon">${BADGE_ICON}</div>
            <div class="badge-text">
                <span class="badge-label">${BADGE_LABEL}</span>
                <span class="badge-number"><strong>${cardCount}</strong> / ${totalCount} <small>枚</small></span>
            </div>
        </div>
        <div class="card-status-msg">取得率: <strong>${rate}%</strong></div>
    </div>`;

    if (storedData.length === 0) {
        savedDataDiv.innerHTML += '<div class="empty-state">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21v-9H2.8V8.2h2.7V5.6h2.9v2.6h2.4V5.6h2.4v2.6h2.4V5.6h2.9v2.6h2.7V12H20v9"/><path d="M10 21v-3.6a2 2 0 0 1 4 0V21"/></svg>' +
            '<p>まだ記録がありません</p><p>右下の「記録する」から最初の1件を登録してみてください</p></div>';
    }
    storedData.forEach(data => {
        savedDataDiv.innerHTML += `
        <div class="castle-item">
            <span class="id-badge">${data[ID_FIELD]}</span>
            <div class="castle-info">
                <a href="#" class="castle-link">${data[NAME_FIELD]}</a>
                ${data.date ? `<small style="display:block; color:#666;">${data.date}</small>` : ''}
            </div>
        </div>`;
    });

    document.querySelectorAll('.castle-link').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            moveToCastleLocation(e.target.textContent);
            document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    });
    createVisitChart(storedData);
}

async function displayStoredData() {
    renderStoredList((a, b) => Number(a[ID_FIELD]) - Number(b[ID_FIELD]));
}
async function displayStoredData2() {
    renderStoredList((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
}

function toggleUnvisitedList() {
    const div = document.getElementById("nameList");
    const btn = document.getElementById("btn-toggle-unvisited");
    if (div.innerHTML === "") {
        getAllCastleIds();
        if (btn) btn.textContent = "未取得の" + ITEM_LABEL + "を隠す";
    } else {
        div.innerHTML = "";
        if (btn) btn.textContent = "未取得の" + ITEM_LABEL + "を表示";
    }
}

function toggleDeleteList() {
    const recordListDiv = document.getElementById("recordList");
    const btn = document.getElementById("btn-toggle-delete");

    if (recordListDiv.style.display === 'none') {
        getRcordList();
        btn.textContent = "削除リストを閉じる";
    } else {
        kakusu3();
        btn.textContent = "削除リストを表示";
    }
}

function createVisitChart(storedData) {
    const canvas = document.getElementById('visitChart');
    if (!canvas || typeof Chart === 'undefined') return;

    const ctx = canvas.getContext('2d');

    const visitCounts = {};
    storedData.forEach(data => {
        if (data.date) {
            const month = data.date.substring(0, 7);
            visitCounts[month] = (visitCounts[month] || 0) + 1;
        }
    });

    const sortedMonths = Object.keys(visitCounts).sort();
    const counts = sortedMonths.map(m => visitCounts[m]);

    if (window.myChart instanceof Chart) {
        window.myChart.destroy();
    }

    window.myChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sortedMonths,
            datasets: [{
                label: '取得数',
                data: counts,
                backgroundColor: 'rgba(255, 152, 0, 0.6)',
                borderColor: '#fb8c00',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1, precision: 0 }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}

function getAllCastleIds() {
    const storedData = readData();
    const visitedIds = storedData.map(d => String(d[ID_FIELD]));
    const allIds = Object.keys(MASTER_LIST);
    const unvisitedIds = allIds.filter(id => !visitedIds.includes(id));

    const nameListDiv = document.getElementById("nameList");
    if (!nameListDiv) return;

    let html = `
        <div class="list-header goshouin-header">
            <h3>未取得の${ITEM_LABEL}一覧</h3>
            <p class="remaining-count">残り <span>${unvisitedIds.length}</span> 枚</p>
        </div>
        <div class="castle-grid">`;

    unvisitedIds.forEach(id => {
        html += `
            <div class="castle-item unvisited goshouin-item">
                <span class="id-badge">${id}</span>
                <a href="#" class="castle-link2">${MASTER_LIST[id]}</a>
            </div>`;
    });

    html += `</div>`;
    nameListDiv.innerHTML = html;

    document.querySelectorAll('.castle-link2').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            moveToCastleLocation(e.target.textContent);
            document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    });
}
function getAllTowerIds() { getAllCastleIds(); }

function getRcordList() {
    const recordListDiv = document.getElementById("recordList");
    if (!recordListDiv) return;
    recordListDiv.style.display = 'block';

    const storedData = readData();
    storedData.sort((a, b) => Number(a[ID_FIELD]) - Number(b[ID_FIELD]));

    let html = `<div class="list-header delete-header"><h3>削除する${ITEM_LABEL}の選択</h3></div><div class="castle-grid">`;
    storedData.forEach(record => {
        html += `
            <div class="castle-item delete-item">
                <input type="checkbox" id="del-${record[ID_FIELD]}" value="${record[NAME_FIELD]}" class="delete-checkbox">
                <label for="del-${record[ID_FIELD]}">
                    <span class="id-badge">${record[ID_FIELD]}</span> ${record[NAME_FIELD]}
                </label>
            </div>`;
    });
    html += `</div><button onclick="remove()" class="btn-execute-delete">選択した項目を削除</button>`;
    recordListDiv.innerHTML = html;
}

async function remove() {
    const selected = Array.from(document.querySelectorAll(".delete-checkbox:checked")).map(c => c.value);
    if (selected.length === 0) {
        showToast("削除する項目を選んでください", { type: 'error' });
        return;
    }

    if (await CastleUI.confirm("選択した記録を削除しますか？", { okLabel: "削除する", danger: true })) {
        // 元に戻す用に、消す記録を取っておく
        const deleted = readData().filter(r => selected.includes(r[NAME_FIELD]));
        const updated = readData().filter(r => !selected.includes(r[NAME_FIELD]));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

        initMap(castleLocations);
        refreshCastleList();
        displayStoredData();
        getRcordList();

        // 削除完了をトーストで知らせ、元に戻すこともできる
        showToast(`${deleted.length}件の記録を削除しました。`, {
            actionLabel: '元に戻す',
            onAction: function () {
                const current = readData();
                deleted.forEach(function (rec) {
                    if (!current.some(function (c) { return c[NAME_FIELD] === rec[NAME_FIELD]; })) current.push(rec);
                });
                localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
                initMap(castleLocations);
                refreshCastleList();
                displayStoredData();
                getRcordList();
            }
        });
    }
}

async function reset() {
    if (await CastleUI.confirm('全ての' + ITEM_LABEL + 'データをリセットしますか？', { okLabel: 'リセットする', danger: true })) {
        localStorage.removeItem(STORAGE_KEY);
        location.reload();
    }
}

function convertToCSV(dataArray) {
    const csvArray = [];
    csvArray.push(CSV_HEADER);
    dataArray.forEach(function (data) {
        csvArray.push([data[ID_FIELD], data[NAME_FIELD]]);
    });
    return csvArray.map(row => row.join(',')).join('\n');
}

async function outputCSV() {
    if (await CastleUI.confirm('csv形式でデータを出力しますか', { okLabel: '出力する' })) {
        const csvData = convertToCSV(readData());
        const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvData], { type: 'text/csv;charset=utf-8;' });

        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', OUTPUT_FILENAME);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

function inputCSV() {
    const fileInput = document.getElementById('csvInput');
    const file = fileInput.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        const rows = e.target.result.split('\n').slice(1);
        parsedData = rows.map(row => {
            const cells = row.split(',').map(c => c.trim());
            return { id: cells[0], name: cells[1] };
        }).filter(item => item.id && item.name);

        const output = document.getElementById('output');
        if (output) output.textContent = "読み込んだデータ:\n" + parsedData.map(item => `${item.id}: ${item.name}`).join('\n');
        const loadButton = document.getElementById('loadButton');
        if (loadButton) loadButton.style.display = 'inline-block';
    };
    reader.readAsText(file, 'UTF-8');
}

function addData() {
    const storedData = readData();
    let addedCount = 0;
    parsedData.forEach(item => {
        if (!storedData.some(e => e[NAME_FIELD] === item.name)) {
            const record = {};
            record[ID_FIELD] = item.id;
            record[NAME_FIELD] = item.name;
            storedData.push(record);
            addedCount++;
        }
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedData));
    showToast(addedCount > 0 ? `データを${addedCount}件追加しました。` : "追加するデータがありませんでした。");
    location.reload();
}

function kakusu() { document.getElementById("nameList").innerHTML = ""; }
function kakusu2() {
    const savedDataDiv = document.getElementById("savedData");
    if (savedDataDiv) savedDataDiv.innerHTML = "";
}
function kakusu3() { document.getElementById("recordList").style.display = 'none'; }
