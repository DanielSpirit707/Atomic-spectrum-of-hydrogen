const nInitialInput = document.getElementById('n-initial');
const nFinalInput = document.getElementById('n-final');
const errorMsg = document.getElementById('error-msg');

const elWavelength = document.getElementById('val-wavelength');
const elFrequency = document.getElementById('val-frequency');
const elEnergy = document.getElementById('val-energy');
const elSeries = document.getElementById('val-series');
const colorSphere = document.getElementById('color-sphere');
const bgGlow = document.getElementById('bg-glow');
const spectrumTypeBox = document.getElementById('spectrum-type');
const linesContainer = document.getElementById('lines-container');

// Guide Modal Elements
const guideModal = document.getElementById('guide-modal');
const helpBtn = document.getElementById('help-btn');
const closeGuideBtn = document.getElementById('close-guide');

// 顯示/隱藏說明彈窗
function toggleGuide(show) {
    if (show) {
        guideModal.classList.add('visible');
    } else {
        guideModal.classList.remove('visible');
        localStorage.setItem('hydrogen_spectrum_guide_seen', 'true');
    }
}

// 事件監聽
helpBtn.addEventListener('click', () => toggleGuide(true));
closeGuideBtn.addEventListener('click', () => toggleGuide(false));

// 點擊彈窗外部也可關閉
guideModal.addEventListener('click', (e) => {
    if (e.target === guideModal) toggleGuide(false);
});

// 檢查是否為首次造訪 (現改為每次造訪皆自動顯示)
function checkFirstVisit() {
    // 延遲一點點顯示，效果更平滑
    setTimeout(() => toggleGuide(true), 600);
}

// 物理常數
const R_H = 1.09677583e7; // m^-1 里德伯常數
const c = 2.99792458e8; // m/s 光速
const h = 6.62607015e-34; // J s 普朗克常數
const eV_to_Joule = 1.602176634e-19;

// 常見能階系列
const seriesMap = {
    1: { name: '來曼系 (Lyman)', type: '紫外線 (UV)' },
    2: { name: '巴耳末系 (Balmer)', type: '可見光 (Visible)' },
    3: { name: '帕申系 (Paschen)', type: '紅外線 (IR)' },
    4: { name: '布拉克系 (Brackett)', type: '紅外線 (IR)' },
    5: { name: '蒲芬德系 (Pfund)', type: '紅外線 (IR)' },
    6: { name: '韓福瑞系 (Humphreys)', type: '遠紅外線' }
};

// 計算所有要顯示的光譜參考線 (為了填滿光譜bar)
// n_f = 1..3, n_i = n_f+1..n_f+15
const allSpectralLines = [];

for (let nf = 1; nf <= 4; nf++) {
    for (let ni = nf + 1; ni <= nf + 15; ni++) {
        const wl = calculateWavelength(ni, nf);
        allSpectralLines.push({ ni, nf, wl });
    }
}

// 根據波長計算 RGB 顏色 (標準轉換近似法)
function waveLengthToRGB(Wavelength) {
    let r = 0, g = 0, b = 0;
    
    // UV 處理 (視覺化呈現用，雖然人眼看不到)
    if (Wavelength < 380) {
        // 使用深紫色代表 UV
        return [138, 43, 226]; // Blue Violet
    }
    // IR 處理
    if (Wavelength > 750) {
        // 使用暗紅色代表 IR
        return [139, 0, 0]; // Dark Red
    }

    if ((Wavelength >= 380) && (Wavelength < 440)) {
        r = -(Wavelength - 440) / (440 - 380);
        g = 0.0;
        b = 1.0;
    } else if ((Wavelength >= 440) && (Wavelength < 490)) {
        r = 0.0;
        g = (Wavelength - 440) / (490 - 440);
        b = 1.0;
    } else if ((Wavelength >= 490) && (Wavelength < 510)) {
        r = 0.0;
        g = 1.0;
        b = -(Wavelength - 510) / (510 - 490);
    } else if ((Wavelength >= 510) && (Wavelength < 580)) {
        r = (Wavelength - 510) / (580 - 510);
        g = 1.0;
        b = 0.0;
    } else if ((Wavelength >= 580) && (Wavelength < 645)) {
        r = 1.0;
        g = -(Wavelength - 645) / (645 - 580);
        b = 0.0;
    } else if ((Wavelength >= 645) && (Wavelength <= 750)) {
        r = 1.0;
        g = 0.0;
        b = 0.0;
    } else {
        r = 0.0;
        g = 0.0;
        b = 0.0;
    }

    let factor = 0.0;
    if ((Wavelength >= 380) && (Wavelength < 420)) {
        factor = 0.3 + 0.7 * (Wavelength - 380) / (420 - 380);
    } else if ((Wavelength >= 420) && (Wavelength < 701)) {
        factor = 1.0;
    } else if ((Wavelength >= 701) && (Wavelength <= 750)) {
        factor = 0.3 + 0.7 * (750 - Wavelength) / (750 - 700);
    } else {
        factor = 0.0;
    }

    const intensityMax = 255;
    const gamma = 0.80;

    const red = r === 0 ? 0 : Math.round(intensityMax * Math.pow(r * factor, gamma));
    const green = g === 0 ? 0 : Math.round(intensityMax * Math.pow(g * factor, gamma));
    const blue = b === 0 ? 0 : Math.round(intensityMax * Math.pow(b * factor, gamma));

    return [red, green, blue];
}

// 物理計算邏輯
function calculateWavelength(ni, nf) {
    // 1 / λ = R_H * (1/n_f^2 - 1/n_i^2)
    const invLambda = R_H * ((1 / (nf * nf)) - (1 / (ni * ni)));
    const lambdaMeters = 1 / invLambda;
    const lambdaNm = lambdaMeters * 1e9;
    return lambdaNm;
}

function wavelengthToPosition(wlNm) {
    const clampedWl = Math.max(90, Math.min(2000, Math.log10(wlNm) * 100));
    if (wlNm < 360) {
        return ((wlNm - 90) / (130 - 90)) * 30 + 2; 
    } else if (wlNm >= 360 && Math.round(wlNm) < 800) {
        return 35 + ((wlNm - 360) / (800 - 360)) * 35;
    } else {
        return 75 + ((wlNm - 800) / (2000 - 800)) * 25;
    }
}

// 建立 HTML 中的線條
function buildSpectrumLines() {
    linesContainer.innerHTML = '';
    
    allSpectralLines.forEach(line => {
        const pos = wavelengthToPosition(line.wl);
        if (pos > 100 || pos < 0) return;

        const div = document.createElement('div');
        div.className = 'spectral-line';
        
        if(line.nf === 1) div.classList.add('lyman');
        else if (line.nf === 2) div.classList.add('balmer');
        else if (line.nf === 3) div.classList.add('paschen');
        
        const lineRgb = waveLengthToRGB(line.wl);
        const colorStr = `rgb(${lineRgb[0]}, ${lineRgb[1]}, ${lineRgb[2]})`;
        
        div.style.left = `${Math.min(99, pos)}%`;
        if(line.wl < 380) {
            div.style.backgroundColor = 'rgba(157, 78, 221, 0.4)';
            div.style.color = '#9d4edd';
        } else if (line.wl > 750) {
            div.style.backgroundColor = 'rgba(208, 0, 0, 0.4)';
            div.style.color = '#d00000';
        } else {
            div.style.backgroundColor = colorStr;
            div.style.color = colorStr;
        }

        div.dataset.info = `${line.wl.toFixed(1)}nm`;
        div.dataset.id = `${line.ni}-${line.nf}`;
        
        // 增加點擊事件，讓點擊光譜線時可以自動填入對應能階並更新數據
        div.addEventListener('click', () => {
            nInitialInput.value = line.ni;
            nFinalInput.value = line.nf;
            updateData();
            // 讓焦點回到數據卡片區域
            document.querySelector('.results-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
        
        linesContainer.appendChild(div);
    });
}

// 核心更新 UI 邏輯
function updateData() {
    let ni = parseInt(nInitialInput.value);
    let nf = parseInt(nFinalInput.value);

    if (isNaN(ni) || isNaN(nf) || ni <= nf || nf < 1) {
        errorMsg.classList.add('visible');
        return;
    } else {
        errorMsg.classList.remove('visible');
    }

    const lambdaNm = calculateWavelength(ni, nf);
    const lambdaMeters = lambdaNm * 1e-9;
    const freq = c / lambdaMeters; // Hz
    const energyeV = 13.6 * ((1/(nf*nf)) - (1/(ni*ni)));
    
    elWavelength.textContent = parseFloat(lambdaNm.toFixed(1));
    
    // 拆解頻率為科學記號
    const freqStr = freq.toExponential(2);
    const [freqBase, freqExpStr] = freqStr.split('e');
    const freqExp = freqExpStr.replace('+', '');
    document.getElementById('val-frequency').textContent = freqBase;
    document.getElementById('val-freq-exp').textContent = freqExp;
    
    elEnergy.textContent = parseFloat(energyeV.toFixed(2));

    if (seriesMap[nf]) {
        elSeries.textContent = `${seriesMap[nf].name} (n=${ni}→${nf})`;
    } else {
        elSeries.textContent = `第 ${nf} 系 (n=${ni}→${nf})`;
    }

    const rgb = waveLengthToRGB(lambdaNm);
    let colorString, spectrumText, shadowColor;
    
    if (lambdaNm < 380) {
        colorString = 'rgba(138, 43, 226, 0.9)'; // UV
        shadowColor = 'rgba(138, 43, 226, 0.4)';
        spectrumText = '紫外光 (不可見)';
    } else if (lambdaNm > 750) {
        colorString = 'rgba(180, 0, 0, 0.9)'; // IR
        shadowColor = 'rgba(180, 0, 0, 0.4)';
        spectrumText = '紅外光 (不可見)';
    } else {
        colorString = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 1)`;
        shadowColor = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.6)`;
        spectrumText = '可見光';
    }

    colorSphere.style.background = `radial-gradient(circle at 40% 40%, #ffffff, ${colorString} 40%, transparent 80%)`;
    colorSphere.style.boxShadow = `0 0 40px ${shadowColor}, inset 0 0 10px rgba(255,255,255,0.5)`;
    
    bgGlow.style.background = `radial-gradient(circle at center, ${shadowColor} 0%, transparent 60%)`;
    spectrumTypeBox.textContent = spectrumText;
    spectrumTypeBox.style.color = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
    
    if(lambdaNm < 380 || lambdaNm > 750) {
        spectrumTypeBox.style.color = '#fff';
        spectrumTypeBox.style.backgroundColor = shadowColor;
    } else {
        spectrumTypeBox.style.backgroundColor = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.15)`;
    }

    document.querySelectorAll('.spectral-line').forEach(el => {
        el.classList.remove('active');
        if(el.dataset.id === `${ni}-${nf}`) {
            el.classList.add('active');
        }
    });
}

nInitialInput.addEventListener('change', updateData);
nInitialInput.addEventListener('input', updateData);
nFinalInput.addEventListener('change', updateData);
nFinalInput.addEventListener('input', updateData);

buildSpectrumLines();
updateData();
checkFirstVisit();
