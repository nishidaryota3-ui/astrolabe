// script.js - アストロラーベ第一弾：固定された宇宙（星空盤）の構築

const container = document.getElementById('container');
const statusBar = document.getElementById('status-bar');

const svgNS = "http://www.w3.org/2000/svg";
const viewBox = { x: -1000, y: -1000, w: 2000, h: 2000 }; // 中心を(0,0)とする座標系

let svg, masterGroup;

// 黄道十二星座（西洋）
const zodiacSigns = [
    { name: "Aries", kanji: "白羊宮", symbol: "♈" },
    { name: "Taurus", kanji: "金牛宮", symbol: "♉" },
    { name: "Gemini", kanji: "双子宮", symbol: "♊" },
    { name: "Cancer", kanji: "巨蟹宮", symbol: "♋" },
    { name: "Leo", kanji: "獅子宮", symbol: "♌" },
    { name: "Virgo", kanji: "処女宮", symbol: "♍" },
    { name: "Libra", kanji: "天秤宮", symbol: "♎" },
    { name: "Scorpio", kanji: "天蠍宮", symbol: "♏" },
    { name: "Sagittarius", kanji: "人馬宮", symbol: "♐" },
    { name: "Capricorn", kanji: "磨羯宮", symbol: "♑" },
    { name: "Aquarius", kanji: "宝瓶宮", symbol: "♒" },
    { name: "Pisces", kanji: "双魚宮", symbol: "♓" }
];

function initAstrolabe() {
    container.innerHTML = "";
    
    svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`);
    svg.style.width = "90vh";
    svg.style.height = "90vh";

    masterGroup = document.createElementNS(svgNS, "g");
    svg.appendChild(masterGroup);
    container.appendChild(svg);

    drawOuterRim();    // 外枠（360度方位）
    drawZodiacRing();  // 黄道十二星座のリング（固定された星空）

    statusBar.innerText = "アストロラーベ：宇宙（黄道空間）が固定されました。";
}

// 放射状の座標計算（中心0,0）
function polarToCartesian(r, angleDeg) {
    const rad = (angleDeg - 90) * Math.PI / 180.0;
    return {
        x: r * Math.cos(rad),
        y: r * Math.sin(rad)
    };
}

// 外枠（真鍮の羅針盤フレーム）
function drawOuterRim() {
    const rim = document.createElementNS(svgNS, "circle");
    rim.setAttribute("cx", 0); rim.setAttribute("cy", 0); rim.setAttribute("r", 900);
    rim.setAttribute("fill", "none");
    rim.setAttribute("stroke", "#d4af37"); // アンティークゴールド
    rim.setAttribute("stroke-width", "4");
    masterGroup.appendChild(rim);

    // 方位（N, E, S, W）
    const dirs = [
        { label: "N", angle: 0 }, { label: "E", angle: 90 },
        { label: "S", angle: 180 }, { label: "W", angle: 270 }
    ];
    dirs.forEach(d => {
        const pt = polarToCartesian(930, d.angle);
        const text = document.createElementNS(svgNS, "text");
        text.setAttribute("x", pt.x); text.setAttribute("y", pt.y);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("dominant-baseline", "central");
        text.setAttribute("fill", "#d4af37");
        text.setAttribute("font-size", "24");
        text.setAttribute("font-family", "'Cinzel', serif");
        text.textContent = d.label;
        masterGroup.appendChild(text);
    });
}

// 黄道十二星座（360度の空間）
function drawZodiacRing() {
    const rIn = 700;
    const rOut = 850;

    zodiacSigns.forEach((sign, i) => {
        const startAngle = i * 30;
        const endAngle = (i + 1) * 30;
        const midAngle = startAngle + 15;

        // 区切り線
        const pIn = polarToCartesian(rIn, startAngle);
        const pOut = polarToCartesian(rOut, startAngle);
        const line = document.createElementNS(svgNS, "line");
        line.setAttribute("x1", pIn.x); line.setAttribute("y1", pIn.y);
        line.setAttribute("x2", pOut.x); line.setAttribute("y2", pOut.y);
        line.setAttribute("stroke", "rgba(212, 175, 55, 0.4)");
        line.setAttribute("stroke-width", "1");
        masterGroup.appendChild(line);

        // 星座記号
        const ptSymbol = polarToCartesian((rIn + rOut) / 2, midAngle);
        const text = document.createElementNS(svgNS, "text");
        text.setAttribute("x", ptSymbol.x); text.setAttribute("y", ptSymbol.y);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("dominant-baseline", "central");
        text.setAttribute("fill", "#f1f5f9");
        text.setAttribute("font-size", "28");
        text.setAttribute("transform", `rotate(${midAngle}, ${ptSymbol.x}, ${ptSymbol.y})`);
        text.textContent = sign.symbol;
        masterGroup.appendChild(text);
    });
}

initAstrolabe();
