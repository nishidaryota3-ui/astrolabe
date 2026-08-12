// script.js (Astrolabe V4: 宇宙の幾何学エンジン - Venus Rose & Resonance)

const container = document.getElementById('container');
const statusBar = document.getElementById('status-bar');
const svgNS = "http://www.w3.org/2000/svg";

let viewBox = { x: -1000, y: -1000, w: 2000, h: 2000 };
let isDragging = false;
let startDrag = { x: 0, y: 0 };

let svg, masterGroup, traceGroup, systemGroup;

let simulatedTimeMs = new Date("2026-08-12T12:00:00Z").getTime();
let autoPlayInterval = null;
let isTracing = false;

const zodiacSigns = [
    { name: "Aries", jp: "牡羊座", symbol: "♈" }, { name: "Taurus", jp: "牡牛座", symbol: "♉" },
    { name: "Gemini", jp: "双子座", symbol: "♊" }, { name: "Cancer", jp: "蟹座", symbol: "♋" },
    { name: "Leo", jp: "獅子座", symbol: "♌" }, { name: "Virgo", jp: "乙女座", symbol: "♍" },
    { name: "Libra", jp: "天秤座", symbol: "♎" }, { name: "Scorpio", jp: "蠍座", symbol: "♏" },
    { name: "Sagittarius", jp: "射手座", symbol: "♐" }, { name: "Capricorn", jp: "山羊座", symbol: "♑" },
    { name: "Aquarius", jp: "水瓶座", symbol: "♒" }, { name: "Pisces", jp: "魚座", symbol: "♓" }
];

function initAstrolabe() {
    container.innerHTML = "";
    
    // UI
    const uiDiv = document.createElement('div');
    uiDiv.style = "position:fixed; top:20px; left:20px; background:rgba(15,23,42,0.85); border:1px solid #d4af37; padding:15px; border-radius:10px; color:#fff; z-index:100; backdrop-filter:blur(5px); display:flex; flex-direction:column; gap:10px;";
    uiDiv.innerHTML = `
        <div style="font-family:'Cinzel', serif; color:#d4af37; font-size:18px; text-align:center;">TIME ENGINE</div>
        <div id="date-display" style="font-family:'Shippori Mincho', serif; font-size:18px; text-align:center; font-weight:bold;"></div>
        
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <button id="prev-day-btn" style="background:#1e293b; border:1px solid #d4af37; color:#d4af37; padding:5px 10px; border-radius:5px; cursor:pointer; flex:1;">◀ 1日</button>
            <button id="next-day-btn" style="background:#1e293b; border:1px solid #d4af37; color:#d4af37; padding:5px 10px; border-radius:5px; cursor:pointer; flex:1;">1日 ▶</button>
        </div>

        <button id="auto-play-btn" style="background:rgba(212,175,55,0.2); border:1px solid #d4af37; color:#d4af37; padding:8px; border-radius:5px; cursor:pointer; font-weight:bold; letter-spacing:2px;">▶ 自動航行 (AUTO PLAY)</button>
        
        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:14px; margin-top:5px; color:#f8fafc;">
            <input type="checkbox" id="trace-checkbox" style="accent-color:#d4af37; width:16px; height:16px;">
            地球と金星の軌跡を描画する
        </label>

        <button id="clear-trace-btn" style="padding:4px; background:transparent; border:1px dotted #8b949e; color:#8b949e; border-radius:5px; cursor:pointer; font-size:12px;">軌跡を消去</button>
        <button id="reset-btn" style="margin-top:5px; padding:5px; background:transparent; border:1px solid #8b949e; color:#8b949e; border-radius:5px; cursor:pointer;">現在時間に戻る</button>
    `;
    document.body.appendChild(uiDiv);

    svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
    svg.style.width = "100vw";
    svg.style.height = "100vh";
    svg.style.cursor = "grab";

    masterGroup = document.createElementNS(svgNS, "g");
    traceGroup = document.createElementNS(svgNS, "g");  // 軌跡を描画する専用レイヤー
    systemGroup = document.createElementNS(svgNS, "g"); // 星が動くレイヤー
    
    svg.appendChild(masterGroup);
    svg.appendChild(traceGroup);
    svg.appendChild(systemGroup);
    container.appendChild(svg);

    drawOuterRim();
    drawZodiacRing();

    // イベントリスナー
    const baseTime = new Date().getTime();

    document.getElementById('prev-day-btn').addEventListener('click', () => { stepTime(-1); });
    document.getElementById('next-day-btn').addEventListener('click', () => { stepTime(1); });
    
    document.getElementById('reset-btn').addEventListener('click', () => {
        simulatedTimeMs = baseTime;
        traceGroup.innerHTML = "";
        updateSolarSystem();
    });

    document.getElementById('clear-trace-btn').addEventListener('click', () => { traceGroup.innerHTML = ""; });

    document.getElementById('trace-checkbox').addEventListener('change', (e) => { isTracing = e.target.checked; });

    const autoPlayBtn = document.getElementById('auto-play-btn');
    autoPlayBtn.addEventListener('click', () => {
        if (autoPlayInterval) {
            clearInterval(autoPlayInterval);
            autoPlayInterval = null;
            autoPlayBtn.innerHTML = "▶ 自動航行 (AUTO PLAY)";
            autoPlayBtn.style.background = "rgba(212,175,55,0.2)";
        } else {
            // 1秒間に約60回、時間を3日ずつ進める（猛スピード航行）
            autoPlayInterval = setInterval(() => { stepTime(3); }, 16);
            autoPlayBtn.innerHTML = "⏸ 停止 (STOP)";
            autoPlayBtn.style.background = "rgba(212,175,55,0.5)";
        }
    });

    // ズーム・パン
    svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;
        const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
        viewBox.w *= zoomFactor; viewBox.h *= zoomFactor;
        viewBox.x = svgP.x - (svgP.x - viewBox.x) * zoomFactor; viewBox.y = svgP.y - (svgP.y - viewBox.y) * zoomFactor;
        svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
    }, { passive: false });

    svg.addEventListener('mousedown', (e) => {
        isDragging = true; svg.style.cursor = "grabbing"; startDrag = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = startDrag.x - e.clientX; const dy = startDrag.y - e.clientY;
        viewBox.x += dx * (viewBox.w / window.innerWidth); viewBox.y += dy * (viewBox.h / window.innerHeight);
        svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
        startDrag = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mouseup', () => { isDragging = false; svg.style.cursor = "grab"; });

    updateSolarSystem();
}

function polarToCartesian(r, angleDeg) {
    const rad = (angleDeg - 90) * Math.PI / 180.0;
    return { x: r * Math.cos(rad), y: r * Math.sin(rad) };
}

function drawOuterRim() {
    const rim = document.createElementNS(svgNS, "circle");
    rim.setAttribute("cx", 0); rim.setAttribute("cy", 0); rim.setAttribute("r", 900);
    rim.setAttribute("fill", "none"); rim.setAttribute("stroke", "rgba(212, 175, 55, 0.8)"); rim.setAttribute("stroke-width", "4");
    masterGroup.appendChild(rim);
}

function drawZodiacRing() {
    const rIn = 700; const rOut = 850;
    zodiacSigns.forEach((sign, i) => {
        const startAngle = i * 30; const midAngle = startAngle + 15;
        const pIn = polarToCartesian(rIn, startAngle); const pOut = polarToCartesian(rOut, startAngle);
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", pIn.x); line.setAttribute("y1", pIn.y); line.setAttribute("x2", pOut.x); line.setAttribute("y2", pOut.y);
        line.setAttribute("stroke", "rgba(212, 175, 55, 0.3)"); line.setAttribute("stroke-width", "1");
        masterGroup.appendChild(line);

        const ptSymbol = polarToCartesian(rIn + 50, midAngle);
        const textSym = document.createElementNS(svgNS, "text");
        textSym.setAttribute("x", ptSymbol.x); textSym.setAttribute("y", ptSymbol.y);
        textSym.setAttribute("text-anchor", "middle"); textSym.setAttribute("dominant-baseline", "central");
        textSym.setAttribute("fill", "rgba(241, 245, 249, 0.7)"); textSym.setAttribute("font-size", "36");
        textSym.setAttribute("transform", `rotate(${midAngle}, ${ptSymbol.x}, ${ptSymbol.y})`);
        textSym.textContent = sign.symbol;
        masterGroup.appendChild(textSym);

        const ptName = polarToCartesian(rIn + 110, midAngle);
        const textName = document.createElementNS(svgNS, "text");
        textName.setAttribute("x", ptName.x); textName.setAttribute("y", ptName.y);
        textName.setAttribute("text-anchor", "middle"); textName.setAttribute("dominant-baseline", "central");
        textName.setAttribute("fill", "#d4af37"); textName.setAttribute("font-size", "16");
        textName.setAttribute("font-family", "'Shippori Mincho', serif"); textName.setAttribute("font-weight", "bold");
        textName.setAttribute("transform", `rotate(${midAngle}, ${ptName.x}, ${ptName.y})`);
        textName.textContent = sign.jp;
        masterGroup.appendChild(textName);
    });
}

function getPlanetLongitude(timeMs, orbitalPeriodDays, phaseOffsetDeg) {
    const epochMs = new Date("2026-01-01T00:00:00Z").getTime();
    const elapsedDays = (timeMs - epochMs) / (86400000);
    let lon = (phaseOffsetDeg + elapsedDays * (360 / orbitalPeriodDays)) % 360;
    return lon < 0 ? lon + 360 : lon;
}
function getLunarLongitude(timeMs) {
    let jd = timeMs / 86400000 + 2440587.5;
    let T = (jd - 2451545.0) / 36525;
    let Lp = 218.3164477 + 481267.88123421 * T; 
    let res = Lp % 360;
    return res < 0 ? res + 360 : res;
}

function stepTime(days) {
    simulatedTimeMs += days * 86400000;
    updateSolarSystem();
}

function updateSolarSystem() {
    systemGroup.innerHTML = ""; 
    const d = new Date(simulatedTimeMs);
    document.getElementById('date-display').innerText = `${d.getFullYear()}年 ${d.getMonth()+1}月 ${d.getDate()}日`;
    
    // 共鳴フラッシュの判定のために、角度を先に計算する
    const earthAngle = getPlanetLongitude(simulatedTimeMs, 365.25, 280);
    const venusAngle = getPlanetLongitude(simulatedTimeMs, 224.70, 90);
    const mercuryAngle = getPlanetLongitude(simulatedTimeMs, 87.97, 180);
    const lunarAngle = getLunarLongitude(simulatedTimeMs);
    const solarAngleFromEarth = (earthAngle + 180) % 360;

    const earthPt = polarToCartesian(500, earthAngle);
    const venusPt = polarToCartesian(300, venusAngle);
    
    // ★ 軌跡描画機能（金星と地球の幾何学）
    if (isTracing) {
        const traceLine = document.createElementNS(svgNS, "line");
        traceLine.setAttribute("x1", earthPt.x); traceLine.setAttribute("y1", earthPt.y);
        traceLine.setAttribute("x2", venusPt.x); traceLine.setAttribute("y2", venusPt.y);
        traceLine.setAttribute("stroke", "rgba(254, 240, 138, 0.05)"); // 非常に薄い金星の色
        traceLine.setAttribute("stroke-width", "0.5");
        traceGroup.appendChild(traceLine);
    }

    // ★ 共鳴フラッシュ（太陽・地球・月の直列判定）
    const angleDiff = Math.abs(lunarAngle - solarAngleFromEarth);
    // 角度差が非常に小さい（新月）、または180度に近い（満月）の場合
    const isSyzygy = (angleDiff < 5 || angleDiff > 355) || (Math.abs(angleDiff - 180) < 5);
    
    if (isSyzygy) {
        statusBar.innerText = `観測日時: ${d.toLocaleString()} ｜ ⚠️ 太陽・地球・月が直列しています（大潮 / ピークエネルギー）`;
        statusBar.style.color = "#fbbf24";
        // 宇宙を貫く黄金のライン
        const flashLine = document.createElementNS(svgNS, "line");
        const fEnd1 = polarToCartesian(900, earthAngle);
        const fEnd2 = polarToCartesian(900, earthAngle + 180);
        flashLine.setAttribute("x1", fEnd1.x); flashLine.setAttribute("y1", fEnd1.y);
        flashLine.setAttribute("x2", fEnd2.x); flashLine.setAttribute("y2", fEnd2.y);
        flashLine.setAttribute("stroke", "rgba(251, 191, 36, 0.3)");
        flashLine.setAttribute("stroke-width", "4");
        systemGroup.appendChild(flashLine);
    } else {
        statusBar.innerText = `観測日時: ${d.toLocaleString()} ｜ 宇宙の幾何学を計算中...`;
        statusBar.style.color = "#d4af37";
    }

    // 太陽
    const sun = document.createElementNS(svgNS, "circle");
    sun.setAttribute("cx", 0); sun.setAttribute("cy", 0); sun.setAttribute("r", 40);
    sun.setAttribute("fill", "#fbbf24");
    sun.style.filter = "drop-shadow(0 0 25px rgba(251, 191, 36, 0.9))"; 
    systemGroup.appendChild(sun);

    const planets = [
        { name: "水星", color: "#9ca3af", pt: polarToCartesian(160, mercuryAngle), rLine: 160, size: 8 },
        { name: "金星", color: "#fef08a", pt: venusPt, rLine: 300, size: 12 },
        { name: "地球", color: "#38bdf8", pt: earthPt, rLine: 500, size: 14 }
    ];

    planets.forEach(p => {
        // 軌道
        const orbit = document.createElementNS(svgNS, "circle");
        orbit.setAttribute("cx", 0); orbit.setAttribute("cy", 0); orbit.setAttribute("r", p.rLine);
        orbit.setAttribute("fill", "none"); orbit.setAttribute("stroke", "rgba(255, 255, 255, 0.15)");
        orbit.setAttribute("stroke-width", "1"); orbit.setAttribute("stroke-dasharray", "4,4");
        systemGroup.appendChild(orbit);

        if (p.name !== "地球") {
            const planetDot = document.createElementNS(svgNS, "circle");
            planetDot.setAttribute("cx", p.pt.x); planetDot.setAttribute("cy", p.pt.y);
            planetDot.setAttribute("r", p.size); planetDot.setAttribute("fill", p.color);
            systemGroup.appendChild(planetDot);

            const label = document.createElementNS(svgNS, "text");
            label.setAttribute("x", p.pt.x + p.size + 8); label.setAttribute("y", p.pt.y);
            label.setAttribute("fill", "#f8fafc"); label.setAttribute("font-size", "16");
            label.setAttribute("font-family", "'Shippori Mincho', serif"); label.setAttribute("dominant-baseline", "central");
            label.textContent = p.name;
            systemGroup.appendChild(label);
        }
    });

    // 地球と月のシステム
    const moonOrbitRadius = 45;
    const tideStretch = Math.cos(angleDiff * 2 * Math.PI / 180); 
    const tideRadiusLong = 22 + (tideStretch * 8); 
    const tideRadiusShort = 18 - (tideStretch * 4);

    const tideAura = document.createElementNS(svgNS, "ellipse");
    tideAura.setAttribute("cx", earthPt.x); tideAura.setAttribute("cy", earthPt.y);
    tideAura.setAttribute("rx", tideRadiusShort); tideAura.setAttribute("ry", tideRadiusLong); 
    tideAura.setAttribute("fill", "rgba(14, 165, 233, 0.2)");
    tideAura.setAttribute("stroke", isSyzygy ? "rgba(251, 191, 36, 0.8)" : "rgba(14, 165, 233, 0.6)"); // 直列時は黄金に
    tideAura.setAttribute("stroke-width", isSyzygy ? "2.5" : "1.5");
    tideAura.setAttribute("transform", `rotate(${lunarAngle}, ${earthPt.x}, ${earthPt.y})`);
    systemGroup.appendChild(tideAura);

    const earthDot = document.createElementNS(svgNS, "circle");
    earthDot.setAttribute("cx", earthPt.x); earthDot.setAttribute("cy", earthPt.y);
    earthDot.setAttribute("r", 14); earthDot.setAttribute("fill", "#38bdf8");
    systemGroup.appendChild(earthDot);

    const earthLabel = document.createElementNS(svgNS, "text");
    earthLabel.setAttribute("x", earthPt.x + 25); earthLabel.setAttribute("y", earthPt.y);
    earthLabel.setAttribute("fill", "#f8fafc"); earthLabel.setAttribute("font-size", "18");
    earthLabel.setAttribute("font-weight", "bold"); earthLabel.setAttribute("font-family", "'Shippori Mincho', serif");
    earthLabel.setAttribute("dominant-baseline", "central");
    earthLabel.textContent = "地球";
    systemGroup.appendChild(earthLabel);

    const moonOrbit = document.createElementNS(svgNS, "circle");
    moonOrbit.setAttribute("cx", earthPt.x); moonOrbit.setAttribute("cy", earthPt.y);
    moonOrbit.setAttribute("r", moonOrbitRadius);
    moonOrbit.setAttribute("fill", "none"); moonOrbit.setAttribute("stroke", "rgba(255, 255, 255, 0.2)");
    moonOrbit.setAttribute("stroke-width", "0.5"); moonOrbit.setAttribute("stroke-dasharray", "2,2");
    systemGroup.appendChild(moonOrbit);

    const lunarRad = (lunarAngle - 90) * Math.PI / 180.0;
    const moonPt = { x: earthPt.x + moonOrbitRadius * Math.cos(lunarRad), y: earthPt.y + moonOrbitRadius * Math.sin(lunarRad) };
    const moonDot = document.createElementNS(svgNS, "circle");
    moonDot.setAttribute("cx", moonPt.x); moonDot.setAttribute("cy", moonPt.y);
    moonDot.setAttribute("r", 5); moonDot.setAttribute("fill", "#e2e8f0");
    systemGroup.appendChild(moonDot);

    const sightLine = document.createElementNS(svgNS, "line");
    const sightAngle = Math.atan2(earthPt.y, earthPt.x) * 180 / Math.PI + 90; 
    const pEnd = polarToCartesian(850, sightAngle);
    sightLine.setAttribute("x1", earthPt.x); sightLine.setAttribute("y1", earthPt.y);
    sightLine.setAttribute("x2", pEnd.x); sightLine.setAttribute("y2", pEnd.y);
    sightLine.setAttribute("stroke", "rgba(255, 255, 255, 0.3)");
    sightLine.setAttribute("stroke-width", "1"); sightLine.setAttribute("stroke-dasharray", "5,5");
    systemGroup.appendChild(sightLine);
}

initAstrolabe();
