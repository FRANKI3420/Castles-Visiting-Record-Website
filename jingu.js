/* 神宮御朱印記録
   御朱印を受ける単位で25件。伊勢神宮は外宮・内宮の2件、
   日前神宮・國懸神宮は同じ境内のため1件、新日吉神宮は番外候補。
   記録は storedData9 に {castleId, castleName, date, memo} で保存する
   （ポータル進捗・Google Drive同期と形式をそろえるため）。 */
(function () {
    "use strict";

    var STORAGE_KEY = "storedData9";

    var JINGU = [
        { id: 1, name: "北海道神宮", reading: "ほっかいどうじんぐう", pref: "北海道", city: "札幌市中央区", region: "北海道・関東", deity: "大国魂神・大那牟遅神・少彦名神・明治天皇" },
        { id: 2, name: "鹿島神宮", reading: "かしまじんぐう", pref: "茨城県", city: "鹿嶋市", region: "北海道・関東", deity: "武甕槌大神" },
        { id: 3, name: "香取神宮", reading: "かとりじんぐう", pref: "千葉県", city: "香取市", region: "北海道・関東", deity: "経津主大神" },
        { id: 4, name: "明治神宮", reading: "めいじじんぐう", pref: "東京都", city: "渋谷区", region: "北海道・関東", deity: "明治天皇・昭憲皇太后" },
        { id: 5, name: "氣比神宮", reading: "けひじんぐう", pref: "福井県", city: "敦賀市", region: "北陸・東海", deity: "伊奢沙別命ほか" },
        { id: 6, name: "熱田神宮", reading: "あつたじんぐう", pref: "愛知県", city: "名古屋市熱田区", region: "北陸・東海", deity: "熱田大神（草薙神剣）" },
        { id: 7, name: "伊勢神宮・外宮（豊受大神宮）", reading: "いせじんぐう げくう", pref: "三重県", city: "伊勢市", region: "北陸・東海", deity: "豊受大御神", note: "外宮神楽殿で受ける。外宮→内宮の順がならわし。" },
        { id: 8, name: "伊勢神宮・内宮（皇大神宮）", reading: "いせじんぐう ないくう", pref: "三重県", city: "伊勢市", region: "北陸・東海", deity: "天照大御神", note: "内宮神楽殿で受ける。" },
        { id: 9, name: "近江神宮", reading: "おうみじんぐう", pref: "滋賀県", city: "大津市", region: "関西", deity: "天智天皇" },
        { id: 10, name: "白峯神宮", reading: "しらみねじんぐう", pref: "京都府", city: "京都市上京区", region: "関西", deity: "崇徳天皇・淳仁天皇" },
        { id: 11, name: "平安神宮", reading: "へいあんじんぐう", pref: "京都府", city: "京都市左京区", region: "関西", deity: "桓武天皇・孝明天皇" },
        { id: 12, name: "新日吉神宮", reading: "いまひえじんぐう", pref: "京都府", city: "京都市東山区", region: "関西", deity: "後白河天皇ほか", extra: true, note: "神社本庁に属さないため番外候補。" },
        { id: 13, name: "水無瀬神宮", reading: "みなせじんぐう", pref: "大阪府", city: "三島郡島本町", region: "関西", deity: "後鳥羽天皇・土御門天皇・順徳天皇" },
        { id: 14, name: "伊弉諾神宮", reading: "いざなぎじんぐう", pref: "兵庫県", city: "淡路市", region: "関西", deity: "伊弉諾尊・伊弉冉尊" },
        { id: 15, name: "石上神宮", reading: "いそのかみじんぐう", pref: "奈良県", city: "天理市", region: "関西", deity: "布都御魂大神" },
        { id: 16, name: "橿原神宮", reading: "かしはらじんぐう", pref: "奈良県", city: "橿原市", region: "関西", deity: "神武天皇" },
        { id: 17, name: "吉野神宮", reading: "よしのじんぐう", pref: "奈良県", city: "吉野郡吉野町", region: "関西", deity: "後醍醐天皇" },
        { id: 18, name: "日前神宮・國懸神宮", reading: "ひのくまじんぐう・くにかかすじんぐう", pref: "和歌山県", city: "和歌山市", region: "関西", deity: "日前大神・國懸大神", note: "同じ境内の2社。御朱印は両宮まとめて1枚と案内されることがあるため現地で確認。" },
        { id: 19, name: "赤間神宮", reading: "あかまじんぐう", pref: "山口県", city: "下関市", region: "中国・九州", deity: "安徳天皇" },
        { id: 20, name: "英彦山神宮", reading: "ひこさんじんぐう", pref: "福岡県", city: "田川郡添田町", region: "中国・九州", deity: "正哉吾哉勝速日天忍穂耳尊" },
        { id: 21, name: "宇佐神宮", reading: "うさじんぐう", pref: "大分県", city: "宇佐市", region: "中国・九州", deity: "応神天皇・比売大神・神功皇后" },
        { id: 22, name: "宮崎神宮", reading: "みやざきじんぐう", pref: "宮崎県", city: "宮崎市", region: "中国・九州", deity: "神武天皇" },
        { id: 23, name: "鵜戸神宮", reading: "うどじんぐう", pref: "宮崎県", city: "日南市", region: "中国・九州", deity: "日子波瀲武鸕鶿葺不合尊" },
        { id: 24, name: "鹿児島神宮", reading: "かごしまじんぐう", pref: "鹿児島県", city: "霧島市", region: "中国・九州", deity: "天津日高彦穂々出見尊" },
        { id: 25, name: "霧島神宮", reading: "きりしまじんぐう", pref: "鹿児島県", city: "霧島市", region: "中国・九州", deity: "天饒石国饒石天津日高彦火瓊瓊杵尊" }
    ];

    var REGIONS = ["北海道・関東", "北陸・東海", "関西", "中国・九州"];
    var statusFilter = "all";
    var currentId = null;

    function esc(s) {
        return String(s == null ? "" : s)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function readRecords() {
        try {
            var v = JSON.parse(localStorage.getItem(STORAGE_KEY));
            return Array.isArray(v) ? v : [];
        } catch (e) {
            return [];
        }
    }

    function writeRecords(records) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    }

    function recordMap() {
        var map = {};
        readRecords().forEach(function (r) {
            if (r && r.castleId != null) map[String(r.castleId)] = r;
        });
        return map;
    }

    function todayLocal() {
        var d = new Date();
        var m = String(d.getMonth() + 1).padStart(2, "0");
        var day = String(d.getDate()).padStart(2, "0");
        return d.getFullYear() + "-" + m + "-" + day;
    }

    function fmtDate(iso) {
        if (!iso) return "";
        var p = String(iso).split("-");
        if (p.length !== 3) return iso;
        return p[0] + "/" + Number(p[1]) + "/" + Number(p[2]);
    }

    function renderStats(map) {
        var count = JINGU.filter(function (j) { return map[String(j.id)]; }).length;
        var core = JINGU.filter(function (j) { return !j.extra && map[String(j.id)]; }).length;
        var rate = Math.round(count / JINGU.length * 100);
        document.getElementById("jinguCount").textContent = count;
        document.getElementById("jinguRate").textContent = rate + "%";
        document.getElementById("jinguCoreCount").textContent = core + " / 24";
        document.getElementById("jinguProgressFill").style.width = rate + "%";
    }

    function render() {
        var map = recordMap();
        renderStats(map);

        var q = document.getElementById("jinguSearch").value.trim();
        var region = document.getElementById("jinguRegion").value;

        var html = "";
        REGIONS.forEach(function (reg) {
            if (region && region !== reg) return;
            var items = JINGU.filter(function (j) {
                if (j.region !== reg) return false;
                var done = !!map[String(j.id)];
                if (statusFilter === "done" && !done) return false;
                if (statusFilter === "todo" && done) return false;
                if (q) {
                    var hay = j.name + j.reading + j.pref + j.city + j.deity;
                    if (hay.indexOf(q) === -1) return false;
                }
                return true;
            });
            if (!items.length) return;
            var doneCount = items.filter(function (j) { return map[String(j.id)]; }).length;
            html += '<h2 class="region-title">' + esc(reg) + "（" + doneCount + " / " + items.length + "）</h2>";
            html += '<div class="jingu-grid">';
            items.forEach(function (j) {
                var rec = map[String(j.id)];
                html += '<button type="button" class="jingu-item' + (rec ? " done" : "") + '" data-jingu-id="' + j.id + '">'
                    + '<span class="id-badge">' + j.id + "</span>"
                    + '<span class="jingu-item-main">'
                    + '<span class="jingu-item-name">' + esc(j.name)
                    + (j.extra ? ' <span class="jingu-extra-badge">番外候補</span>' : "")
                    + "</span>"
                    + '<span class="jingu-item-sub">' + esc(j.pref) + " " + esc(j.city) + "</span>"
                    + (rec && rec.memo ? '<span class="jingu-item-memo">' + esc(rec.memo) + "</span>" : "")
                    + "</span>"
                    + '<span class="jingu-status ' + (rec ? "done" : "todo") + '">'
                    + (rec ? "記録済み" + (rec.date ? "<small>" + esc(fmtDate(rec.date)) + "</small>" : "") : "未記録")
                    + "</span>"
                    + "</button>";
            });
            html += "</div>";
        });

        if (!html) {
            html = '<div class="empty-state"><p>条件に合う神宮がありません</p><p>検索や絞り込みを解除してみてください</p></div>';
        }
        document.getElementById("jinguList").innerHTML = html;

        document.querySelectorAll("[data-jingu-id]").forEach(function (el) {
            el.addEventListener("click", function () {
                openSheet(Number(el.getAttribute("data-jingu-id")));
            });
        });
    }

    function openSheet(id) {
        var j = JINGU.find(function (x) { return x.id === id; });
        if (!j) return;
        currentId = id;
        var rec = recordMap()[String(id)];
        document.getElementById("jinguSheetTitle").textContent = j.name;
        document.getElementById("jinguSheetMeta").textContent =
            j.reading + "｜" + j.pref + " " + j.city + "｜祭神等: " + j.deity;
        var noteEl = document.getElementById("jinguSheetNote");
        noteEl.textContent = j.note || "";
        noteEl.style.display = j.note ? "" : "none";
        document.getElementById("jinguDate").value = (rec && rec.date) || todayLocal();
        document.getElementById("jinguMemo").value = (rec && rec.memo) || "";
        document.getElementById("jinguDelete").style.display = rec ? "" : "none";
        var wrap = document.getElementById("jinguSheetWrap");
        wrap.classList.add("open");
        wrap.setAttribute("aria-hidden", "false");
        document.body.classList.add("sheet-open");
    }

    function closeSheet() {
        var wrap = document.getElementById("jinguSheetWrap");
        wrap.classList.remove("open");
        wrap.setAttribute("aria-hidden", "true");
        document.body.classList.remove("sheet-open");
        currentId = null;
    }

    function save() {
        if (currentId == null) return;
        var j = JINGU.find(function (x) { return x.id === currentId; });
        var date = document.getElementById("jinguDate").value || todayLocal();
        var memo = document.getElementById("jinguMemo").value.trim();
        var before = localStorage.getItem(STORAGE_KEY);
        var records = readRecords().filter(function (r) { return String(r.castleId) !== String(currentId); });
        records.push({ castleId: currentId, castleName: j.name, date: date, memo: memo });
        records.sort(function (a, b) { return Number(a.castleId) - Number(b.castleId); });
        writeRecords(records);
        closeSheet();
        render();
        if (typeof showToast === "function") {
            showToast(j.name + "を記録しました", {
                actionLabel: "元に戻す",
                onAction: function () {
                    if (before === null) localStorage.removeItem(STORAGE_KEY);
                    else localStorage.setItem(STORAGE_KEY, before);
                    render();
                }
            });
        }
    }

    async function removeRecord() {
        if (currentId == null) return;
        var j = JINGU.find(function (x) { return x.id === currentId; });
        if (window.CastleUI && typeof CastleUI.confirm === "function") {
            var ok = await CastleUI.confirm(j.name + "の記録を取り消しますか？", { okLabel: "取り消す", danger: true });
            if (!ok) return;
        }
        var before = localStorage.getItem(STORAGE_KEY);
        writeRecords(readRecords().filter(function (r) { return String(r.castleId) !== String(currentId); }));
        closeSheet();
        render();
        if (typeof showToast === "function") {
            showToast(j.name + "の記録を取り消しました", {
                actionLabel: "元に戻す",
                onAction: function () {
                    if (before === null) localStorage.removeItem(STORAGE_KEY);
                    else localStorage.setItem(STORAGE_KEY, before);
                    render();
                }
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        document.getElementById("jinguSearch").addEventListener("input", render);
        document.getElementById("jinguRegion").addEventListener("change", render);
        document.querySelectorAll(".jingu-chip").forEach(function (chip) {
            chip.addEventListener("click", function () {
                statusFilter = chip.getAttribute("data-status");
                document.querySelectorAll(".jingu-chip").forEach(function (c) {
                    c.classList.toggle("active", c === chip);
                });
                render();
            });
        });
        document.getElementById("jinguClear").addEventListener("click", function () {
            document.getElementById("jinguSearch").value = "";
            document.getElementById("jinguRegion").value = "";
            statusFilter = "all";
            document.querySelectorAll(".jingu-chip").forEach(function (c) {
                c.classList.toggle("active", c.getAttribute("data-status") === "all");
            });
            render();
        });
        document.getElementById("jinguSave").addEventListener("click", save);
        document.getElementById("jinguDelete").addEventListener("click", removeRecord);
        document.getElementById("jinguSheetClose").addEventListener("click", closeSheet);
        document.getElementById("jinguSheetBackdrop").addEventListener("click", closeSheet);
        render();
    });
})();
