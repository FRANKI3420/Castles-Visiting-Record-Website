/* 城版 旅サマリー
   登城日（100名城 storedData1 ＋ 続100名城 storedData2）の間隔が2日以内なら同一の旅としてまとめる。
   旅の年は開始日で判定する。 */
(function () {
    "use strict";

    function readLS(key) {
        try {
            const v = JSON.parse(localStorage.getItem(key));
            return Array.isArray(v) ? v : [];
        } catch (e) { return []; }
    }

    function esc(s) {
        return String(s == null ? "" : s)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function parseDate(str) {
        const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str || "");
        if (!m) return null;
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }

    function fmt(d) {
        return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
    }

    // 全登城記録を集める（シリーズ付き）
    const records = [];
    let undated = 0;
    [["storedData1", "100名城"], ["storedData2", "続100名城"]].forEach(function ([key, series]) {
        readLS(key).forEach(function (d) {
            const date = parseDate(d.date || d.visitDate);
            if (!date) { undated++; return; }
            records.push({ name: (d.castleName || "").trim(), date: date, series: series });
        });
    });
    records.sort(function (a, b) { return a.date - b.date; });

    // 間隔2日以内でクラスタリング
    const DAY = 24 * 60 * 60 * 1000;
    const trips = [];
    records.forEach(function (r) {
        const last = trips[trips.length - 1];
        if (last && (r.date - last.end) / DAY <= 2) {
            last.items.push(r);
            last.end = r.date;
        } else {
            trips.push({ start: r.date, end: r.date, items: [r] });
        }
    });
    trips.reverse(); // 新しい旅から

    // 年度フィルターの選択肢（記録のある年だけ）
    const years = [];
    trips.forEach(function (t) {
        const y = t.start.getFullYear();
        if (!years.includes(y)) years.push(y);
    });
    years.sort(function (a, b) { return b - a; });

    let minCount = 3;
    let yearFilter = "all";

    const summaryEl = document.getElementById("tripSummary");
    const listEl = document.getElementById("tripList");
    const yearSel = document.getElementById("yearFilter");

    years.forEach(function (y) {
        const opt = document.createElement("option");
        opt.value = String(y);
        opt.textContent = y + "年";
        yearSel.appendChild(opt);
    });

    function render() {
        const shown = trips.filter(function (t) {
            if (yearFilter !== "all" && t.start.getFullYear() !== Number(yearFilter)) return false;
            return t.items.length >= minCount;
        });

        // サマリーは表示中の旅に合わせて再計算
        const totalCastles = shown.reduce(function (s, t) { return s + t.items.length; }, 0);
        const maxCastles = shown.reduce(function (s, t) { return Math.max(s, t.items.length); }, 0);
        summaryEl.innerHTML =
            "<div class='trip-stat'><strong>" + shown.length + "</strong><span>旅の回数</span></div>" +
            "<div class='trip-stat'><strong>" + totalCastles + "</strong><span>登城数（表示中）</span></div>" +
            "<div class='trip-stat'><strong>" + maxCastles + "</strong><span>1旅の最大登城数</span></div>" +
            (undated ? "<p class='trip-note'>日付のない記録が " + undated + " 件あり、旅には含めていません。</p>" : "");

        if (!shown.length) {
            listEl.innerHTML = "<p class='trip-note'>条件に合う旅がありません。</p>";
            return;
        }

        listEl.innerHTML = shown.map(function (t) {
            const days = Math.round((t.end - t.start) / DAY) + 1;
            const period = fmt(t.start) + (days > 1 ? " 〜 " + fmt(t.end) : "") +
                "（" + days + "日間）";
            // 日ごとにまとめる
            const byDay = {};
            const dayOrder = [];
            t.items.forEach(function (r) {
                const k = fmt(r.date);
                if (!byDay[k]) { byDay[k] = []; dayOrder.push(k); }
                byDay[k].push(r);
            });
            const body = dayOrder.map(function (k) {
                const chips = byDay[k].map(function (r) {
                    return "<span class='trip-chip'><span class='trip-series'>" + esc(r.series) + "</span>" + esc(r.name) + "</span>";
                }).join("");
                return "<div class='trip-day'><div class='trip-date'>" + esc(k) + "</div><div class='trip-chips'>" + chips + "</div></div>";
            }).join("");
            return "<section class='trip-card'>" +
                "<h3>" + period + " ・ " + t.items.length + "城</h3>" + body + "</section>";
        }).join("");
    }

    document.querySelectorAll("[data-min-count]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            minCount = Number(btn.getAttribute("data-min-count"));
            document.querySelectorAll("[data-min-count]").forEach(function (b) {
                b.classList.toggle("active", b === btn);
            });
            render();
        });
    });
    yearSel.addEventListener("change", function () {
        yearFilter = yearSel.value;
        render();
    });

    render();
})();
