// ── 상태 ──
let stream = null;
let allPhotos = [];      // 6장
let selectedPhotos = []; // 순서대로 4장
let currentFrame = 'white';
let isShooting = false;

const frameColors = {
  white:    '#ffffff',
  cream:    '#fdf6f0',
  pink:     '#fde8ef',
  black:    '#1a1a1a',
  lavender: '#ede8f5',
  mint:     '#e4f5f0',
  butter:   '#fdf5d8',
};

// ── 날짜 ──
const today = new Date();
const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
document.getElementById('stripDate').textContent = dateStr;

// ── 페이지 전환 ──
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

// ── 카메라 ──
async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    video.srcObject = stream;
    video.style.display = 'block';
    document.getElementById('noCam').style.display = 'none';
  } catch (e) {
    document.getElementById('noCam').innerHTML =
      '<div class="icon">🚫</div><div>카메라 권한을 허용해주세요</div>';
  }
}

// ── 플래시 ──
function flash() {
  const el = document.getElementById('flashEl');
  el.classList.add('on');
  setTimeout(() => el.classList.remove('on'), 120);
}

// ── 카운트다운 ──
async function countdown(secs) {
  const el = document.getElementById('cdNum');
  return new Promise(resolve => {
    let n = secs;
    const tick = () => {
      el.style.display = 'flex';
      el.textContent = n;
      el.style.animation = 'none';
      void el.offsetHeight;
      el.style.animation = 'cdpop 0.95s ease-out forwards';
      n--;
      if (n >= 0) setTimeout(tick, 1000);
      else setTimeout(() => { el.style.display = 'none'; resolve(); }, 350);
    };
    tick();
  });
}

// ── 캡처 ──
const video  = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx    = canvas.getContext('2d');

function capturePhoto() {
  canvas.width  = video.videoWidth  || 640;
  canvas.height = video.videoHeight || 480;
  ctx.save();
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0);
  ctx.restore();
  return canvas.toDataURL('image/jpeg', 0.93);
}

// ── 연속 촬영 ──
async function startShooting() {
  if (isShooting) return;
  if (!stream) await startCamera();
  if (!stream) return;

  isShooting = true;
  allPhotos = [];
  document.getElementById('shootBtn').disabled = true;
  document.getElementById('restartBtn').style.display = 'none';
  document.getElementById('shootStatus').textContent = '준비하세요...';

  // 썸네일 초기화
  for (let i = 0; i < 6; i++) {
    const t = document.getElementById('th' + i);
    t.innerHTML = i + 1;
    t.className = 'thumb';
  }

  for (let i = 0; i < 6; i++) {
    document.getElementById('shotBadge').textContent = `${i + 1} / 6`;
    document.getElementById('shootStatus').textContent = i === 0 ? '준비하세요!' : `${i + 1}번째 준비!`;

    await countdown(5);

    document.getElementById('shootStatus').textContent = `${i + 1}번째 찰칵! 📸`;
    flash();
    await new Promise(r => setTimeout(r, 100));

    const dataUrl = capturePhoto();
    allPhotos.push(dataUrl);

    const thumb = document.getElementById('th' + i);
    thumb.innerHTML = `<img src="${dataUrl}">`;
    thumb.classList.add('filled');
  }

  document.getElementById('shootStatus').textContent = '6장 완성! 4장을 골라보세요 ✨';
  document.getElementById('shootBtn').style.display = 'none';
  document.getElementById('restartBtn').style.display = 'block';

  setTimeout(() => goToSelect(), 900);
  isShooting = false;
}

// ── 선택 화면으로 ──
function goToSelect() {
  selectedPhotos = [];
  const grid = document.getElementById('selectGrid');
  grid.innerHTML = '';

  allPhotos.forEach((src, i) => {
    const card = document.createElement('div');
    card.className = 'sel-card';
    card.innerHTML = `
      <img src="${src}">
      <div class="dim"></div>
      <div class="order-num" id="onum${i}"></div>
    `;
    card.addEventListener('click', () => toggleSelect(i, card, src));
    grid.appendChild(card);
  });

  document.getElementById('confirmBtn').disabled = true;
  showPage('page-select');
}

function toggleSelect(idx, card, src) {
  const already = selectedPhotos.findIndex(p => p.idx === idx);

  if (already !== -1) {
    selectedPhotos.splice(already, 1);
    card.classList.remove('chosen');
    refreshOrderNums();
  } else {
    if (selectedPhotos.length >= 4) return;
    selectedPhotos.push({ idx, src });
    card.classList.add('chosen');
    refreshOrderNums();
  }

  document.getElementById('confirmBtn').disabled = selectedPhotos.length !== 4;
}

function refreshOrderNums() {
  for (let i = 0; i < 6; i++) {
    const el = document.getElementById('onum' + i);
    if (el) el.textContent = '';
  }
  selectedPhotos.forEach((p, order) => {
    const el = document.getElementById('onum' + p.idx);
    if (el) el.textContent = order + 1;
  });
}

// ── 결과 화면으로 ──
function goToResult() {
  for (let i = 0; i < 4; i++) {
    const cell = document.getElementById('rc' + i);
    cell.innerHTML = `<img src="${selectedPhotos[i].src}">`;
  }
  showPage('page-result');
}

// ── 프레임 선택 ──
document.querySelectorAll('.frame-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.frame-opt').forEach(o => o.classList.remove('active'));
    opt.classList.add('active');
    currentFrame = opt.dataset.frame;
    const strip = document.getElementById('photoStrip');
    strip.style.background = frameColors[currentFrame];
    strip.querySelector('.strip-logo').style.color =
      currentFrame === 'black' ? '#444' : '#d4a090';
  });
});

// ── 저장 ──
async function saveImage() {
  const pad    = 18;
  const gap    = 10;
  const botPad = 62;
  const cellW  = 300;
  const cellH  = Math.round(cellW * 4 / 3);
  const totalW = pad + cellW + gap + cellW + pad;
  const totalH = pad + cellH + gap + cellH + botPad;

  const off = document.createElement('canvas');
  off.width  = totalW;
  off.height = totalH;
  const oc = off.getContext('2d');

  oc.fillStyle = frameColors[currentFrame];
  oc.fillRect(0, 0, totalW, totalH);

  const pos = [
    { x: pad,             y: pad },
    { x: pad + cellW + gap, y: pad },
    { x: pad,             y: pad + cellH + gap },
    { x: pad + cellW + gap, y: pad + cellH + gap },
  ];

  for (let i = 0; i < 4; i++) {
    const img = new Image();
    img.src = selectedPhotos[i].src;
    await new Promise(r => { img.onload = r; });
    oc.drawImage(img, pos[i].x, pos[i].y, cellW, cellH);
  }

  oc.textAlign = 'center';
  oc.fillStyle = currentFrame === 'black' ? '#555' : '#d4a090';
  oc.font = `14px 'Pacifico', cursive`;
  oc.fillText('Click Cheese', totalW / 2, totalH - 28);

  oc.fillStyle = '#e8604a';
  oc.font = `bold 14px 'Noto Sans KR', sans-serif`;
  oc.fillText(dateStr, totalW / 2, totalH - 10);

  off.toBlob(blob => {
    const url = URL.createObjectURL(blob);
    const a   = document.createElement('a');
    a.href = url;
    a.download = `ClickCheese_${dateStr}.jpg`;
    a.click();
    URL.revokeObjectURL(url);
  }, 'image/jpeg', 0.95);
}

// ── 처음부터 ──
function startOver() {
  allPhotos = [];
  selectedPhotos = [];
  currentFrame = 'white';
  document.getElementById('photoStrip').style.background = '#ffffff';
  document.querySelectorAll('.frame-opt').forEach(o => o.classList.remove('active'));
  document.querySelector('.frame-opt[data-frame="white"]').classList.add('active');

  for (let i = 0; i < 6; i++) {
    const t = document.getElementById('th' + i);
    t.innerHTML = i + 1;
    t.className = 'thumb';
  }

  document.getElementById('shotBadge').textContent = '1 / 6';
  document.getElementById('shootStatus').textContent = '버튼을 눌러 5초 후 6장 연속 촬영을 시작해요 📸';
  document.getElementById('shootBtn').style.display = 'block';
  document.getElementById('shootBtn').disabled = false;
  document.getElementById('restartBtn').style.display = 'none';
  showPage('page-shoot');
}

// ── 이벤트 연결 ──
document.getElementById('shootBtn').addEventListener('click', startShooting);
document.getElementById('restartBtn').addEventListener('click', startOver);
document.getElementById('confirmBtn').addEventListener('click', goToResult);
document.getElementById('backToShootBtn').addEventListener('click', () => showPage('page-shoot'));
document.getElementById('saveBtn').addEventListener('click', saveImage);
document.getElementById('backToSelectBtn').addEventListener('click', goToSelect);
document.getElementById('startOverBtn').addEventListener('click', startOver);
