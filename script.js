// script.js (Astrolabe V6: 古典七曜 - 火星・木星・土星の追加)

const container = document.getElementById('container');
const statusBar = document.getElementById('status-bar');
const svgNS = "http://www.w3.org/2000/svg";

let viewBox = { x: -1100, y: -1100, w: 2200, h: 2200 };
let isDragging = false;
let startDrag = { x: 0, y: 0 };

let svg, masterGroup, traceGroup, systemGroup;

let simulatedTimeMs = new Date("2026-08-12T20:00:00Z").getTime(); 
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

const mansions = [
    { name: "婁", color: "#b0b0b0" }, { name: "胃", color: "#b0b0b0" }, { name: "昴", color: "#b0b0b0" },
    { name: "畢", color: "#b0b0b0" }, { name: "觜", color: "#b0b0b0" }, { name: "参", color: "#b0b0b0" }, { name: "井", color: "#b0b0b0" },
    { name: "鬼", color: "#fb7185" }, { name: "柳", color: "#fb7185" }, { name: "星", color: "#fb7185" },
    { name: "張", color: "#fb7185" }, { name: "翼", color: "#fb7185" }, { name: "軫", color: "#fb7185" },
    { name: "角", color: "#38bdf8" }, { name: "亢", color: "#38bdf8" }, { name: "氐", color: "#38bdf8" },
    { name: "房", color: "#38bdf8" }, { name: "心", color: "#38bdf8" }, { name: "尾", color: "#38bdf8" }, { name: "箕", color: "#38bdf8" },
    { name: "斗", color: "#c084fc" }, { name: "女", color: "#c084fc" }, { name: "虚", color: "#c084fc" },
    { name: "危", color: "#c084fc" }, { name: "室", color: "#c084fc" }, { name: "壁", color: "#c084fc" }, { name: "奎", color: "#c084fc" }
];

function initAstrolabe() {
    container.innerHTML = "";
    
    // UI
    const uiDiv = document.createElement('div');
    uiDiv.style = "position:fixed; top:20px; left:20px; background:rgba(15,23,42,0.85); border:1px solid #d4af37; padding:15px; border-radius:10px; color:#fff; z-index:100; backdrop-filter:blur(5px); display:flex; flex-direction:column; gap:10px;";
    uiDiv.innerHTML = `
        <div style="font-family:'Cinzel', serif; color:#d4af37; font-size:18px; text-align:center;">TIME ENGINE</div>
        <div id="date-display" style="font-family:'Shippori Mincho', serif; font-size:16px; text-align:center; font-weight:bold; color:#f8fafc;"></div>
        
        <div style="display:flex; justify-content:space-between; gap:5px;">
            <button id="prev-day-btn" style="background:#1e293b; border:1px solid #d4af37; color:#d4af37; padding:4px 8px; border-radius:4px; cursor:pointer; flex:1; font-size:12px;">◀ 1日</button>
            <button id="next-day-btn" style="background:#1e293b; border:1px solid #d4af37; color:#d4af37; padding:4px 8px; border-radius:4px; cursor:pointer; flex:1; font-size:12px;">1日 ▶</button>
        </div>
        <div style="display:flex; justify-content:space-between; gap:5px;">
            <button id="prev-hour-btn" style="background:#0f172a; border:1px solid #38bdf8; color:#38bdf8; padding:4px 8px; border-radius:4px; cursor:pointer; flex:1; font-size:12px;">◀ 1時間</button>
            <button id="next-hour-btn" style="background:#0f172a; border:1px solid #38bdf8; color:#38bdf8; padding:4px 8px; border-radius:4px; cursor:pointer; flex:1; font-size:12px;">1時間 ▶</button>
        </div>

        <button id="auto-play-btn" style="margin-top:5px; background:rgba(212,175,55,0.2); border:1px solid #d4af37; color:#d4af37; padding:8px; border-radius:5px; cursor:pointer; font-weight:bold; letter-spacing:1px;">▶ 自動航行 (AUTO PLAY)</button>
        
        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; margin-top:5px; color:#f8fafc;">
            <input type="checkbox" id="trace-checkbox" style="accent-color:#d4af37; width:14px; height:14px;">
            全惑星の軌跡を描画する
        </label>

        <div style="display:flex; justify-content:space-between; margin-top:5px;">
            <button id="clear-trace-btn" style="padding:4px 8px; background:transparent; border:1px dotted #8b949e; color:#8b949e; border-radius:5px; cursor:pointer; font-size:11px;">軌跡を消去</button>
            <button id="reset-btn" style="padding:4px 8px; background:transparent; border:1px solid #8b949e; color:#8b949e; border-radius:5px; cursor:pointer; font-size:11px;">現在時間に戻る</button>
        </div>
    `;
    document.body.appendChild(uiDiv);

    svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
    svg.style.width = "100vw";
    svg.style.height = "100vh";
    svg.style.cursor = "grab";

    masterGroup = document.createElementNS(svgNS, "g");
    traceGroup = document.createElementNS(svgNS, "g");
    systemGroup = document.createElementNS(svgNS, "g");
    
    svg.appendChild(masterGroup);
    svg.appendChild(traceGroup);
    svg.appendChild(systemGroup);
    container.appendChild(svg);

    drawOuterRim();
    drawZodiacRing();
    drawMansionsRing();

    const baseTime = new Date().getTime();

    document.getElementById('prev-day-btn').addEventListener('click', () => { stepTime(-24); });
    document.getElementById('next-day-btn').addEventListener('click', () => { stepTime(24); });
    document.getElementById('prev-hour-btn').addEventListener('click', () => { stepTime(-1); });
    document.getElementById('next-hour-btn').addEventListener('click', () => { stepTime(1); });
    
    document.getElementById('reset-btn').addEventListener('click', () => {
        simulatedTimeMs = baseTime; traceGroup.innerHTML = ""; updateSolarSystem();
    });
    document.getElementById('clear-trace-btn').addEventListener('click', () => { traceGroup.innerHTML = ""; });
    document.getElementById('trace-checkbox').addEventListener('change', (e) => { isTracing = e.target.checked; });

    const autoPlayBtn = document.getElementById('auto-play-btn');
    autoPlayBtn.addEventListener('click', () => {
        if (autoPlayInterval) {
            clearInterval(autoPlayInterval); autoPlayInterval = null;
            autoPlayBtn.innerHTML = "▶ 自動航行 (AUTO PLAY)"; autoPlayBtn.style.background = "rgba(212,175,55,0.2)";
        } else {
            // 木星や土星の動きを見るため、自動航行のスピードを少し上げました（1フレームで5日進む）
            autoPlayInterval = setInterval(() => { stepTime(120); }, 16); 
            autoPlayBtn.innerHTML = "⏸ 停止 (STOP)"; autoPlayBtn.style.background = "rgba(212,175,55,0.5)";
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
    svg.addEventListener('mousedown', (e) => { isDragging = true; svg.style.cursor = "grabbing"; startDrag = { x: e.clientX, y: e.clientY }; });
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
    rim.setAttribute("cx", 0); rim.setAttribute("cy", 0); rim.setAttribute("r", 970);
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
    });
}

function drawMansionsRing() {
    const rIn = 850; const rOut = 950;
    const segmentAngle = 360 / 27; 

    mansions.forEach((mansion, i) => {
        const startAngle = i * segmentAngle;
        const midAngle = startAngle + (segmentAngle / 2);

        const pIn = polarToCartesian(rIn, startAngle); const pOut = polarToCartesian(rOut, startAngle);
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", pIn.x); line.setAttribute("y1", pIn.y); line.setAttribute("x2", pOut.x); line.setAttribute("y2", pOut.y);
        line.setAttribute("stroke", mansion.color); line.setAttribute("stroke-width", "0.5"); line.setAttribute("opacity", "0.4");
        masterGroup.appendChild(line);

        const ptName = polarToCartesian(rIn + 50, midAngle);
        const textName = document.createElementNS(svgNS, "text");
        textName.setAttribute("x", ptName.x); textName.setAttribute("y", ptName.y);
        textName.setAttribute("text-anchor", "middle"); textName.setAttribute("dominant-baseline", "central");
        textName.setAttribute("fill", mansion.color); textName.setAttribute("font-size", "14");
        textName.setAttribute("font-family", "'Shippori Mincho', serif");
        textName.setAttribute("transform", `rotate(${midAngle}, ${ptName.x}, ${ptName.y})`);
        textName.textContent = mansion.name;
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

function stepTime(hours) {
    simulatedTimeMs += hours * 60 * 60 * 1000;
    updateSolarSystem();
}

function updateSolarSystem() {
    systemGroup.innerHTML = ""; 
    const d = new Date(simulatedTimeMs);
    
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    document.getElementById('date-display').innerText = `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日 ${hours}:${mins}`;
    
    // 全惑星の軌道半径と周期（半径は12星座リング内に収まるよう圧縮調整）
    const planets = [
        { name: "水星", color: "#9ca3af", rLine: 100, period: 87.97, phase: 180, size: 6 },
        { name: "金星", color: "#fef08a", rLine: 180, period: 224.70, phase: 90, size: 10 },
        { name: "地球", color: "#38bdf8", rLine: 280, period: 365.25, phase: 280, size: 12 },
        { name: "火星", color: "#ef4444", rLine: 380, period: 686.98, phase: 45, size: 8 },    // 闘争・活力
        { name: "木星", color: "#fb923c", rLine: 500, period: 4332.59, phase: 110, size: 18 }, // 拡大・幸運
        { name: "土星", color: "#fcd34d", rLine: 620, period: 10759.22, phase: 340, size: 16 } // 試練・時代
    ];

    // 全惑星の現在位置を計算
    planets.forEach(p => {
        p.angle = getPlanetLongitude(simulatedTimeMs, p.period, p.phase);
        p.pt = polarToCartesian(p.rLine, p.angle);
    });

    const earthP = planets.find(p => p.name === "地球");
    const lunarAngle = getLunarLongitude(simulatedTimeMs);
    const solarAngleFromEarth = (earthP.angle + 180) % 360;

    // ★ 軌跡描画機能（全惑星間を薄い糸で結ぶ）
    if (isTracing) {
        for(let i = 0; i < planets.length - 1; i++) {
            const traceLine = document.createElementNS(svgNS, "line");
            traceLine.setAttribute("x1", planets[i].pt.x); traceLine.setAttribute("y1", planets[i].pt.y);
            traceLine.setAttribute("x2", planets[i+1].pt.x); traceLine.setAttribute("y2", planets[i+1].pt.y);
            traceLine.setAttribute("stroke", "rgba(255, 255, 255, 0.03)"); // さらに薄く
            traceLine.setAttribute("stroke-width", "0.5");
            traceGroup.appendChild(traceLine);
        }
    }

    const angleDiff = Math.abs(lunarAngle - solarAngleFromEarth);
    const isSyzygy = (angleDiff < 5 || angleDiff > 355) || (Math.abs(angleDiff - 180) < 5);
    
    if (isSyzygy) {
        statusBar.innerText = `⚠️ 太陽・地球・月が直列（大潮・重力共鳴）`;
        statusBar.style.color = "#fbbf24";
        const flashLine = document.createElementNS(svgNS, "line");
        const fEnd1 = polarToCartesian(970, earthP.angle);
        const fEnd2 = polarToCartesian(970, earthP.angle + 180);
        flashLine.setAttribute("x1", fEnd1.x); flashLine.setAttribute("y1", fEnd1.y);
        flashLine.setAttribute("x2", fEnd2.x); flashLine.setAttribute("y2", fEnd2.y);
        flashLine.setAttribute("stroke", "rgba(251, 191, 36, 0.2)"); flashLine.setAttribute("stroke-width", "4");
        systemGroup.appendChild(flashLine);
    } else {
        statusBar.innerText = `ドラッグで移動、ホイールで拡大縮小`;
        statusBar.style.color = "#d4af37";
    }

    // 太陽
    const sun = document.createElementNS(svgNS, "circle");
    sun.setAttribute("cx", 0); sun.setAttribute("cy", 0); sun.setAttribute("r", 30);
    sun.setAttribute("fill", "#fbbf24"); sun.style.filter = "drop-shadow(0 0 20px rgba(251, 191, 36, 0.9))"; 
    systemGroup.appendChild(sun);

    // 惑星の描画
    planets.forEach(p => {
        const orbit = document.createElementNS(svgNS, "circle");
        orbit.setAttribute("cx", 0); orbit.setAttribute("cy", 0); orbit.setAttribute("r", p.rLine);
        orbit.setAttribute("fill", "none"); orbit.setAttribute("stroke", "rgba(255, 255, 255, 0.1)");
        orbit.setAttribute("stroke-width", "1"); orbit.setAttribute("stroke-dasharray", "4,4");
        systemGroup.appendChild(orbit);

        if (p.name === "土星") {
            // 土星の環を描画
            const ring = document.createElementNS(svgNS, "ellipse");
            ring.setAttribute("cx", p.pt.x); ring.setAttribute("cy", p.pt.y);
            ring.setAttribute("rx", p.size * 2); ring.setAttribute("ry", p.size * 0.6);
            ring.setAttribute("fill", "none"); ring.setAttribute("stroke", p.color);
            ring.setAttribute("stroke-width", "2"); ring.setAttribute("transform", `rotate(${p.angle - 45}, ${p.pt.x}, ${p.pt.y})`);
            systemGroup.appendChild(ring);
        }

        if (p.name !== "地球") {
            const planetDot = document.createElementNS(svgNS, "circle");
            planetDot.setAttribute("cx", p.pt.x); planetDot.setAttribute("cy", p.pt.y);
            planetDot.setAttribute("r", p.size); planetDot.setAttribute("fill", p.color);
            systemGroup.appendChild(planetDot);

            const label = document.createElementNS(svgNS, "text");
            label.setAttribute("x", p.pt.x + p.size + 6); label.setAttribute("y", p.pt.y);
            label.setAttribute("fill", "#8b949e"); label.setAttribute("font-size", "14");
            label.setAttribute("font-family", "'Shippori Mincho', serif"); label.setAttribute("dominant-baseline", "central");
            label.textContent = p.name;
            systemGroup.appendChild(label);
        }
    });

    // 地球と月のシステム
    const moonOrbitRadius = 35;
    const tideStretch = Math.cos(angleDiff * 2 * Math.PI / 180); 
    const tideRadiusLong = 20 + (tideStretch * 6); 
    const tideRadiusShort = 16 - (tideStretch * 3);

    const tideAura = document.createElementNS(svgNS, "ellipse");
    tideAura.setAttribute("cx", earthP.pt.x); tideAura.setAttribute("cy", earthP.pt.y);
    tideAura.setAttribute("rx", tideRadiusShort); tideAura.setAttribute("ry", tideRadiusLong); 
    tideAura.setAttribute("fill", "rgba(14, 165, 233, 0.2)");
    tideAura.setAttribute("stroke", isSyzygy ? "rgba(251, 191, 36, 0.8)" : "rgba(14, 165, 233, 0.6)");
    tideAura.setAttribute("stroke-width", isSyzygy ? "2" : "1.5");
    tideAura.setAttribute("transform", `rotate(${lunarAngle}, ${earthP.pt.x}, ${earthP.pt.y})`);
    systemGroup.appendChild(tideAura);

    const earthDot = document.createElementNS(svgNS, "circle");
    earthDot.setAttribute("cx", earthP.pt.x); earthDot.setAttribute("cy", earthP.pt.y);
    earthDot.setAttribute("r", 12); earthDot.setAttribute("fill", "#38bdf8");
    systemGroup.appendChild(earthDot);

    const moonOrbit = document.createElementNS(svgNS, "circle");
    moonOrbit.setAttribute("cx", earthP.pt.x); moonOrbit.setAttribute("cy", earthP.pt.y);
    moonOrbit.setAttribute("r", moonOrbitRadius);
    moonOrbit.setAttribute("fill", "none"); moonOrbit.setAttribute("stroke", "rgba(255, 255, 255, 0.2)");
    moonOrbit.setAttribute("stroke-width", "0.5"); moonOrbit.setAttribute("stroke-dasharray", "2,2");
    systemGroup.appendChild(moonOrbit);

    const lunarRad = (lunarAngle - 90) * Math.PI / 180.0;
    const moonPt = { x: earthP.pt.x + moonOrbitRadius * Math.cos(lunarRad), y: earthP.pt.y + moonOrbitRadius * Math.sin(lunarRad) };
    const moonDot = document.createElementNS(svgNS, "circle");
    moonDot.setAttribute("cx", moonPt.x); moonDot.setAttribute("cy", moonPt.y);
    moonDot.setAttribute("r", 4); moonDot.setAttribute("fill", "#e2e8f0");
    systemGroup.appendChild(moonDot);

    // サーチライト（地平線より上の視界）
    const timeHours = d.getHours() + (d.getMinutes() / 60);
    const zenithAngle = solarAngleFromEarth + ((timeHours - 12) * 15); 
    
    const viewSpread = 70; 
    const pLeft = polarToCartesian(970, zenithAngle - viewSpread);
    const pRight = polarToCartesian(970, zenithAngle + viewSpread);

    const searchlight = document.createElementNS(svgNS, "path");
    const dPath = `M ${earthP.pt.x} ${earthP.pt.y} L ${pLeft.x} ${pLeft.y} A 970 970 0 0 1 ${pRight.x} ${pRight.y} Z`;
    searchlight.setAttribute("d", dPath);
    const isDaytime = (timeHours > 6 && timeHours < 18);
    searchlight.setAttribute("fill", isDaytime ? "rgba(251, 191, 36, 0.05)" : "rgba(56, 189, 248, 0.07)");
    searchlight.setAttribute("stroke", isDaytime ? "rgba(251, 191, 36, 0.3)" : "rgba(56, 189, 248, 0.4)");
    searchlight.setAttribute("stroke-width", "1"); searchlight.setAttribute("stroke-dasharray", "5,5");
    systemGroup.appendChild(searchlight);

    const zenithLine = document.createElementNS(svgNS, "line");
    const pZenith = polarToCartesian(970, zenithAngle);
    zenithLine.setAttribute("x1", earthP.pt.x); zenithLine.setAttribute("y1", earthP.pt.y);
    zenithLine.setAttribute("x2", pZenith.x); zenithLine.setAttribute("y2", pZenith.y);
    zenithLine.setAttribute("stroke", "rgba(255, 255, 255, 0.8)"); zenithLine.setAttribute("stroke-width", "1.5");
    systemGroup.appendChild(zenithLine);
}

initAstrolabe();
