// script.js (Astrolabe V12: サーチライト内のクリック無効化バグ修正)

const container = document.getElementById('container');
const statusBar = document.getElementById('status-bar');
const svgNS = "http://www.w3.org/2000/svg";

let viewBox = { x: -1100, y: -1100, w: 2200, h: 2200 };
let isDragging = false;
let startDrag = { x: 0, y: 0 };

let svg, masterGroup, traceGroup, linkGroup, systemGroup;
let simulatedTimeMs = Date.now(); 
let autoPlayInterval = null;
let isTracing = false;
let currentSpeedStep = 72; 

let selectedPlanet = null; 
let activeLinks = [];      

const zodiacSigns = [
    { name: "Aries", jp: "牡羊座", symbol: "♈\uFE0E" }, { name: "Taurus", jp: "牡牛座", symbol: "♉\uFE0E" },
    { name: "Gemini", jp: "双子座", symbol: "♊\uFE0E" }, { name: "Cancer", jp: "蟹座", symbol: "♋\uFE0E" },
    { name: "Leo", jp: "獅子座", symbol: "♌\uFE0E" }, { name: "Virgo", jp: "乙女座", symbol: "♍\uFE0E" },
    { name: "Libra", jp: "天秤座", symbol: "♎\uFE0E" }, { name: "Scorpio", jp: "蠍座", symbol: "♏\uFE0E" },
    { name: "Sagittarius", jp: "射手座", symbol: "♐\uFE0E" }, { name: "Capricorn", jp: "山羊座", symbol: "♑\uFE0E" },
    { name: "Aquarius", jp: "水瓶座", symbol: "♒\uFE0E" }, { name: "Pisces", jp: "魚座", symbol: "♓\uFE0E" }
];

const mansionColor = "#6b665c";
const mansions = [
    "婁", "胃", "昴", "畢", "觜", "参", "井",
    "鬼", "柳", "星", "張", "翼", "軫",
    "角", "亢", "氐", "房", "心", "尾", "箕",
    "斗", "女", "虚", "危", "室", "壁", "奎"
];

function initAstrolabe() {
    container.innerHTML = "";
    
    const uiDiv = document.createElement('div');
    uiDiv.className = 'ui-panel';
    uiDiv.innerHTML = `
        <div style="font-family:'Cinzel', serif; color:#8a8171; font-size:16px; text-align:center; letter-spacing:2px;">TIME ENGINE</div>
        <div id="date-display" style="font-size:18px; text-align:center; font-weight:bold; margin-bottom:5px;"></div>
        
        <div style="display:flex; justify-content:space-between; gap:5px;">
            <button id="prev-day-btn" class="ui-btn" style="flex:1;">◀ 1日</button>
            <button id="next-day-btn" class="ui-btn" style="flex:1;">1日 ▶</button>
        </div>
        
        <div style="margin: 5px 0; padding: 8px; background: rgba(139, 129, 112, 0.1); border-radius: 4px; font-size: 11px; color: #5c574f; text-align: center;">
            <b style="color:#c9743c;">【星結びモード】</b><br>
            星を2つクリックして糸を張ります。<br>もう一度同じペアを選択すると解除。
        </div>

        <button id="auto-play-btn" class="ui-btn ui-btn-primary" style="margin-top:2px; padding:10px;">▶ 自動航行</button>
        
        <div style="display:flex; align-items:center; gap:5px; margin-top:2px; margin-bottom:5px;">
            <span style="font-size:10px; color:#5c574f; font-weight:bold;">遅</span>
            <input type="range" id="speed-slider" min="1" max="5" value="3" style="flex:1; accent-color:#c9743c; cursor:pointer;">
            <span style="font-size:10px; color:#5c574f; font-weight:bold;">速</span>
        </div>
        
        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12px; margin-top:5px; color:#5c574f; font-weight:bold;">
            <input type="checkbox" id="trace-checkbox" style="width:14px; height:14px;">
            張られた糸の軌跡をキャンバスに残す
        </label>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:5px; margin-top:8px;">
            <button id="clear-trace-btn" class="ui-btn" style="font-size:11px; color:#a85f58;">軌跡を消去</button>
            <button id="clear-links-btn" class="ui-btn" style="font-size:11px;">全ての糸を切る</button>
            <button id="reset-btn" class="ui-btn" style="font-size:11px; grid-column: 1 / 3;">現在時刻に戻る</button>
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
    linkGroup = document.createElementNS(svgNS, "g");
    systemGroup = document.createElementNS(svgNS, "g");
    
    // 描画レイヤーにはクリック判定をさせない（安全対策）
    traceGroup.setAttribute("pointer-events", "none");
    linkGroup.setAttribute("pointer-events", "none");

    svg.appendChild(masterGroup);
    svg.appendChild(traceGroup);
    svg.appendChild(linkGroup);
    svg.appendChild(systemGroup);
    container.appendChild(svg);

    drawOuterRim();
    drawZodiacRing();
    drawMansionsRing();

    document.getElementById('prev-day-btn').addEventListener('click', () => { stepTime(-24); });
    document.getElementById('next-day-btn').addEventListener('click', () => { stepTime(24); });
    
    document.getElementById('reset-btn').addEventListener('click', () => {
        simulatedTimeMs = Date.now(); 
        traceGroup.innerHTML = ""; 
        updateSolarSystem();
    });

    document.getElementById('clear-trace-btn').addEventListener('click', () => { traceGroup.innerHTML = ""; });
    document.getElementById('clear-links-btn').addEventListener('click', () => { 
        activeLinks = []; 
        selectedPlanet = null;
        traceGroup.innerHTML = "";
        updateSolarSystem(); 
    });
    
    document.getElementById('trace-checkbox').addEventListener('change', (e) => { 
        isTracing = e.target.checked; 
    });
    
    document.getElementById('speed-slider').addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        const speeds = [6, 24, 72, 168, 720]; 
        currentSpeedStep = speeds[val - 1];
    });

    const autoPlayBtn = document.getElementById('auto-play-btn');
    autoPlayBtn.addEventListener('click', () => {
        if (autoPlayInterval) {
            clearInterval(autoPlayInterval); autoPlayInterval = null;
            autoPlayBtn.innerHTML = "▶ 自動航行"; 
        } else {
            autoPlayInterval = setInterval(() => { stepTime(currentSpeedStep); }, 16); 
            autoPlayBtn.innerHTML = "⏸ 停止"; 
        }
    });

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
        if(e.target.tagName === 'svg') { selectedPlanet = null; updateSolarSystem(); }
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
    rim.setAttribute("cx", 0); rim.setAttribute("cy", 0); rim.setAttribute("r", 970);
    rim.setAttribute("fill", "none"); 
    rim.setAttribute("stroke", "rgba(139, 129, 112, 0.6)"); 
    rim.setAttribute("stroke-width", "2");
    masterGroup.appendChild(rim);
}

function drawZodiacRing() {
    const rIn = 700; const rOut = 850;
    const ringIn = document.createElementNS(svgNS, "circle");
    ringIn.setAttribute("cx", 0); ringIn.setAttribute("cy", 0); ringIn.setAttribute("r", rIn);
    ringIn.setAttribute("fill", "none"); ringIn.setAttribute("stroke", "rgba(139, 129, 112, 0.4)"); ringIn.setAttribute("stroke-width", "1");
    masterGroup.appendChild(ringIn);
    
    zodiacSigns.forEach((sign, i) => {
        const startAngle = i * 30; const midAngle = startAngle + 15;
        const pIn = polarToCartesian(rIn, startAngle); const pOut = polarToCartesian(rOut, startAngle);
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", pIn.x); line.setAttribute("y1", pIn.y); line.setAttribute("x2", pOut.x); line.setAttribute("y2", pOut.y);
        line.setAttribute("stroke", "rgba(139, 129, 112, 0.3)"); line.setAttribute("stroke-width", "1");
        masterGroup.appendChild(line);

        const ptSymbol = polarToCartesian(rIn + 75, midAngle);
        const textSym = document.createElementNS(svgNS, "text");
        textSym.setAttribute("x", ptSymbol.x); textSym.setAttribute("y", ptSymbol.y);
        textSym.setAttribute("text-anchor", "middle"); textSym.setAttribute("dominant-baseline", "central");
        textSym.setAttribute("fill", "rgba(139, 129, 112, 0.7)"); textSym.setAttribute("font-size", "70"); 
        textSym.setAttribute("font-family", "'Cinzel', 'Shippori Mincho', serif");
        textSym.setAttribute("transform", `rotate(${midAngle}, ${ptSymbol.x}, ${ptSymbol.y})`);
        textSym.textContent = sign.symbol;
        masterGroup.appendChild(textSym);
    });
}

function drawMansionsRing() {
    const rIn = 850; const rOut = 970;
    const segmentAngle = 360 / 27; 
    const ringIn = document.createElementNS(svgNS, "circle");
    ringIn.setAttribute("cx", 0); ringIn.setAttribute("cy", 0); ringIn.setAttribute("r", rIn);
    ringIn.setAttribute("fill", "none"); ringIn.setAttribute("stroke", "rgba(139, 129, 112, 0.4)"); ringIn.setAttribute("stroke-width", "1");
    masterGroup.appendChild(ringIn);

    mansions.forEach((mansionName, i) => {
        const startAngle = i * segmentAngle; const midAngle = startAngle + (segmentAngle / 2);
        const pIn = polarToCartesian(rIn, startAngle); const pOut = polarToCartesian(rOut, startAngle);
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", pIn.x); line.setAttribute("y1", pIn.y); line.setAttribute("x2", pOut.x); line.setAttribute("y2", pOut.y);
        line.setAttribute("stroke", "rgba(139, 129, 112, 0.3)"); line.setAttribute("stroke-width", "1");
        masterGroup.appendChild(line);

        const ptName = polarToCartesian(rIn + 60, midAngle);
        const textName = document.createElementNS(svgNS, "text");
        textName.setAttribute("x", ptName.x); textName.setAttribute("y", ptName.y);
        textName.setAttribute("text-anchor", "middle"); textName.setAttribute("dominant-baseline", "central");
        textName.setAttribute("fill", mansionColor); textName.setAttribute("font-size", "42"); 
        textName.setAttribute("font-family", "'Kinuta MaruAkira Old StdN R', '丸明オールド', 'Shippori Mincho', serif");
        textName.setAttribute("transform", `rotate(${midAngle}, ${ptName.x}, ${ptName.y})`);
        textName.textContent = mansionName;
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

function toggleLink(p1Name, p2Name) {
    if (p1Name === p2Name) return; 
    const index = activeLinks.findIndex(link => 
        (link.p1 === p1Name && link.p2 === p2Name) || (link.p1 === p2Name && link.p2 === p1Name)
    );
    if (index !== -1) {
        activeLinks.splice(index, 1);
    } else {
        activeLinks.push({ p1: p1Name, p2: p2Name });
    }
}

function updateSolarSystem() {
    systemGroup.innerHTML = ""; 
    linkGroup.innerHTML = ""; 
    const d = new Date(simulatedTimeMs);
    
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    document.getElementById('date-display').innerText = `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日 ${hours}:${mins}`;
    
    const planets = [
        { name: "水星", color: "#8a857e", rLine: 100, period: 87.97, phase: 180, size: 6 },
        { name: "金星", color: "#b5a371", rLine: 180, period: 224.70, phase: 90, size: 10 },
        { name: "地球", color: "#54889c", rLine: 280, period: 365.25, phase: 280, size: 12 },
        { name: "火星", color: "#a85f58", rLine: 380, period: 686.98, phase: 45, size: 8 },
        { name: "木星", color: "#a88e6a", rLine: 500, period: 4332.59, phase: 110, size: 18 },
        { name: "土星", color: "#8c826e", rLine: 620, period: 10759.22, phase: 340, size: 16 }
    ];

    planets.forEach(p => {
        p.angle = getPlanetLongitude(simulatedTimeMs, p.period, p.phase);
        p.pt = polarToCartesian(p.rLine, p.angle);
    });

    activeLinks.forEach(link => {
        const p1 = planets.find(p => p.name === link.p1);
        const p2 = planets.find(p => p.name === link.p2);
        
        if (p1 && p2) {
            const currentLine = document.createElementNS(svgNS, "line");
            currentLine.setAttribute("x1", p1.pt.x); currentLine.setAttribute("y1", p1.pt.y);
            currentLine.setAttribute("x2", p2.pt.x); currentLine.setAttribute("y2", p2.pt.y);
            currentLine.setAttribute("stroke", "rgba(139, 129, 112, 0.8)"); 
            currentLine.setAttribute("stroke-width", "1.5");
            linkGroup.appendChild(currentLine);

            if (isTracing) {
                const traceLine = document.createElementNS(svgNS, "line");
                traceLine.setAttribute("x1", p1.pt.x); traceLine.setAttribute("y1", p1.pt.y);
                traceLine.setAttribute("x2", p2.pt.x); traceLine.setAttribute("y2", p2.pt.y);
                traceLine.setAttribute("stroke", "rgba(139, 129, 112, 0.15)");
                traceLine.setAttribute("stroke-width", "0.5");
                traceGroup.appendChild(traceLine);
            }
        }
    });

    const sun = document.createElementNS(svgNS, "circle");
    sun.setAttribute("cx", 0); sun.setAttribute("cy", 0); sun.setAttribute("r", 30);
    sun.setAttribute("fill", "#c9743c"); 
    systemGroup.appendChild(sun);

    planets.forEach(p => {
        const orbit = document.createElementNS(svgNS, "circle");
        orbit.setAttribute("cx", 0); orbit.setAttribute("cy", 0); orbit.setAttribute("r", p.rLine);
        orbit.setAttribute("fill", "none"); orbit.setAttribute("stroke", "rgba(139, 129, 112, 0.3)");
        orbit.setAttribute("stroke-width", "1"); orbit.setAttribute("stroke-dasharray", "4,4");
        systemGroup.appendChild(orbit);

        if (p.name === "土星") {
            const ring = document.createElementNS(svgNS, "ellipse");
            ring.setAttribute("cx", p.pt.x); ring.setAttribute("cy", p.pt.y);
            ring.setAttribute("rx", p.size * 2); ring.setAttribute("ry", p.size * 0.6);
            ring.setAttribute("fill", "none"); ring.setAttribute("stroke", p.color);
            ring.setAttribute("stroke-width", "2"); ring.setAttribute("transform", `rotate(${p.angle - 45}, ${p.pt.x}, ${p.pt.y})`);
            systemGroup.appendChild(ring);
        }

        if (selectedPlanet === p.name) {
            const aura = document.createElementNS(svgNS, "circle");
            aura.setAttribute("cx", p.pt.x); aura.setAttribute("cy", p.pt.y);
            aura.setAttribute("r", p.size + 15);
            aura.setAttribute("fill", "rgba(201, 116, 60, 0.2)");
            aura.setAttribute("stroke", "rgba(201, 116, 60, 0.8)");
            aura.setAttribute("stroke-width", "2");
            systemGroup.appendChild(aura);
        }

        const planetDot = document.createElementNS(svgNS, "circle");
        planetDot.setAttribute("cx", p.pt.x); planetDot.setAttribute("cy", p.pt.y);
        planetDot.setAttribute("r", p.size); planetDot.setAttribute("fill", p.color);
        systemGroup.appendChild(planetDot);

        const label = document.createElementNS(svgNS, "text");
        label.setAttribute("x", p.pt.x + p.size + 6); label.setAttribute("y", p.pt.y);
        label.setAttribute("fill", "#6b665c"); label.setAttribute("font-size", "14");
        label.setAttribute("font-family", "inherit"); label.setAttribute("dominant-baseline", "central");
        label.textContent = p.name;
        // ラベルもクリック判定の邪魔をしないように
        label.setAttribute("pointer-events", "none"); 
        systemGroup.appendChild(label);

        const clickArea = document.createElementNS(svgNS, "circle");
        clickArea.setAttribute("cx", p.pt.x); clickArea.setAttribute("cy", p.pt.y);
        clickArea.setAttribute("r", 40); 
        clickArea.setAttribute("fill", "transparent");
        clickArea.style.cursor = "pointer";
        clickArea.addEventListener("mousedown", (e) => {
            e.stopPropagation(); 
            if (selectedPlanet === null) {
                selectedPlanet = p.name;
            } else {
                toggleLink(selectedPlanet, p.name);
                selectedPlanet = null; 
            }
            updateSolarSystem();
        });
        clickArea.addEventListener("mouseover", () => {
            planetDot.setAttribute("r", p.size * 1.5);
        });
        clickArea.addEventListener("mouseout", () => {
            planetDot.setAttribute("r", p.size);
        });
        systemGroup.appendChild(clickArea);
    });

    const earthP = planets.find(p => p.name === "地球");
    const lunarAngle = getLunarLongitude(simulatedTimeMs);
    const solarAngleFromEarth = (earthP.angle + 180) % 360;

    const moonOrbitRadius = 35;
    const angleDiff = Math.abs(lunarAngle - solarAngleFromEarth);
    const tideStretch = Math.cos(angleDiff * 2 * Math.PI / 180); 
    const tideRadiusLong = 20 + (tideStretch * 6); 
    const tideRadiusShort = 16 - (tideStretch * 3);

    const tideAura = document.createElementNS(svgNS, "ellipse");
    tideAura.setAttribute("cx", earthP.pt.x); tideAura.setAttribute("cy", earthP.pt.y);
    tideAura.setAttribute("rx", tideRadiusShort); tideAura.setAttribute("ry", tideRadiusLong); 
    tideAura.setAttribute("fill", "rgba(84, 136, 156, 0.15)");
    tideAura.setAttribute("stroke", "rgba(84, 136, 156, 0.5)");
    tideAura.setAttribute("stroke-width", "1.5");
    tideAura.setAttribute("transform", `rotate(${lunarAngle}, ${earthP.pt.x}, ${earthP.pt.y})`);
    // ★ オーラにクリック無効化を追加
    tideAura.setAttribute("pointer-events", "none"); 
    systemGroup.appendChild(tideAura);

    const earthDot = document.createElementNS(svgNS, "circle");
    earthDot.setAttribute("cx", earthP.pt.x); earthDot.setAttribute("cy", earthP.pt.y);
    earthDot.setAttribute("r", 12); earthDot.setAttribute("fill", "#54889c");
    systemGroup.appendChild(earthDot);

    const moonOrbit = document.createElementNS(svgNS, "circle");
    moonOrbit.setAttribute("cx", earthP.pt.x); moonOrbit.setAttribute("cy", earthP.pt.y);
    moonOrbit.setAttribute("r", moonOrbitRadius);
    moonOrbit.setAttribute("fill", "none"); moonOrbit.setAttribute("stroke", "rgba(139, 129, 112, 0.4)");
    moonOrbit.setAttribute("stroke-width", "0.5"); moonOrbit.setAttribute("stroke-dasharray", "2,2");
    systemGroup.appendChild(moonOrbit);

    const lunarRad = (lunarAngle - 90) * Math.PI / 180.0;
    const moonPt = { x: earthP.pt.x + moonOrbitRadius * Math.cos(lunarRad), y: earthP.pt.y + moonOrbitRadius * Math.sin(lunarRad) };
    const moonDot = document.createElementNS(svgNS, "circle");
    moonDot.setAttribute("cx", moonPt.x); moonDot.setAttribute("cy", moonPt.y);
    moonDot.setAttribute("r", 4); moonDot.setAttribute("fill", "#8a857e");
    systemGroup.appendChild(moonDot);

    const timeHours = d.getHours() + (d.getMinutes() / 60);
    const zenithAngle = solarAngleFromEarth + ((timeHours - 12) * 15); 
    
    const viewSpread = 70; 
    const pLeft = polarToCartesian(970, zenithAngle - viewSpread);
    const pRight = polarToCartesian(970, zenithAngle + viewSpread);

    const searchlight = document.createElementNS(svgNS, "path");
    const dPath = `M ${earthP.pt.x} ${earthP.pt.y} L ${pLeft.x} ${pLeft.y} A 970 970 0 0 1 ${pRight.x} ${pRight.y} Z`;
    searchlight.setAttribute("d", dPath);
    const isDaytime = (timeHours > 6 && timeHours < 18);
    searchlight.setAttribute("fill", isDaytime ? "rgba(201, 116, 60, 0.05)" : "rgba(84, 136, 156, 0.05)");
    searchlight.setAttribute("stroke", isDaytime ? "rgba(201, 116, 60, 0.2)" : "rgba(84, 136, 156, 0.2)");
    searchlight.setAttribute("stroke-width", "1"); searchlight.setAttribute("stroke-dasharray", "5,5");
    // ★ サーチライトにクリック無効化を追加（これが諸悪の根源でした！）
    searchlight.setAttribute("pointer-events", "none"); 
    systemGroup.appendChild(searchlight);

    const zenithLine = document.createElementNS(svgNS, "line");
    const pZenith = polarToCartesian(970, zenithAngle);
    zenithLine.setAttribute("x1", earthP.pt.x); zenithLine.setAttribute("y1", earthP.pt.y);
    zenithLine.setAttribute("x2", pZenith.x); zenithLine.setAttribute("y2", pZenith.y);
    zenithLine.setAttribute("stroke", "rgba(107, 102, 92, 0.5)"); zenithLine.setAttribute("stroke-width", "1.5");
    // ★ 天頂ラインにもクリック無効化を追加
    zenithLine.setAttribute("pointer-events", "none"); 
    systemGroup.appendChild(zenithLine);
}

initAstrolabe();
