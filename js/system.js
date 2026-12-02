// 安定したSNSベクターアイコン（YouTube / Instagram / X / 公式リンク）
const SNS_SVGS = {
  youtube: `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>`,
  insta: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`,
  x: `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M18.2 2.25h3.3l-7.2 8.26 8.5 11.24h-6.6l-5.2-6.8-5.9 6.8H1.8l7.7-8.8L1.3 2.25h6.8l4.7 6.2 5.4-6.2zm-1.2 17.5h1.8L7.1 4.1H5.2l11.8 15.65z"/></svg>`,
  official: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`
};

// 画像軽量化圧縮（LocalStorage保存エラー防止）
function compressImageFile(file, maxSize = 600, quality = 0.8) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxSize) { h = Math.round(h * maxSize / w); w = maxSize; }
        else if (h > maxSize) { w = Math.round(w * maxSize / h); h = maxSize; }
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// HSB <-> HEX 変換ヘルパー
function hsbToHex(h, s, b) {
  s /= 100; b /= 100;
  const k = (n) => (n + h / 60) % 6;
  const f = (n) => b * (1 - s * Math.max(0, Math.min(k(n), 4 - k(n), 1)));
  const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(5))}${toHex(f(3))}${toHex(f(1))}`.toUpperCase();
}

function hexToHsb(hex) {
  hex = hex.replace('#', '');
  if (hex.length !== 6) return { h: 345, s: 50, b: 87 };
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  return { h: Math.round(h), s: Math.round(s), b: Math.round(max * 100) };
}

document.addEventListener('DOMContentLoaded', () => {
  const sysMainMenu = document.getElementById('sys-main-menu');
  const subpageOshi = document.getElementById('sys-subpage-oshi-manage');
  const subpageGeneric = document.getElementById('sys-subpage-generic');
  const modalOverlay = document.getElementById('modal-overlay');
  const modalCard = document.getElementById('modal-card-container');

  let isHomeSelectMode = false;

  window.backToSystemMenu = function() {
    isHomeSelectMode = false;
    updateHomeSelectBtnUI();
    document.querySelectorAll('.sys-subpage').forEach(el => el.classList.add('hidden'));
    sysMainMenu.classList.remove('hidden');
  };

  document.querySelectorAll('.sys-card').forEach(card => {
    card.addEventListener('click', () => {
      const target = card.getAttribute('data-subpage');
      sysMainMenu.classList.add('hidden');
      if (target === 'oshi-manage') {
        subpageOshi.classList.remove('hidden');
        renderOshiList();
      } else {
        const title = card.querySelector('.sys-title').textContent;
        document.getElementById('generic-subpage-title').textContent = title;
        document.getElementById('generic-subpage-body').innerHTML = `<div class="placeholder-box"><p>「${title}」は順番に作っていきます！</p></div>`;
        subpageGeneric.classList.remove('hidden');
      }
      lucide.createIcons();
    });
  });

  // 初期にもどす（ブラウンテーマに戻し、選択中解除）
  document.getElementById('btn-reset-theme').addEventListener('click', () => {
    localStorage.removeItem('oshilog_selected_oshi_id');
    const root = document.documentElement;
    root.style.setProperty('--bg-outer', '#f2efed');
    root.style.setProperty('--bg-app', '#fcfaf8');
    root.style.setProperty('--theme-main', '#8c6d5e');
    root.style.setProperty('--theme-light', '#efe8e4');
    root.style.setProperty('--theme-border', '#dfd5cf');
    root.style.setProperty('--theme-shadow', 'rgba(140, 109, 94, 0.35)');
    root.style.setProperty('--text-accent', '#6e5041');
    renderOshiList();
  });

  // ホーム表示選択ボタンのUI更新
  function updateHomeSelectBtnUI() {
    const btn = document.getElementById('btn-select-home-oshi');
    let guide = document.getElementById('home-select-guide-text');
    if (isHomeSelectMode) {
      btn.textContent = 'ホーム表示を完了';
      btn.style.backgroundColor = 'var(--theme-main)';
      btn.style.color = '#fff';
      if (!guide) {
        guide = document.createElement('div');
        guide.id = 'home-select-guide-text';
        guide.className = 'home-select-guide';
        guide.textContent = 'ホーム画面に表示する推しにチェックを入れてください';
        btn.parentElement.insertAdjacentElement('afterend', guide);
      }
    } else {
      btn.textContent = 'ホーム表示選択';
      btn.style.backgroundColor = '';
      btn.style.color = '';
      if (guide) guide.remove();
    }
  }

  // ホーム表示選択モードの切り替え
  document.getElementById('btn-select-home-oshi').addEventListener('click', () => {
    isHomeSelectMode = !isHomeSelectMode;
    updateHomeSelectBtnUI();
    renderOshiList();
  });

  // ホーム表示チェックの切り替え保存
  window.toggleHomeDisplayOshi = function(id, checked) {
    const oshis = getOshiList();
    const target = oshis.find(o => o.id === id);
    if (target) {
      target.showOnHome = checked;
      saveOshi(target);
    }
  };

  // 推しカード選択（選択中にする）
  window.selectActiveOshi = function(id) {
    if (isHomeSelectMode) {
      const cb = document.getElementById(`home-cb-${id}`);
      if (cb) {
        cb.checked = !cb.checked;
        toggleHomeDisplayOshi(id, cb.checked);
      }
      return;
    }
    const oshis = getOshiList();
    const target = oshis.find(o => o.id === id);
    if (!target) return;
    localStorage.setItem('oshilog_selected_oshi_id', id);
    applyThemeColor(target.color || '#8c6d5e');
    renderOshiList();
  };

  // 推し一覧の描画
  window.renderOshiList = function() {
    const container = document.getElementById('oshi-cards-container');
    const oshis = getOshiList();
    if (oshis.length === 0) {
      container.innerHTML = `<p style="text-align:center; color:var(--text-sub); font-size:12px; padding:30px 0;">まだ推しが登録されていません</p>`;
      return;
    }

    let selectedId = localStorage.getItem('oshilog_selected_oshi_id');
    if (!selectedId && oshis.length > 0) {
      selectedId = oshis[0].id;
    }

    // プロフィール帳枠(104px)から一覧枠(48px)への縮小比率
    const ratio = 48 / 104;

    container.innerHTML = oshis.map((o) => {
      const isSelected = (o.id === selectedId);
      const isChecked = (o.showOnHome !== false);
      const adjX = Math.round((o.imgX || 0) * ratio);
      const adjY = Math.round((o.imgY || 0) * ratio);
      const adjScale = ((o.imgScale || 1) * ratio).toFixed(3);

      return `
        <div class="oshi-row-wrap">
          ${isHomeSelectMode ? `
            <input type="checkbox" id="home-cb-${o.id}" class="home-select-checkbox" ${isChecked ? 'checked' : ''} onchange="toggleHomeDisplayOshi('${o.id}', this.checked)">
          ` : ''}
          <div class="oshi-card ${isSelected ? 'selected' : ''}" onclick="selectActiveOshi('${o.id}')">
            <div style="display:flex; align-items:center;">
              <div class="oshi-avatar" style="border-color:${o.color || 'var(--theme-main)'};">
                ${o.image ? `<img src="${o.image}" style="transform:translate(calc(-50% + ${adjX}px), calc(-50% + ${adjY}px)) scale(${adjScale});">` : `<i data-lucide="user"></i>`}
              </div>
              <div>
                <div style="display:flex; align-items:center;">
                  <span style="font-weight:900; font-size:15px;">${o.name}</span>
                  ${isSelected ? `<span class="badge-selected">選択中</span>` : ''}
                </div>
                <div class="sns-mini-row" onclick="event.stopPropagation()">
                  ${o.youtube ? `<a href="${o.youtube}" target="_blank" class="sns-mini-icon">${SNS_SVGS.youtube}</a>` : ''}
                  ${o.insta ? `<a href="${o.insta}" target="_blank" class="sns-mini-icon">${SNS_SVGS.insta}</a>` : ''}
                  ${o.xUrl ? `<a href="${o.xUrl}" target="_blank" class="sns-mini-icon">${SNS_SVGS.x}</a>` : ''}
                  ${o.official ? `<a href="${o.official}" target="_blank" class="sns-mini-icon">${SNS_SVGS.official}</a>` : ''}
                </div>
              </div>
            </div>
            <button class="pill-btn" onclick="event.stopPropagation(); openProfileSheet('${o.id}')">詳細・編集</button>
          </div>
        </div>
      `;
    }).join('');
    lucide.createIcons();
  };

  document.getElementById('btn-open-add-oshi').addEventListener('click', () => openProfileSheet(null));

  // プロフィール帳モーダル
  window.openProfileSheet = function(editId = null) {
    const oshis = getOshiList();
    const o = editId ? oshis.find(item => item.id === editId) : {};
    let currentBg = o?.sheetBg || 'grid';
    let currentImg = o?.image || '';
    let imgX = o?.imgX || 0;
    let imgY = o?.imgY || 0;
    let imgScale = o?.imgScale || 1;
    let currentStars = o?.stars || 5;
    let currentColor = o?.color || '#de6e89';
    let tags = Array.isArray(o?.tags) ? [...o.tags] : (o?.group ? [o.group] : []);

    modalCard.style.background = 'transparent';
    modalCard.style.boxShadow = 'none';
    modalCard.style.maxHeight = 'none';
    modalCard.style.overflow = 'visible';

    modalCard.innerHTML = `
      <div class="prof-modal-outer">
        <!-- 外側上部ツールバー -->
        <div class="prof-top-bar">
          <div class="prof-bg-tabs">
            <button type="button" class="pill-btn bg-opt ${currentBg==='plain'?'active':''}" data-bg="plain">無地</button>
            <button type="button" class="pill-btn bg-opt ${currentBg==='check'?'active':''}" data-bg="check">チェック</button>
            <button type="button" class="pill-btn bg-opt ${currentBg==='dot'?'active':''}" data-bg="dot">ドット</button>
            <button type="button" class="pill-btn bg-opt ${currentBg==='grid'?'active':''}" data-bg="grid">方眼</button>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" id="btn-save-prof-img" class="pill-btn" style="background:var(--theme-main); color:#fff; padding:6px 12px;">画像保存</button>
            <button type="button" id="close-prof-x" class="circle-icon-btn" style="width:28px; height:28px;"><i data-lucide="x"></i></button>
          </div>
        </div>

        <!-- スクロール可能なプロフィール帳本体 -->
        <div class="prof-scroll-area">
          <div id="prof-sheet-bg" class="prof-sheet-wrapper prof-bg-${currentBg}" style="border-radius:0;">
            <!-- 上段 -->
            <div style="display:flex; gap:10px; margin-bottom:10px;">
              <div style="flex:1;">
                <div class="prof-box" style="margin-bottom:8px;">
                  <div style="font-size:10px; font-weight:700; color:var(--text-accent); margin-bottom:4px;">名前 / 呼び方（あだ名）</div>
                  <input type="text" id="p-name" class="prof-inline-input" style="width:100%;" value="${o?.name || ''}">
                </div>
                <div style="display:flex; gap:6px; margin-bottom:8px;">
                  <div class="prof-box" style="flex:1; margin-bottom:0; padding:8px;">
                    <div style="font-size:10px; font-weight:700; color:var(--text-accent);">誕生日</div>
                    <input type="date" id="p-bday" class="prof-inline-input" style="width:100%; font-size:10px;" value="${o?.birthday || ''}">
                  </div>
                  <div class="prof-box" style="flex:1; margin-bottom:0; padding:8px;">
                    <div style="font-size:10px; font-weight:700; color:var(--text-accent);">周年</div>
                    <input type="date" id="p-anniv" class="prof-inline-input" style="width:100%; font-size:10px;" value="${o?.anniversary || ''}">
                  </div>
                </div>
                <div class="prof-box" style="margin-bottom:0; padding:8px 10px;">
                  <div style="display:flex; align-items:center; gap:4px;">
                    <span style="font-size:10px; font-weight:700; color:var(--text-accent);">タグ</span>
                    <input type="text" id="p-tag-input" class="prof-inline-input" style="flex:1; font-size:11px;">
                    <button type="button" id="btn-add-tag" class="pill-btn no-export-ui" style="padding:3px 8px; font-size:10px;">＋追加</button>
                  </div>
                  <div id="p-tag-list" class="tag-chip-list"></div>
                </div>
              </div>

              <!-- 写真ドラッグ＆拡大縮小エリア -->
              <div style="display:flex; flex-direction:column; align-items:center; gap:4px;">
                <div class="prof-photo-frame" id="p-photo-stage">
                  ${currentImg ? `<img id="p-photo-img" src="${currentImg}" style="transform:translate(calc(-50% + ${imgX}px), calc(-50% + ${imgY}px)) scale(${imgScale});">` : `<div id="p-photo-empty" style="text-align:center; color:var(--text-sub); font-size:10px;"><i data-lucide="user" style="width:26px; height:26px;"></i><div>画像を選択</div></div>`}
                </div>
                <div class="no-export-ui" style="display:flex; gap:4px; align-items:center;">
                  <label class="pill-btn" style="padding:2px 8px; font-size:9px; cursor:pointer;">変更<input type="file" id="p-img-input" accept="image/*" style="display:none;"></label>
                  <input type="range" id="p-img-zoom" min="0.5" max="2.5" step="0.05" value="${imgScale}" style="width:54px;">
                </div>
              </div>
            </div>

            <!-- ＼＼ 私の推し ／／ -->
            <div class="prof-box" style="font-size:11px;">
              <div style="text-align:center; font-weight:900; color:var(--text-accent); margin-bottom:8px;">＼＼ 私の推し ／／</div>
              <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
                <span style="white-space:nowrap;">推しの担当カラーは</span>
                <input type="text" id="p-color-name" class="prof-inline-input" style="flex:1;" value="${o?.colorName || ''}">
                <button type="button" id="btn-open-color-modal" style="width:22px; height:22px; border-radius:50%; background:${currentColor}; border:2px solid #fff; box-shadow:0 0 0 1px var(--theme-border); cursor:pointer; flex-shrink:0;"></button>
                <span style="white-space:nowrap;">だよ！</span>
              </div>
              <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
                <span>推し歴は</span>
                <input type="date" id="p-start" class="prof-inline-input" value="${o?.startDate || ''}">
                <span>から</span>
              </div>
              <div style="display:flex; align-items:center; gap:4px; margin-bottom:6px;">
                <span>推しの</span>
                <input type="text" id="p-like-point" class="prof-inline-input" style="flex:1;" value="${o?.likePoint || ''}">
                <span>が好き</span>
              </div>
              <div style="display:flex; align-items:center; gap:4px; margin-bottom:6px;">
                <span>きっかけは</span>
                <input type="text" id="p-trigger" class="prof-inline-input" style="flex:1;" value="${o?.trigger || ''}">
              </div>
              <div style="display:flex; align-items:center; gap:4px;">
                <span>一番の思い出は</span>
                <input type="text" id="p-memory" class="prof-inline-input" style="flex:1;" value="${o?.memory || ''}">
                <span>だよ</span>
              </div>
            </div>

            <!-- like.（ハート型） ＆ 尊さ・推し度 -->
            <div style="display:flex; gap:8px;">
              <div class="prof-box" style="flex:1.3; text-align:center; padding:10px 8px;">
                <div style="font-weight:900; font-size:11px; color:var(--text-accent); margin-bottom:4px;">like.</div>
                <div style="display:flex; gap:2px; font-size:10px;">
                  <div class="heart-like-item">
                    <div>曲</div>
                    <div class="heart-shape-box">
                      <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                      <input type="text" id="p-like-song" value="${o?.likeSong || ''}">
                    </div>
                  </div>
                  <div class="heart-like-item">
                    <div>ビジュ</div>
                    <div class="heart-shape-box">
                      <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                      <input type="text" id="p-like-visual" value="${o?.likeVisual || ''}">
                    </div>
                  </div>
                  <div class="heart-like-item">
                    <div>表情</div>
                    <div class="heart-shape-box">
                      <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                      <input type="text" id="p-like-face" value="${o?.likeFace || ''}">
                    </div>
                  </div>
                </div>
              </div>
              <div class="prof-box" style="flex:1; text-align:center;">
                <div style="font-weight:900; font-size:11px; color:var(--text-accent);">尊さ・推し度</div>
                <div class="star-rating" id="p-stars">
                  ${[1,2,3,4,5].map(n => `<span data-val="${n}" class="${n <= currentStars ? 'active' : ''}">★</span>`).join('')}
                </div>
                <div style="font-size:10px; font-weight:700; color:var(--text-accent); margin-top:4px;">叶えたい夢・目標</div>
                <input type="text" id="p-dream" class="prof-inline-input" style="width:100%; margin-top:2px;" value="${o?.dream || ''}">
              </div>
            </div>

            <!-- フリースペース -->
            <div class="prof-box">
              <div style="text-align:center; font-weight:900; font-size:11px; color:var(--text-accent); margin-bottom:4px;">フリースペース</div>
              <textarea id="p-free" class="prof-inline-input" rows="2" style="width:100%; resize:none;">${o?.free || ''}</textarea>
            </div>

            <!-- SNSリンク -->
            <div class="prof-box" style="font-size:10px; margin-bottom:4px;">
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                <div>YouTube: <input type="text" id="p-yt" class="prof-inline-input" style="width:65%;" value="${o?.youtube || ''}"></div>
                <div>インスタ: <input type="text" id="p-ig" class="prof-inline-input" style="width:65%;" value="${o?.insta || ''}"></div>
                <div>X: <input type="text" id="p-x" class="prof-inline-input" style="width:78%;" value="${o?.xUrl || ''}"></div>
                <div>FC・公式: <input type="text" id="p-fc" class="prof-inline-input" style="width:60%;" value="${o?.official || ''}"></div>
              </div>
            </div>

            <!-- 右下クレジット -->
            <div style="text-align:right; font-size:9px; color:var(--text-sub); font-weight:700; padding-top:2px;">
              Oshi-log Profile Card
            </div>
          </div>
        </div>

        <!-- 外側下部ボタン -->
        <div class="prof-bottom-bar">
          <button type="button" id="btn-cancel-prof" class="btn-secondary" style="flex:1;">キャンセル</button>
          <button type="button" id="btn-save-prof" class="btn-primary" style="flex:1.6;">この内容で保存する</button>
        </div>
        ${editId ? `<button type="button" id="btn-del-prof" class="btn-danger" style="padding:8px; font-size:12px;">この推しを削除する</button>` : ''}
      </div>
    `;

    modalOverlay.classList.remove('hidden');
    applyThemeColor(currentColor);
    lucide.createIcons();

    // タグ描画＆追加
    function renderTags() {
      const list = document.getElementById('p-tag-list');
      list.innerHTML = tags.map((t, i) => `<span class="tag-chip">#${t}<button type="button" class="no-export-ui" data-idx="${i}">×</button></span>`).join('');
      list.querySelectorAll('button').forEach(b => {
        b.addEventListener('click', () => {
          tags.splice(Number(b.getAttribute('data-idx')), 1);
          renderTags();
        });
      });
    }
    renderTags();
    document.getElementById('btn-add-tag').addEventListener('click', () => {
      const inp = document.getElementById('p-tag-input');
      const val = inp.value.trim().replace(/^#+/, '');
      if (val && !tags.includes(val)) {
        tags.push(val);
        inp.value = '';
        renderTags();
      }
    });

    // 写真の移動・ズーム
    function updatePhotoTransform() {
      const imgEl = document.getElementById('p-photo-img');
      if (imgEl) imgEl.style.transform = `translate(calc(-50% + ${imgX}px), calc(-50% + ${imgY}px)) scale(${imgScale})`;
    }
    const stage = document.getElementById('p-photo-stage');
    let isDragging = false, startX = 0, startY = 0;
    stage.addEventListener('pointerdown', (e) => {
      if (!currentImg) { document.getElementById('p-img-input').click(); return; }
      isDragging = true; startX = e.clientX - imgX; startY = e.clientY - imgY;
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      imgX = e.clientX - startX; imgY = e.clientY - startY;
      updatePhotoTransform();
    });
    stage.addEventListener('pointerup', () => { isDragging = false; });

    document.getElementById('p-img-zoom').addEventListener('input', (e) => {
      imgScale = Number(e.target.value);
      updatePhotoTransform();
    });

    document.getElementById('p-img-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      currentImg = await compressImageFile(file, 600, 0.82);
      imgX = 0; imgY = 0; imgScale = 1;
      document.getElementById('p-img-zoom').value = 1;
      stage.innerHTML = `<img id="p-photo-img" src="${currentImg}" style="transform:translate(-50%, -50%) scale(1);">`;
    });

    // 背景柄切り替え
    modalCard.querySelectorAll('.bg-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        modalCard.querySelectorAll('.bg-opt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentBg = btn.getAttribute('data-bg');
        document.getElementById('prof-sheet-bg').className = `prof-sheet-wrapper prof-bg-${currentBg}`;
      });
    });

    // 星評価
    modalCard.querySelectorAll('#p-stars span').forEach(star => {
      star.addEventListener('click', () => {
        currentStars = Number(star.getAttribute('data-val'));
        modalCard.querySelectorAll('#p-stars span').forEach(s => {
          s.classList.toggle('active', Number(s.getAttribute('data-val')) <= currentStars);
        });
      });
    });

    // 担当カラー選択モーダル
    document.getElementById('btn-open-color-modal').addEventListener('click', () => {
      openColorPickerModal(currentColor, currentImg, (pickedHex) => {
        currentColor = pickedHex;
        document.getElementById('btn-open-color-modal').style.background = pickedHex;
        applyThemeColor(pickedHex);
      });
    });

    // プロフィール帳のみ画像保存（1行テキスト自動省略＆文字見切れ防止付き）
    document.getElementById('btn-save-prof-img').addEventListener('click', async () => {
      const targetEl = document.getElementById('prof-sheet-bg');
      const nameStr = document.getElementById('p-name').value.trim() || 'oshi';
      if (typeof html2canvas !== 'function') {
        alert('画像生成の準備中です。少し待ってからもう一度押してください。');
        return;
      }

      const hiddenEls = targetEl.querySelectorAll('.no-export-ui');
      hiddenEls.forEach(el => el.style.display = 'none');

      const tempReplacements = [];
      targetEl.querySelectorAll('input:not([type="file"]):not([type="range"]), textarea').forEach(inp => {
        const isTextarea = inp.tagName.toLowerCase() === 'textarea';
        const div = document.createElement('div');
        const cs = window.getComputedStyle(inp);
        const rect = inp.getBoundingClientRect();

        div.style.cssText = inp.style.cssText;
        div.className = inp.className;
        div.style.width = `${rect.width}px`;
        div.style.minHeight = `${rect.height}px`;
        div.style.fontSize = cs.fontSize;
        div.style.fontWeight = cs.fontWeight;
        div.style.color = cs.color;
        div.style.lineHeight = '1.35';
        div.style.boxSizing = 'border-box';

        if (isTextarea) {
          div.style.display = 'block';
          div.style.whiteSpace = 'pre-wrap';
          div.style.wordBreak = 'break-word';
        } else {
          div.style.display = 'inline-block';
          div.style.whiteSpace = 'nowrap';
          div.style.overflow = 'hidden';
          div.style.textOverflow = 'ellipsis';
          div.style.verticalAlign = 'middle';
          if (inp.closest('.heart-shape-box')) {
            div.style.textAlign = 'center';
          }
        }

        div.textContent = inp.value;

        inp.parentNode.insertBefore(div, inp);
        inp.style.display = 'none';
        tempReplacements.push({ inp, div });
      });

      try {
        const canvas = await html2canvas(targetEl, { scale: 2, useCORS: true });
        const link = document.createElement('a');
        link.download = `${nameStr}_profile.jpg`;
        link.href = canvas.toDataURL('image/jpeg', 0.92);
        link.click();
      } finally {
        tempReplacements.forEach(({ inp, div }) => {
          div.remove();
          inp.style.display = '';
        });
        hiddenEls.forEach(el => el.style.display = '');
      }
    });

    const closeProf = () => modalOverlay.classList.add('hidden');
    document.getElementById('close-prof-x').addEventListener('click', closeProf);
    document.getElementById('btn-cancel-prof').addEventListener('click', closeProf);

    // 保存
    document.getElementById('btn-save-prof').addEventListener('click', () => {
      const nameVal = document.getElementById('p-name').value.trim();
      if (!nameVal) { alert('推しの名前を入力してください！'); return; }
      try {
        const savedObj = {
          id: editId || null,
          name: nameVal,
          birthday: document.getElementById('p-bday').value,
          anniversary: document.getElementById('p-anniv').value,
          tags: tags,
          group: tags[0] || '',
          color: currentColor,
          colorName: document.getElementById('p-color-name').value.trim(),
          startDate: document.getElementById('p-start').value,
          likePoint: document.getElementById('p-like-point').value,
          trigger: document.getElementById('p-trigger').value,
          memory: document.getElementById('p-memory').value,
          likeSong: document.getElementById('p-like-song').value,
          likeVisual: document.getElementById('p-like-visual').value,
          likeFace: document.getElementById('p-like-face').value,
          stars: currentStars,
          dream: document.getElementById('p-dream').value,
          free: document.getElementById('p-free').value,
          youtube: document.getElementById('p-yt').value.trim(),
          insta: document.getElementById('p-ig').value.trim(),
          xUrl: document.getElementById('p-x').value.trim(),
          official: document.getElementById('p-fc').value.trim(),
          image: currentImg,
          imgX, imgY, imgScale,
          sheetBg: currentBg,
          showOnHome: o?.showOnHome !== undefined ? o.showOnHome : true
        };
        saveOshi(savedObj);
        applyThemeColor(savedObj.color);
        closeProf();
        renderOshiList();
      } catch (err) {
        alert('保存容量の上限に達しました。別の画像を選ぶか不要なデータを整理してください。');
      }
    });

    if (editId) {
      document.getElementById('btn-del-prof').addEventListener('click', () => {
        if (confirm('この推しデータを削除しますか？')) {
          deleteOshi(editId);
          closeProf();
          renderOshiList();
        }
      });
    }
  };
});

// --- 担当カラー選択モーダル（HSB ＋ カラーコード ＋ 画像拡大スポイト） ---
function openColorPickerModal(initialHex, defaultImgSrc, onConfirm) {
  let hsb = hexToHsb(initialHex);
  let tempHex = initialHex;

  const subOverlay = document.createElement('div');
  subOverlay.className = 'modal-overlay';
  subOverlay.style.zIndex = '300';

  subOverlay.innerHTML = `
    <div class="color-picker-modal">
      <h3 style="text-align:center; font-size:15px; font-weight:900; color:var(--text-accent); margin-bottom:12px;">担当カラーを選ぶ</h3>
      
      <div style="background:var(--theme-light); border-radius:14px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <div id="cp-preview" style="width:34px; height:34px; border-radius:10px; background:${tempHex}; border:2px solid #fff;"></div>
          <div>
            <div style="font-size:10px; color:var(--text-sub); font-weight:700;">選択中のカラー</div>
            <div id="cp-hsb-text" style="font-size:11px; font-weight:900;">HSB(${hsb.h}°, ${hsb.s}%, ${hsb.b}%)</div>
          </div>
        </div>
        <div>
          <div style="font-size:9px; color:var(--text-sub); font-weight:700;">カラーコード</div>
          <input type="text" id="cp-hex-input" value="${tempHex}" maxlength="7" style="width:82px; padding:4px 8px; border-radius:999px; border:1px solid var(--theme-border); font-size:12px; font-weight:700; text-align:center;">
        </div>
      </div>

      <div style="display:flex; justify-content:center; gap:6px; margin-bottom:14px;">
        <button type="button" class="pill-btn cp-tab active" data-tab="hsb" style="background:var(--theme-main); color:#fff;">HSB・コード調整</button>
        <button type="button" class="pill-btn cp-tab" data-tab="dropper">画像から拡大スポイト</button>
      </div>

      <!-- HSB調整タブ -->
      <div id="cp-panel-hsb">
        <div class="hsb-row">
          <span style="width:46px; font-size:11px; font-weight:700;">H: <span id="val-h">${hsb.h}</span>°</span>
          <button type="button" class="hsb-step-btn" data-k="h" data-d="-1">−</button>
          <input type="range" id="sl-h" class="hsb-slider" min="0" max="360" value="${hsb.h}" style="background:linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);">
          <button type="button" class="hsb-step-btn" data-k="h" data-d="1">＋</button>
        </div>
        <div class="hsb-row">
          <span style="width:46px; font-size:11px; font-weight:700;">S: <span id="val-s">${hsb.s}</span>%</span>
          <button type="button" class="hsb-step-btn" data-k="s" data-d="-1">−</button>
          <input type="range" id="sl-s" class="hsb-slider" min="0" max="100" value="${hsb.s}">
          <button type="button" class="hsb-step-btn" data-k="s" data-d="1">＋</button>
        </div>
        <div class="hsb-row">
          <span style="width:46px; font-size:11px; font-weight:700;">B: <span id="val-b">${hsb.b}</span>%</span>
          <button type="button" class="hsb-step-btn" data-k="b" data-d="-1">−</button>
          <input type="range" id="sl-b" class="hsb-slider" min="0" max="100" value="${hsb.b}">
          <button type="button" class="hsb-step-btn" data-k="b" data-d="1">＋</button>
        </div>
      </div>

      <!-- 画像拡大スポイトタブ -->
      <div id="cp-panel-dropper" class="hidden" style="text-align:center;">
        <label class="pill-btn" style="cursor:pointer; display:inline-block;">画像を選択する<input type="file" id="cp-drop-file" accept="image/*" style="display:none;"></label>
        <div class="eyedropper-stage" id="cp-drop-stage">
          <canvas id="cp-drop-canvas" width="240" height="240"></canvas>
          <div class="eyedropper-reticle"></div>
        </div>
        <div style="font-size:10px; color:var(--text-sub); margin-bottom:4px;">ドラッグで画像を動かし、中央の丸枠に欲しい色を合わせてください</div>
        <input type="range" id="cp-drop-zoom" min="0.5" max="4" step="0.1" value="1" style="width:180px;">
      </div>

      <div style="display:flex; gap:8px; margin-top:16px;">
        <button type="button" id="cp-cancel" class="btn-secondary" style="flex:1;">戻る</button>
        <button type="button" id="cp-ok" class="btn-primary" style="flex:1.5;">この色で決定する</button>
      </div>
    </div>
  `;
  document.body.appendChild(subOverlay);

  function syncFromHsb() {
    tempHex = hsbToHex(hsb.h, hsb.s, hsb.b);
    subOverlay.querySelector('#cp-preview').style.background = tempHex;
    subOverlay.querySelector('#cp-hsb-text').textContent = `HSB(${hsb.h}°, ${hsb.s}%, ${hsb.b}%)`;
    subOverlay.querySelector('#cp-hex-input').value = tempHex;
    subOverlay.querySelector('#val-h').textContent = hsb.h;
    subOverlay.querySelector('#val-s').textContent = hsb.s;
    subOverlay.querySelector('#val-b').textContent = hsb.b;
    subOverlay.querySelector('#sl-h').value = hsb.h;
    subOverlay.querySelector('#sl-s').value = hsb.s;
    subOverlay.querySelector('#sl-b').value = hsb.b;
    const pureHue = hsbToHex(hsb.h, 100, 100);
    subOverlay.querySelector('#sl-s').style.background = `linear-gradient(to right, #fff, ${pureHue})`;
    subOverlay.querySelector('#sl-b').style.background = `linear-gradient(to right, #000, ${pureHue})`;
  }
  syncFromHsb();

  ['h', 's', 'b'].forEach(k => {
    subOverlay.querySelector(`#sl-${k}`).addEventListener('input', (e) => {
      hsb[k] = Number(e.target.value);
      syncFromHsb();
    });
  });

  subOverlay.querySelectorAll('.hsb-step-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-k');
      const d = Number(btn.getAttribute('data-d'));
      const max = k === 'h' ? 360 : 100;
      hsb[k] = Math.max(0, Math.min(max, hsb[k] + d));
      syncFromHsb();
    });
  });

  subOverlay.querySelector('#cp-hex-input').addEventListener('input', (e) => {
    let val = e.target.value.trim();
    if (!val.startsWith('#')) val = '#' + val;
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
      hsb = hexToHsb(val);
      syncFromHsb();
    }
  });

  // タブ切り替え
  subOverlay.querySelectorAll('.cp-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      subOverlay.querySelectorAll('.cp-tab').forEach(t => { t.style.background = 'var(--theme-light)'; t.style.color = 'var(--text-accent)'; });
      tab.style.background = 'var(--theme-main)'; tab.style.color = '#fff';
      const isHsb = tab.getAttribute('data-tab') === 'hsb';
      subOverlay.querySelector('#cp-panel-hsb').classList.toggle('hidden', !isHsb);
      subOverlay.querySelector('#cp-panel-dropper').classList.toggle('hidden', isHsb);
    });
  });

  // 画像スポイト処理
  const canvas = subOverlay.querySelector('#cp-drop-canvas');
  const ctx = canvas.getContext('2d');
  let dropImg = new Image(), dx = 0, dy = 0, dScale = 1, dDrag = false, dsx = 0, dsy = 0;

  function drawDropper() {
    ctx.clearRect(0, 0, 240, 240);
    if (!dropImg.src) return;
    ctx.save();
    ctx.translate(120 + dx, 120 + dy);
    ctx.scale(dScale, dScale);
    ctx.drawImage(dropImg, -dropImg.width / 2, -dropImg.height / 2);
    ctx.restore();
    const pixel = ctx.getImageData(120, 120, 1, 1).data;
    if (pixel[3] > 0) {
      const hex = `#${[pixel[0], pixel[1], pixel[2]].map(v => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
      hsb = hexToHsb(hex);
      syncFromHsb();
    }
  }

  if (defaultImgSrc) {
    dropImg.onload = () => { dScale = 240 / Math.max(dropImg.width, dropImg.height); drawDropper(); };
    dropImg.src = defaultImgSrc;
  }

  subOverlay.querySelector('#cp-drop-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = (ev) => {
      dropImg.onload = () => { dx = 0; dy = 0; dScale = 240 / Math.max(dropImg.width, dropImg.height); drawDropper(); };
      dropImg.src = ev.target.result;
    };
    r.readAsDataURL(file);
  });

  const dropStage = subOverlay.querySelector('#cp-drop-stage');
  dropStage.addEventListener('pointerdown', (e) => { dDrag = true; dsx = e.clientX - dx; dsy = e.clientY - dy; dropStage.setPointerCapture(e.pointerId); });
  dropStage.addEventListener('pointermove', (e) => { if (!dDrag) return; dx = e.clientX - dsx; dy = e.clientY - dsy; drawDropper(); });
  dropStage.addEventListener('pointerup', () => { dDrag = false; });
  subOverlay.querySelector('#cp-drop-zoom').addEventListener('input', (e) => { dScale = Number(e.target.value); drawDropper(); });

  subOverlay.querySelector('#cp-cancel').addEventListener('click', () => subOverlay.remove());
  subOverlay.querySelector('#cp-ok').addEventListener('click', () => {
    onConfirm(tempHex);
    subOverlay.remove();
  });
}