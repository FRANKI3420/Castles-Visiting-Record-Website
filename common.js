/* common.js
   全ページ共通で読み込む土台。
   - initSidebarToggle: サイドバーの開閉（要素があるページでのみ動作）
   - CastleShared: ポータル進捗 / 未訪問の地域別表示 / 城名検索 / SW登録
   ページ固有の処理は visit-core.js / card-core.js / 各ページJS 側にある。 */

function initSidebarToggle() {
    document.addEventListener("DOMContentLoaded", function () {
        const toggleButton = document.getElementById("toggleButton");
        const sidebar = document.getElementById("sidebar");
        const mapzone = document.getElementById("mapzone");
        const content = document.getElementById("content");

        if (toggleButton && sidebar && mapzone && content) {
            toggleButton.addEventListener("click", function () {
                sidebar.classList.toggle("hidden");
                mapzone.classList.toggle("active");
                content.classList.toggle("expanded");

                if (sidebar.classList.contains("hidden")) {
                    toggleButton.textContent = "＞";
                } else {
                    toggleButton.textContent = "＜";
                }
            });
        }
    });
}

// サイドバートグルを初期化
initSidebarToggle();

/* ---------- トースト通知（alert() の置き換え） ----------
   保存・削除などの完了を、画面下部に数秒だけ出す帯で知らせる。
   alert と違って操作の流れを止めない。削除・リセット時は
   「元に戻す」ボタン付きで、押すと onAction が走る。 */
function showToast(message, options) {
    options = options || {};
    let wrap = document.getElementById("toastWrap");
    if (!wrap) {
        wrap = document.createElement("div");
        wrap.id = "toastWrap";
        wrap.className = "toast-wrap";
        document.body.appendChild(wrap);
    }
    wrap.innerHTML = "";
    const toast = document.createElement("div");
    toast.className = "toast" + (options.type === "error" ? " toast-error" : "");
    const text = document.createElement("span");
    text.className = "toast-text";
    text.textContent = message;
    toast.appendChild(text);
    if (options.actionLabel && typeof options.onAction === "function") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toast-action";
        btn.textContent = options.actionLabel;
        btn.addEventListener("click", function () {
            try { options.onAction(); } catch (e) { }
            dismiss();
        });
        toast.appendChild(btn);
    }
    wrap.appendChild(toast);
    let timer = null;
    function dismiss() {
        if (timer) clearTimeout(timer);
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }
    timer = setTimeout(dismiss, options.duration || (options.actionLabel ? 6000 : 3500));
    return dismiss;
}
if (typeof window !== "undefined") window.showToast = showToast;

/* ---------- 確認シート（confirm() の置き換え） ----------
   下からスライドするシートで確認する。Promise<boolean> を返す。
   options: { okLabel, cancelLabel, danger } */
window.CastleUI = window.CastleUI || {};
window.CastleUI.confirm = function (message, options) {
    options = options || {};
    return new Promise(function (resolve) {
        const old = document.getElementById("confirmSheetWrap");
        if (old) old.remove();
        const wrap = document.createElement("div");
        wrap.id = "confirmSheetWrap";
        wrap.className = "sheet-wrap";
        wrap.innerHTML =
            '<div class="sheet-backdrop"></div>' +
            '<div class="sheet" role="alertdialog" aria-modal="true">' +
            '<div class="sheet-grab"></div>' +
            '<p class="sheet-message"></p>' +
            '<button type="button" class="sheet-btn sheet-ok' + (options.danger ? " sheet-danger" : "") + '"></button>' +
            '<button type="button" class="sheet-btn sheet-cancel"></button>' +
            "</div>";
        wrap.querySelector(".sheet-message").textContent = message;
        wrap.querySelector(".sheet-ok").textContent = options.okLabel || "OK";
        wrap.querySelector(".sheet-cancel").textContent = options.cancelLabel || "キャンセル";
        document.body.appendChild(wrap);
        requestAnimationFrame(function () { wrap.classList.add("open"); });
        function close(result) {
            wrap.classList.remove("open");
            setTimeout(function () { if (wrap.parentNode) wrap.remove(); }, 220);
            resolve(result);
        }
        wrap.querySelector(".sheet-ok").addEventListener("click", function () { close(true); });
        wrap.querySelector(".sheet-cancel").addEventListener("click", function () { close(false); });
        wrap.querySelector(".sheet-backdrop").addEventListener("click", function () { close(false); });
    });
};

/* ============================================================
   CastleShared: 共通機能（全ページ共通で読み込む）
   ①ポータル進捗表示 ⑤未訪問の地域別表示
   ⑥城名検索 ⑦Service Worker登録 をここに一本化する
   ============================================================ */
(function () {
    "use strict";

    function readLS(key) {
        try {
            const v = JSON.parse(localStorage.getItem(key));
            return Array.isArray(v) ? v : [];
        } catch (e) {
            return [];
        }
    }

    function esc(s) {
        return String(s == null ? "" : s)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    /* ---------- ① ポータル進捗 ---------- */
    function renderPortalProgress() {
        document.querySelectorAll("[data-progress-key]").forEach(function (el) {
            const count = readLS(el.getAttribute("data-progress-key")).length;
            const unit = el.getAttribute("data-unit") || "";
            const totalAttr = el.getAttribute("data-total");
            const csv = el.getAttribute("data-csv");
            function show(total) {
                if (total) {
                    const rest = Math.max(total - count, 0);
                    const pct = Math.min(100, Math.round(count / total * 100));
                    const tail = " / " + total + unit + "（" + pct + "%" +
                        (rest > 0 ? "・残り" + rest : "") + (rest === 0 ? ' <span class="complete-text">全制覇</span>' : "") + "）";
                    el.innerHTML = '<span class="pcount">0</span>' + tail +
                        '<span class="progress-track"><span class="progress-fill' +
                        (rest === 0 ? " complete" : "") + '" style="width:' + pct + '%"></span></span>';
                    const numEl = el.querySelector(".pcount");
                    const t0 = performance.now(), dur = 650;
                    (function step(t) {
                        const p = Math.min(1, (t - t0) / dur);
                        numEl.textContent = Math.round(count * (1 - Math.pow(1 - p, 3)));
                        if (p < 1) requestAnimationFrame(step);
                    })(t0);
                } else {
                    el.textContent = count + unit + " 記録済み";
                }
            }
            if (totalAttr) {
                show(parseInt(totalAttr, 10));
            } else if (csv && typeof fetch === "function") {
                fetch(csv).then(function (r) { return r.text(); }).then(function (text) {
                    const rows = text.split(/\r?\n/).slice(1).filter(function (l) { return l.trim() !== ""; });
                    show(rows.length);
                }).catch(function () { show(null); });
            } else {
                show(null);
            }
        });
    }

    if (typeof window !== "undefined" && window.Chart && window.Chart.defaults) {
        window.Chart.defaults.color = "#9e9e9e";
        if (window.Chart.defaults.scale && window.Chart.defaults.scale.grid) {
            window.Chart.defaults.scale.grid.color = "rgba(255,255,255,0.08)";
        }
    }

    /* ---------- 全ページ共通ヘッダー（ポータルへの戻る導線） ---------- */
    function injectAppHeader() {
        if (document.querySelector(".app-header")) return;
        const path = location.pathname;
        if (path.endsWith("index.html") || path.endsWith("/")) return; // ポータル自身には付けない
        const h = document.createElement("div");
        h.className = "app-header";
        h.innerHTML = '<a class="app-back" href="index.html">‹ ポータル</a><span class="app-title">コレクション記録</span>';
        const content = document.querySelector(".content") || document.body;
        content.prepend(h);
    }

    /* ---------- ポータル上部の旅サマリー細帯 ---------- */
    function renderTripStrip() {
        const el = document.getElementById("tripWideText");
        if (!el) return;
        const records = [];
        ["storedData1", "storedData2"].forEach(function (key) {
            readLS(key).forEach(function (d) {
                if (d && d.date) records.push(d);
            });
        });
        if (!records.length) { el.textContent = ""; return; }
        records.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
        const trips = [];
        let cur = null, prev = null;
        records.forEach(function (d) {
            const t = new Date(d.date + "T00:00:00").getTime();
            if (!cur || (t - prev) / 86400000 > 2) {
                cur = { start: d.date, end: d.date, count: 0 };
                trips.push(cur);
            }
            cur.end = d.date;
            cur.count++;
            prev = t;
        });
        function fmt(iso) {
            const p = iso.split("-");
            return p[0] + "/" + Number(p[1]) + "/" + Number(p[2]);
        }
        const last = trips[trips.length - 1];
        const lastText = last.start === last.end
            ? fmt(last.start) + "（" + last.count + "城）"
            : fmt(last.start) + "〜" + fmt(last.end) + "（" + last.count + "城）";
        el.textContent = "旅 " + trips.length + "回 ・ 登城 " + records.length + "城 ・ 直近: " + lastText + " ›";
    }

    /* ---------- ⑤ 未訪問を地域別に初期表示 ---------- */
    function renderUnvisitedGrouped() {
        const box = document.getElementById("unvisitedGrouped");
        if (!box) return;
        let regionMap = null;
        try { regionMap = (typeof castleRegionMap !== "undefined") ? castleRegionMap : null; } catch (e) { }
        const csv = box.getAttribute("data-csv");
        if (csv) {
            // カードページ用：発行されているカード（CSVの行）だけを対象にする
            fetch(csv).then(function (r) { return r.text(); }).then(function (text) {
                const master = {};
                text.split(/\r?\n/).slice(1).forEach(function (line) {
                    const p = line.split(",");
                    if (p.length >= 2 && p[0].trim() !== "") master[p[0].trim()] = p[1].trim();
                });
                renderGrouped(box, master, regionMap);
            }).catch(function () { });
            return;
        }
        let master = null;
        try { master = (typeof castleMasterList !== "undefined") ? castleMasterList : null; } catch (e) { }
        if (!master) return; // マスタがないページでは何もしない
        renderGrouped(box, master, regionMap);
    }

    function renderGrouped(box, master, regionMap) {
        const key = box.getAttribute("data-key");
        const title = box.getAttribute("data-title") || "未訪問のお城（地域別）";
        const unit = box.getAttribute("data-unit") || "城";
        const visitedIds = new Set(readLS(key).map(function (d) { return String(d.castleId); }));
        const groups = {};
        const order = [];
        Object.keys(master).forEach(function (id) {
            if (visitedIds.has(String(id))) return;
            const region = (regionMap && (regionMap[id] || regionMap[String(id).split("_")[0]])) || "その他";
            if (!groups[region]) { groups[region] = []; order.push(region); }
            groups[region].push({ id: id, name: master[id] });
        });
        const total = order.reduce(function (sum, r) { return sum + groups[r].length; }, 0);
        const flagIcon = '<span class="h-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V4"/><path d="M6 5h11l-2.5 3L17 11H6"/><path d="M3.5 21h5"/></svg></span>';
        let html = "<div class='panel-header'><h3>" + flagIcon + esc(title) + "</h3></div>" +
            "<p class='remaining-count'>残り <span>" + total + "</span> " + esc(unit) + "</p>";
        order.forEach(function (region) {
            html += "<h4 class='region-title'>" + esc(region) + "（" + groups[region].length + "）</h4><div class='castle-grid'>";
            groups[region].forEach(function (c) {
                html += "<div class='castle-item unvisited'><span class='id-badge'>" + esc(c.id) +
                    "</span><a href='#' class='castle-link2'>" + esc(c.name) + "</a></div>";
            });
            html += "</div>";
        });
        box.innerHTML = html;
        // 城名クリックで地図へ（既存ページの moveToCastleLocation があれば使う）
        box.querySelectorAll(".castle-link2").forEach(function (link) {
            link.addEventListener("click", function (ev) {
                ev.preventDefault();
                if (typeof moveToCastleLocation === "function") {
                    try { moveToCastleLocation(link.textContent); } catch (e) { }
                }
                const mapEl = document.getElementById("map");
                if (mapEl) mapEl.scrollIntoView({ behavior: "smooth" });
            });
        });
    }

    /* ---------- ⑥ 城名検索（表示済みリストを絞り込み） ---------- */
    function initCastleSearch() {
        const input = document.getElementById("castleSearch");
        const target = document.getElementById("savedData");
        if (!input || !target) return;
        function apply() {
            const q = input.value.trim();
            target.querySelectorAll(".castle-item").forEach(function (item) {
                item.style.display = (!q || item.textContent.indexOf(q) !== -1) ? "" : "none";
            });
        }
        input.addEventListener("input", apply);
        new MutationObserver(apply).observe(target, { childList: true });
    }

    /* ---------- ⑦ Service Worker ---------- */
    function registerSW() {
        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.register("sw.js").catch(function () { });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        renderPortalProgress();
        renderTripStrip();
        injectAppHeader();
        renderUnvisitedGrouped();
        initCastleSearch();
        registerSW();
    });

    window.CastleShared = {
        refresh: function () {
            renderPortalProgress();
        renderTripStrip();
                renderUnvisitedGrouped();
        }
    };
})();


/* ---------- 下部タブバー ---------- */
(function () {
    var TAB_CSS = [
        ".tab-bar{position:fixed;left:0;right:0;bottom:0;z-index:1200;display:flex;background:rgba(24,24,24,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-top:1px solid #333;padding-bottom:env(safe-area-inset-bottom)}",
        ".tab-bar a{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 0 6px;color:#9e9e9e;text-decoration:none;font-size:.62rem;line-height:1.1;-webkit-tap-highlight-color:transparent}",
        ".tab-bar a svg{width:21px;height:21px}",
        ".tab-bar a.active{color:#8bc34a}",
        ".tab-bar a:active{transform:scale(.94)}",
        "body{padding-bottom:60px}"
    ].join("");
    function ic(paths) {
        return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + "</svg>";
    }
    var TABS = [
        { href: "index.html", label: "ポータル", icon: ic('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>') },
        { href: "castle-100.html", label: "100名城", icon: ic('<path d="M4 21v-9H2.8V8.2h2.7V5.6h2.9v2.6h2.4V5.6h2.4v2.6h2.4V5.6h2.9v2.6h2.7V12H20v9"/><path d="M10 21v-3.6a2 2 0 0 1 4 0V21"/><path d="M2.5 21h19"/>') },
        { href: "castle-100-zoku.html", label: "続100名城", icon: ic('<path d="M6 21V4"/><path d="M6 5h11l-2.5 3L17 11H6"/><path d="M3.5 21h5"/>') },
        { href: "trips.html", label: "旅", icon: ic('<rect x="3.5" y="8" width="17" height="12" rx="2"/><path d="M9 8V6.5A2.5 2.5 0 0 1 11.5 4h1A2.5 2.5 0 0 1 15 6.5V8"/><path d="M3.5 13h17"/>') }
    ];
    document.addEventListener("DOMContentLoaded", function () {
        if (document.querySelector(".tab-bar")) return;
        var st = document.createElement("style");
        st.textContent = TAB_CSS;
        document.head.appendChild(st);
        var cur = (location.pathname.split("/").pop() || "index.html");
        if (cur === "") cur = "index.html";
        var TAB_OF = {
            "castle-card-100.html": "castle-100.html",
            "castle-card-zoku.html": "castle-100-zoku.html",
            "castle-medal.html": "index.html",
            "tower.html": "index.html",
            "goshoin.html": "index.html",
            "gokain.html": "index.html",
            "jingu.html": "index.html"
        };
        if (TAB_OF[cur]) cur = TAB_OF[cur];
        var nav = document.createElement("nav");
        nav.className = "tab-bar";
        nav.innerHTML = TABS.map(function (t) {
            return '<a href="' + t.href + '"' + (t.href === cur ? ' class="active"' : "") + ">" + t.icon + "<span>" + t.label + "</span></a>";
        }).join("");
        document.body.appendChild(nav);
    });
})();


/* ---------- 登録FAB＋ボトムシート ----------
   .control-panel があるページでは、右下の「＋ 記録する」ボタンから
   登録フォームを下部シートで開けるようにする。フォーム要素そのものを
   移動するので、既存のイベントやIDはそのまま生きる。 */
(function () {
    document.addEventListener("DOMContentLoaded", function () {
        var panel = document.querySelector(".control-panel");
        if (!panel || document.querySelector(".fab-record")) return;
        var placeholder = document.createComment("control-panel-home");
        panel.parentNode.insertBefore(placeholder, panel);

        var wrap = document.createElement("div");
        wrap.className = "sheet-wrap record-sheet-wrap";
        wrap.innerHTML = '<div class="sheet-backdrop"></div>' +
            '<div class="sheet record-sheet"><div class="sheet-grab"></div>' +
            '<button type="button" class="sheet-close" aria-label="閉じる">×</button>' +
            '<div class="record-sheet-body"></div></div>';
        document.body.appendChild(wrap);
        var sheetBody = wrap.querySelector(".record-sheet-body");

        var fab = document.createElement("button");
        fab.type = "button";
        fab.className = "fab-record";
        fab.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>記録する</span>';
        document.body.appendChild(fab);

        function open() {
            sheetBody.appendChild(panel);
            wrap.classList.add("open");
            document.body.classList.add("sheet-open");
        }
        function close() {
            if (!wrap.classList.contains("open")) return;
            wrap.classList.remove("open");
            document.body.classList.remove("sheet-open");
            setTimeout(function () {
                if (placeholder.parentNode) placeholder.parentNode.insertBefore(panel, placeholder.nextSibling);
            }, 220);
        }
        fab.addEventListener("click", open);
        wrap.querySelector(".sheet-backdrop").addEventListener("click", close);
        wrap.querySelector(".sheet-close").addEventListener("click", close);

        // 保存完了のトーストが出たらシートを自動で閉じる
        var origToast = window.showToast;
        if (typeof origToast === "function") {
            window.showToast = function (message, options) {
                if (message && (String(message).indexOf("保存") !== -1) && !(options && options.type === "error")) close();
                return origToast(message, options);
            };
        }
    });
})();
