// script.js (Astrolabe V3: 月と潮汐オーラ、ズーム機能、1日送りボタン追加)

const container = document.getElementById('container');
const statusBar = document.getElementById('status-bar');
const svgNS = "http://www.w3.org/2000/svg";

// 視点のズーム・パン用変数
let viewBox = { x: -1000, y: -1000, w: 2000, h: 2000 };
let isDragging = false;
let startDrag = { x: 0, y: 0 };

let svg, masterGroup, systemGroup;

// シミュレーションの「現在時間」
let simulatedTimeMs = new Date().getTime(); 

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
    
    // UI（タイムスライダー ＆ コマ送りボタン）
    const uiDiv = document.createElement('div');
    uiDiv.style = "position:fixed; top:20px; left:20px; background:rgba(15,23,42,0.85); border:1px solid #d4af37; padding:15px; border-radius:10px; color:#fff; z-index:100; backdrop-filter:blur(5px); display:flex; flex-direction:column; gap:10px;";
    uiDiv.innerHTML = `
        <div style="font-family:'Cinzel', serif; color:#d4af37; font-size:18px; text-align:center;">TIME ENGINE</div>
        <div id="date-display" style="font-family:'Shippori Mincho', serif; font-size:18px; text-align:center; font-weight:bold;"></div>
        
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <button id="prev-day-btn" style="background:#1e293b; border:1px solid #d4af37; color:#d4af37; padding:5px 10px; border-radius:5px; cursor:pointer;">◀ 1日</button>
            <button id="next-day-btn" style="background:#1e293b; border:1px solid #d4af37; color:#d4af37; padding:5px 10px; border-radius:5px; cursor:pointer;">1日 ▶</button>
        </div>

        <input type="range" id="time-slider" min="-365" max="365" value="0" style="width:200px; accent-color:#d4af37;">
        <div style="font-size:11px; color:#8b949e; text-align:center;">スライドで大きく時間を操る (±1年)</div>
        <button id="reset-btn" style="padding:5px; background:transparent; border:1px solid #d4af37; color:#d4af37; border-radius:5px; cursor:pointer;">現在時間に戻る</button>
    `;
    document.body.appendChild(uiDiv);

    // キャンバス構築
    svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
    svg.style.width = "100vw";
    svg.style.height = "100vh";
    svg.style.cursor = "grab";

    masterGroup = document.createElementNS(svgNS, "g");
    systemGroup = document.createElementNS(svgNS, "g");
    
    svg.appendChild(masterGroup);
    svg.appendChild(systemGroup);
    container.appendChild(svg);

    drawOuterRim();
    drawZodiacRing();

    // イベントリスナー（UI）
    const slider = document.getElementById('time-slider');
    const baseTime = new Date().getTime();

    slider.addEventListener('input', (e) => {
        const daysOffset = parseInt(e.target.value);
        simulatedTimeMs = baseTime + (daysOffset * 24 * 60 * 60 * 1000);
        updateSolarSystem();
    });

    document.getElementById('prev-day-btn').addEventListener('click', () => {
        simulatedTimeMs -= 24 * 60 * 60 * 1000;
        updateSolarSystem();
    });
    
    document.getElementById('next-day-btn').addEventListener('click', () => {
        simulatedTimeMs += 24 * 60 * 60 * 1000;
        updateSolarSystem();
    });

    document.getElementById('reset-btn').addEventListener('click', () => {
        slider.value = 0;
        simulatedTimeMs = baseTime;
        updateSolarSystem();
    });

    // イベントリスナー（ズーム・パン）
    svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;
        // マウス位置に向かってズーム
        const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
        viewBox.w *= zoomFactor; viewBox.h *= zoomFactor;
        viewBox.x = svgP.x - (svgP.x - viewBox.x) * zoomFactor; 
        viewBox.y = svgP.y - (svgP.y - viewBox.y) * zoomFactor;
        svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
    }, { passive: false });

    svg.addEventListener('mousedown', (e) => {
        isDragging = true;
        svg.style.cursor = "grabbing";
        startDrag = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = startDrag.x - e.clientX;
        const dy = startDrag.y - e.clientY;
        // 画面サイズ比率でピクセル移動量をSVGビューボックス移動量に変換
        viewBox.x += dx * (viewBox.w / window.innerWidth);
        viewBox.y += dy * (viewBox.h / window.innerHeight);
        svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
        startDrag = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
        isDragging = false;
        svg.style.cursor = "grab";
    });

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
        const startAngle = i * 30; const endAngle = (i + 1) * 30; const midAngle = startAngle + 15;

        // 区切り線
        const pIn = polarToCartesian(rIn, startAngle); const pOut = polarToCartesian(rOut, startAngle);
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", pIn.x); line.setAttribute("y1", pIn.y); line.setAttribute("x2", pOut.x); line.setAttribute("y2", pOut.y);
        line.setAttribute("stroke", "rgba(212, 175, 55, 0.3)"); line.setAttribute("stroke-width", "1");
        masterGroup.appendChild(line);

        // 星座記号 (♈など)
        const ptSymbol = polarToCartesian(rIn + 50, midAngle);
        const textSym = document.createElementNS(svgNS, "text");
        textSym.setAttribute("x", ptSymbol.x); textSym.setAttribute("y", ptSymbol.y);
        textSym.setAttribute("text-anchor", "middle"); textSym.setAttribute("dominant-baseline", "central");
        textSym.setAttribute("fill", "rgba(241, 245, 249, 0.7)"); textSym.setAttribute("font-size", "36");
        textSym.setAttribute("transform", `rotate(${midAngle}, ${ptSymbol.x}, ${ptSymbol.y})`);
        textSym.textContent = sign.symbol;
        masterGroup.appendChild(textSym);

        // 星座名（日本語：牡羊座など）
        const ptName = polarToCartesian(rIn + 110, midAngle);
        const textName = document.createElementNS(svgNS, "text");
        textName.setAttribute("x", ptName.x); textName.setAttribute("y", ptName.y);
        textName.setAttribute("text-anchor", "middle"); textName.setAttribute("dominant-baseline", "central");
        textName.setAttribute("fill", "#d4af37"); textName.setAttribute("font-size", "16");
        textName.setAttribute("font-family", "'Shippori Mincho', serif");
        textName.setAttribute("font-weight", "bold");
        textName.setAttribute("transform", `rotate(${midAngle}, ${ptName.x}, ${ptName.y})`);
        textName.textContent = sign.jp;
        masterGroup.appendChild(textName);
    });
}

// 簡易軌道計算
function getPlanetLongitude(timeMs, orbitalPeriodDays, phaseOffsetDeg) {
    const epochMs = new Date("2026-01-01T00:00:00Z").getTime();
    const elapsedDays = (timeMs - epochMs) / (24 * 60 * 60 * 1000);
    const degreesPerDay = 360 / orbitalPeriodDays;
    let lon = (phaseOffsetDeg + elapsedDays * degreesPerDay) % 360;
    if(lon < 0) lon += 360;
    return lon;
}

// 天文学的な月黄経の計算（より正確な式）
function getLunarLongitude(timeMs) {
    let jd = timeMs / 86400000 + 2440587.5;
    let T = (jd - 2451545.0) / 36525;
    let Lp = 218.3164477 + 481267.88123421 * T; // 月の平均黄経
    let res = Lp % 360;
    return res < 0 ? res + 360 : res;
}

function updateSolarSystem() {
    systemGroup.innerHTML = ""; 

    const d = new Date(simulatedTimeMs);
    document.getElementById('date-display').innerText = `${d.getFullYear()}年 ${d.getMonth()+1}月 ${d.getDate()}日`;
    statusBar.innerText = `観測日時: ${d.toLocaleString()} ｜ マウスホイールで拡大縮小、ドラッグで移動`;

    // 太陽（中心）
    const sun = document.createElementNS(svgNS, "circle");
    sun.setAttribute("cx", 0); sun.setAttribute("cy", 0); sun.setAttribute("r", 40); // 少し大きく
    sun.setAttribute("fill", "#fbbf24");
    sun.style.filter = "drop-shadow(0 0 25px rgba(251, 191, 36, 0.9))"; 
    systemGroup.appendChild(sun);

    const planets = [
        { name: "水星", color: "#9ca3af", r: 160, period: 87.97, phase: 180, size: 8 },
        { name: "金星", color: "#fef08a", r: 300, period: 224.70, phase: 90, size: 12 },
        { name: "地球", color: "#38bdf8", r: 500, period: 365.25, phase: 280, size: 14 }
    ];

    let earthPt = {x:0, y:0};
    let earthAngle = 0;

    planets.forEach(p => {
        // 軌道
        const orbit = document.createElementNS(svgNS, "circle");
        orbit.setAttribute("cx", 0); orbit.setAttribute("cy", 0); orbit.setAttribute("r", p.r);
        orbit.setAttribute("fill", "none"); orbit.setAttribute("stroke", "rgba(255, 255, 255, 0.15)");
        orbit.setAttribute("stroke-width", "1"); orbit.setAttribute("stroke-dasharray", "4,4");
        systemGroup.appendChild(orbit);

        const angle = getPlanetLongitude(simulatedTimeMs, p.period, p.phase);
        const pt = polarToCartesian(p.r, angle);
        
        if (p.name === "地球") {
            earthPt = pt;
            earthAngle = angle;
        } else {
            // 水星・金星の描画
            const planetDot = document.createElementNS(svgNS, "circle");
            planetDot.setAttribute("cx", pt.x); planetDot.setAttribute("cy", pt.y);
            planetDot.setAttribute("r", p.size);
            planetDot.setAttribute("fill", p.color);
            systemGroup.appendChild(planetDot);

            const label = document.createElementNS(svgNS, "text");
            label.setAttribute("x", pt.x + p.size + 8); label.setAttribute("y", pt.y);
            label.setAttribute("fill", "#f8fafc"); label.setAttribute("font-size", "16");
            label.setAttribute("font-family", "'Shippori Mincho', serif");
            label.setAttribute("dominant-baseline", "central");
            label.textContent = p.name;
            systemGroup.appendChild(label);
        }
    });

    // ★ 地球と月のシステムを特別に描画
    // 月の位置（地球から見た黄経）
    const lunarAngle = getLunarLongitude(simulatedTimeMs);
    const moonOrbitRadius = 45; // 地球からの距離
    
    // 潮汐力（太陽と月が直列に近いほど大きくなる）
    // 太陽から見た地球の角度はearthAngle。地球から見た太陽の角度はその逆（earthAngle + 180）
    const solarAngleFromEarth = (earthAngle + 180) % 360;
    const angleDiff = Math.abs(lunarAngle - solarAngleFromEarth);
    // 直列（新月0度 or 満月180度）のとき、cos(2 * 角度)は最大になる
    const tideStretch = Math.cos(angleDiff * 2 * Math.PI / 180); 
    // 基本の海(15)に、潮汐力によって±5の歪みが加わる
    const tideRadiusLong = 22 + (tideStretch * 8); 
    const tideRadiusShort = 18 - (tideStretch * 4);

    // 1. 潮汐のオーラ（海）を描画
    const tideAura = document.createElementNS(svgNS, "ellipse");
    tideAura.setAttribute("cx", earthPt.x); tideAura.setAttribute("cy", earthPt.y);
    tideAura.setAttribute("rx", tideRadiusShort); 
    tideAura.setAttribute("ry", tideRadiusLong); 
    tideAura.setAttribute("fill", "rgba(14, 165, 233, 0.2)");
    tideAura.setAttribute("stroke", "rgba(14, 165, 233, 0.6)");
    tideAura.setAttribute("stroke-width", "1.5");
    // 月の引力の方向に楕円を回転させる
    tideAura.setAttribute("transform", `rotate(${lunarAngle}, ${earthPt.x}, ${earthPt.y})`);
    systemGroup.appendChild(tideAura);

    // 2. 地球本体を描画
    const earthDot = document.createElementNS(svgNS, "circle");
    earthDot.setAttribute("cx", earthPt.x); earthDot.setAttribute("cy", earthPt.y);
    earthDot.setAttribute("r", 14);
    earthDot.setAttribute("fill", "#38bdf8");
    systemGroup.appendChild(earthDot);

    // 3. 地球の文字
    const earthLabel = document.createElementNS(svgNS, "text");
    earthLabel.setAttribute("x", earthPt.x + 25); earthLabel.setAttribute("y", earthPt.y);
    earthLabel.setAttribute("fill", "#f8fafc"); earthLabel.setAttribute("font-size", "18");
    earthLabel.setAttribute("font-weight", "bold");
    earthLabel.setAttribute("font-family", "'Shippori Mincho', serif");
    earthLabel.setAttribute("dominant-baseline", "central");
    earthLabel.textContent = "地球";
    systemGroup.appendChild(earthLabel);

    // 4. 月の軌道線
    const moonOrbit = document.createElementNS(svgNS, "circle");
    moonOrbit.setAttribute("cx", earthPt.x); moonOrbit.setAttribute("cy", earthPt.y);
    moonOrbit.setAttribute("r", moonOrbitRadius);
    moonOrbit.setAttribute("fill", "none"); moonOrbit.setAttribute("stroke", "rgba(255, 255, 255, 0.2)");
    moonOrbit.setAttribute("stroke-width", "0.5"); moonOrbit.setAttribute("stroke-dasharray", "2,2");
    systemGroup.appendChild(moonOrbit);

    // 5. 月本体を描画
    // 月の位置は、地球の中心(earthPt)から、角度(lunarAngle)の方向に距離(moonOrbitRadius)だけ離れた場所
    // polarToCartesian は中心(0,0)前提なので、ローカル座標を計算して足す
    const lunarRad = (lunarAngle - 90) * Math.PI / 180.0;
    const moonPt = {
        x: earthPt.x + moonOrbitRadius * Math.cos(lunarRad),
        y: earthPt.y + moonOrbitRadius * Math.sin(lunarRad)
    };

    const moonDot = document.createElementNS(svgNS, "circle");
    moonDot.setAttribute("cx", moonPt.x); moonDot.setAttribute("cy", moonPt.y);
    moonDot.setAttribute("r", 5);
    moonDot.setAttribute("fill", "#e2e8f0"); // 銀色
    systemGroup.appendChild(moonDot);

    const moonLabel = document.createElementNS(svgNS, "text");
    moonLabel.setAttribute("x", moonPt.x + 8); moonLabel.setAttribute("y", moonPt.y);
    moonLabel.setAttribute("fill", "#e2e8f0"); moonLabel.setAttribute("font-size", "12");
    moonLabel.setAttribute("font-family", "'Shippori Mincho', serif");
    moonLabel.setAttribute("dominant-baseline", "central");
    moonLabel.textContent = "月";
    systemGroup.appendChild(moonLabel);

    // ★ 地球からの「視線（夜空の方向）」を描画
    const sightLine = document.createElementNS(svgNS, "line");
    const sightAngle = Math.atan2(earthPt.y, earthPt.x) * 180 / Math.PI + 90; 
    const pEnd = polarToCartesian(850, sightAngle);

    sightLine.setAttribute("x1", earthPt.x); sightLine.setAttribute("y1", earthPt.y);
    sightLine.setAttribute("x2", pEnd.x); sightLine.setAttribute("y2", pEnd.y);
    sightLine.setAttribute("stroke", "rgba(255, 255, 255, 0.3)");
    sightLine.setAttribute("stroke-width", "1");
    sightLine.setAttribute("stroke-dasharray", "5,5");
    systemGroup.appendChild(sightLine);
}

initAstrolabe();
