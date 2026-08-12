// script.js (Astrolabe V2: 太陽系の鼓動とタイムスライダー)

const container = document.getElementById('container');
const statusBar = document.getElementById('status-bar');
const svgNS = "http://www.w3.org/2000/svg";
const viewBox = { x: -1000, y: -1000, w: 2000, h: 2000 };

let svg, masterGroup, systemGroup;

// ★シミュレーションの「現在時間」
let simulatedTimeMs = new Date().getTime(); 

const zodiacSigns = [
    { name: "Aries", kanji: "白羊宮", symbol: "♈" }, { name: "Taurus", kanji: "金牛宮", symbol: "♉" },
    { name: "Gemini", kanji: "双子宮", symbol: "♊" }, { name: "Cancer", kanji: "巨蟹宮", symbol: "♋" },
    { name: "Leo", kanji: "獅子宮", symbol: "♌" }, { name: "Virgo", kanji: "処女宮", symbol: "♍" },
    { name: "Libra", kanji: "天秤宮", symbol: "♎" }, { name: "Scorpio", kanji: "天蠍宮", symbol: "♏" },
    { name: "Sagittarius", kanji: "人馬宮", symbol: "♐" }, { name: "Capricorn", kanji: "磨羯宮", symbol: "♑" },
    { name: "Aquarius", kanji: "宝瓶宮", symbol: "♒" }, { name: "Pisces", kanji: "双魚宮", symbol: "♓" }
];

function initAstrolabe() {
    container.innerHTML = "";
    
    // UI（タイムスライダー）の構築
    const uiDiv = document.createElement('div');
    uiDiv.style = "position:fixed; top:20px; left:20px; background:rgba(15,23,42,0.8); border:1px solid #d4af37; padding:15px; border-radius:10px; color:#fff; z-index:100; backdrop-filter:blur(5px);";
    uiDiv.innerHTML = `
        <div style="font-family:'Cinzel', serif; color:#d4af37; margin-bottom:10px; font-size:18px;">TIME ENGINE</div>
        <div id="date-display" style="font-family:'Shippori Mincho', serif; font-size:16px; margin-bottom:15px;"></div>
        <input type="range" id="time-slider" min="-365" max="365" value="0" style="width:200px; accent-color:#d4af37;">
        <div style="font-size:11px; color:#8b949e; margin-top:5px; text-align:center;">スライドで時間を操る (±1年)</div>
        <button id="reset-btn" style="margin-top:10px; width:100%; padding:5px; background:transparent; border:1px solid #d4af37; color:#d4af37; border-radius:5px; cursor:pointer;">現在に戻る</button>
    `;
    document.body.appendChild(uiDiv);

    svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
    svg.style.width = "90vh";
    svg.style.height = "90vh";

    masterGroup = document.createElementNS(svgNS, "g");
    systemGroup = document.createElementNS(svgNS, "g"); // 惑星が動くレイヤー
    
    svg.appendChild(masterGroup);
    svg.appendChild(systemGroup);
    container.appendChild(svg);

    drawOuterRim();
    drawZodiacRing();

    // タイムスライダーのイベント
    const slider = document.getElementById('time-slider');
    const resetBtn = document.getElementById('reset-btn');
    const baseTime = new Date().getTime();

    slider.addEventListener('input', (e) => {
        const daysOffset = parseInt(e.target.value);
        simulatedTimeMs = baseTime + (daysOffset * 24 * 60 * 60 * 1000);
        updateSolarSystem();
    });

    resetBtn.addEventListener('click', () => {
        slider.value = 0;
        simulatedTimeMs = baseTime;
        updateSolarSystem();
    });

    // 初回描画
    updateSolarSystem();
}

function polarToCartesian(r, angleDeg) {
    const rad = (angleDeg - 90) * Math.PI / 180.0;
    return { x: r * Math.cos(rad), y: r * Math.sin(rad) };
}

function drawOuterRim() {
    const rim = document.createElementNS(svgNS, "circle");
    rim.setAttribute("cx", 0); rim.setAttribute("cy", 0); rim.setAttribute("r", 900);
    rim.setAttribute("fill", "none"); rim.setAttribute("stroke", "#d4af37"); rim.setAttribute("stroke-width", "4");
    masterGroup.appendChild(rim);

    const dirs = [ { label: "N", angle: 0 }, { label: "E", angle: 90 }, { label: "S", angle: 180 }, { label: "W", angle: 270 } ];
    dirs.forEach(d => {
        const pt = polarToCartesian(930, d.angle);
        const text = document.createElementNS(svgNS, "text");
        text.setAttribute("x", pt.x); text.setAttribute("y", pt.y);
        text.setAttribute("text-anchor", "middle"); text.setAttribute("dominant-baseline", "central");
        text.setAttribute("fill", "#d4af37"); text.setAttribute("font-size", "24"); text.setAttribute("font-family", "'Cinzel', serif");
        text.textContent = d.label;
        masterGroup.appendChild(text);
    });
}

function drawZodiacRing() {
    const rIn = 700; const rOut = 850;
    zodiacSigns.forEach((sign, i) => {
        const startAngle = i * 30; const endAngle = (i + 1) * 30; const midAngle = startAngle + 15;

        const pIn = polarToCartesian(rIn, startAngle); const pOut = polarToCartesian(rOut, startAngle);
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", pIn.x); line.setAttribute("y1", pIn.y); line.setAttribute("x2", pOut.x); line.setAttribute("y2", pOut.y);
        line.setAttribute("stroke", "rgba(212, 175, 55, 0.4)"); line.setAttribute("stroke-width", "1");
        masterGroup.appendChild(line);

        const ptSymbol = polarToCartesian((rIn + rOut) / 2, midAngle);
        const text = document.createElementNS(svgNS, "text");
        text.setAttribute("x", ptSymbol.x); text.setAttribute("y", ptSymbol.y);
        text.setAttribute("text-anchor", "middle"); text.setAttribute("dominant-baseline", "central");
        text.setAttribute("fill", "#f1f5f9"); text.setAttribute("font-size", "28");
        text.setAttribute("transform", `rotate(${midAngle}, ${ptSymbol.x}, ${ptSymbol.y})`);
        text.textContent = sign.symbol;
        masterGroup.appendChild(text);
    });
}

// 簡易的な惑星の黄経（角度）を計算する関数（円軌道近似）
function getPlanetLongitude(timeMs, orbitalPeriodDays, phaseOffsetDeg) {
    const epochMs = new Date("2026-01-01T00:00:00Z").getTime(); // 基準日
    const elapsedDays = (timeMs - epochMs) / (24 * 60 * 60 * 1000);
    const degreesPerDay = 360 / orbitalPeriodDays;
    let lon = (phaseOffsetDeg + elapsedDays * degreesPerDay) % 360;
    if(lon < 0) lon += 360;
    return lon;
}

function updateSolarSystem() {
    systemGroup.innerHTML = ""; // 前の星を消す

    const d = new Date(simulatedTimeMs);
    document.getElementById('date-display').innerText = `${d.getFullYear()}年 ${d.getMonth()+1}月 ${d.getDate()}日`;
    statusBar.innerText = `観測日時: ${d.toLocaleString()} (パラオ視点：地球から外側を見る)`;

    // 太陽（中心）
    const sun = document.createElementNS(svgNS, "circle");
    sun.setAttribute("cx", 0); sun.setAttribute("cy", 0); sun.setAttribute("r", 30);
    sun.setAttribute("fill", "#fbbf24"); // 黄金色
    sun.style.filter = "drop-shadow(0 0 15px rgba(251, 191, 36, 0.8))"; // 光彩
    systemGroup.appendChild(sun);

    // 惑星の定義 (軌道半径r, 公転周期, 基準日の位置ズレ)
    // ※今回は視覚的なプロトタイプとして完全な円軌道として描画します
    const planets = [
        { name: "水星", color: "#9ca3af", r: 120, period: 87.97, phase: 180 },
        { name: "金星", color: "#fef08a", r: 250, period: 224.70, phase: 90 },
        { name: "地球", color: "#38bdf8", r: 450, period: 365.25, phase: 280 }
    ];

    let earthPt = {x:0, y:0};

    planets.forEach(p => {
        // 軌道の線
        const orbit = document.createElementNS(svgNS, "circle");
        orbit.setAttribute("cx", 0); orbit.setAttribute("cy", 0); orbit.setAttribute("r", p.r);
        orbit.setAttribute("fill", "none"); orbit.setAttribute("stroke", "rgba(255, 255, 255, 0.15)");
        orbit.setAttribute("stroke-width", "1"); orbit.setAttribute("stroke-dasharray", "4,4");
        systemGroup.appendChild(orbit);

        // 惑星の現在位置を計算
        const angle = getPlanetLongitude(simulatedTimeMs, p.period, p.phase);
        const pt = polarToCartesian(p.r, angle);
        
        if (p.name === "地球") earthPt = pt;

        // 惑星の点
        const planetDot = document.createElementNS(svgNS, "circle");
        planetDot.setAttribute("cx", pt.x); planetDot.setAttribute("cy", pt.y);
        planetDot.setAttribute("r", p.name === "地球" ? 10 : 8);
        planetDot.setAttribute("fill", p.color);
        systemGroup.appendChild(planetDot);

        // 惑星の名前
        const label = document.createElementNS(svgNS, "text");
        label.setAttribute("x", pt.x + 15); label.setAttribute("y", pt.y);
        label.setAttribute("fill", p.color); label.setAttribute("font-size", "12");
        label.setAttribute("font-family", "'Shippori Mincho', serif");
        label.textContent = p.name;
        systemGroup.appendChild(label);
    });

    // ★ 地球からの「視線（Line of Sight）」を描画（夜の方向を示す）
    const sightLine = document.createElementNS(svgNS, "line");
    // 地球から、太陽とは逆方向（外側）へ直線を引く
    const sightAngle = Math.atan2(earthPt.y, earthPt.x) * 180 / Math.PI + 90; 
    const pEnd = polarToCartesian(850, sightAngle);

    sightLine.setAttribute("x1", earthPt.x); sightLine.setAttribute("y1", earthPt.y);
    sightLine.setAttribute("x2", pEnd.x); sightLine.setAttribute("y2", pEnd.y);
    sightLine.setAttribute("stroke", "rgba(56, 189, 248, 0.6)");
    sightLine.setAttribute("stroke-width", "1.5");
    sightLine.setAttribute("stroke-dasharray", "5,5");
    systemGroup.appendChild(sightLine);
}

initAstrolabe();
