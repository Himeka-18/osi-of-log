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
  let returnToOshiManageOnBack = false;

  window.backToSystemMenu = function() {
    if (returnToOshiManageOnBack) {
      returnToOshiManageOnBack = false;
      subpageGeneric.classList.add('hidden');
      subpageOshi.classList.remove('hidden');
      renderOshiList();
      return;
    }
    isHomeSelectMode = false;
    updateHomeSelectBtnUI();
    document.querySelectorAll('.sys-subpage').forEach(el => el.classList.add('hidden'));
    sysMainMenu.classList.remove('hidden');
  };

  document.querySelectorAll('.sys-card').forEach(card => {
    card.addEventListener('click', () => {
      const target = card.getAttribute('data-subpage');
      const title = card.querySelector('.sys-title').textContent.trim();
      sysMainMenu.classList.add('hidden');

      if (target === 'oshi-manage' || title === '推し管理') {
        subpageOshi.classList.remove('hidden');
        renderOshiList();
      } else if (target === 'tags-templates' || title === 'タグ・定型文') {
        document.getElementById('generic-subpage-title').textContent = title;
        subpageGeneric.classList.remove('hidden');
        if (typeof renderTagsTemplatesPage === 'function') {
          renderTagsTemplatesPage();
        }
      } else if (target === 'my-card' || title === 'マイカード') {
        document.getElementById('generic-subpage-title').textContent = title;
        subpageGeneric.classList.remove('hidden');
        if (typeof renderMyCardPage === 'function') {
          renderMyCardPage();
        }
      } else if (target === 'data-manage' || title === 'データ管理') {
        document.getElementById('generic-subpage-title').textContent = title;
        subpageGeneric.classList.remove('hidden');
        if (typeof renderDataManagePage === 'function') {
          renderDataManagePage();
        }
      } else {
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

  // ホーム表示選択モードの切り替え（完了時にチェック中の推しからカラーを再抽選）
  document.getElementById('btn-select-home-oshi').addEventListener('click', () => {
    isHomeSelectMode = !isHomeSelectMode;
    updateHomeSelectBtnUI();
    if (!isHomeSelectMode && typeof initRandomOshiTheme === 'function') {
      initRandomOshiTheme();
    }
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

  // 推しカード選択（「選択中」バッジの切り替えのみ行い、全体カラーは急に変わらない）
  window.selectActiveOshi = function(id) {
    if (isHomeSelectMode) {
      const cb = document.getElementById(`home-cb-${id}`);
      if (cb) {
        cb.checked = !cb.checked;
        toggleHomeDisplayOshi(id, cb.checked);
      }
      return;
    }
    localStorage.setItem('oshilog_selected_oshi_id', id);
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

  // プロフィール帳ページ表示（別ページ遷移型）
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

    // サブページへ切り替え
    returnToOshiManageOnBack = true;
    subpageOshi.classList.add('hidden');
    document.getElementById('generic-subpage-title').textContent = editId ? '推しの編集' : '推しの追加';
    const body = document.getElementById('generic-subpage-body');
    subpageGeneric.classList.remove('hidden');

    body.innerHTML = `
      <div id="oshi-prof-scope" class="mycard-scope">
        <!-- 上部ツールバー（柄切り替え・画像保存） -->
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:10px; flex-wrap:wrap;">
          <div class="prof-bg-tabs" style="border:1px solid var(--theme-border);">
            <button type="button" class="pill-btn bg-opt ${currentBg==='plain'?'active':''}" data-bg="plain">無地</button>
            <button type="button" class="pill-btn bg-opt ${currentBg==='check'?'active':''}" data-bg="check">チェック</button>
            <button type="button" class="pill-btn bg-opt ${currentBg==='dot'?'active':''}" data-bg="dot">ドット</button>
            <button type="button" class="pill-btn bg-opt ${currentBg==='grid'?'active':''}" data-bg="grid">方眼</button>
          </div>
          <button type="button" id="btn-save-prof-img" class="pill-btn" style="background:var(--theme-main); color:#fff; padding:6px 12px;">画像保存</button>
        </div>

        <!-- プロフィール帳シート本体 -->
        <div id="prof-sheet-bg" class="prof-sheet-wrapper prof-bg-${currentBg}" style="border-radius:20px; box-shadow:0 4px 14px rgba(0,0,0,0.05);">
          <!-- 上段 -->
          <div style="display:flex; gap:10px; margin-bottom:10px;">
            <div style="flex:1; min-width:0;">
              <div class="prof-box" style="margin-bottom:8px;">
                <div class="mycard-label">名前 / 呼び方（あだ名）</div>
                <input type="text" id="p-name" class="prof-inline-input" style="width:100%;" value="${o?.name || ''}">
              </div>
              <div style="display:flex; gap:6px; margin-bottom:8px;">
                <div class="prof-box" style="flex:1; margin-bottom:0; padding:8px;">
                  <div class="mycard-label">誕生日</div>
                  <input type="date" id="p-bday" class="prof-inline-input" style="width:100%; font-size:10px;" value="${o?.birthday || ''}">
                </div>
                <div class="prof-box" style="flex:1; margin-bottom:0; padding:8px;">
                  <div class="mycard-label">周年</div>
                  <input type="date" id="p-anniv" class="prof-inline-input" style="width:100%; font-size:10px;" value="${o?.anniversary || ''}">
                </div>
              </div>
              <div class="prof-box" style="margin-bottom:0; padding:8px 10px;">
                <div style="display:flex; align-items:center; gap:4px;">
                  <span style="font-size:10px; font-weight:700; color:var(--mc-main);">タグ</span>
                  <input type="text" id="p-tag-input" class="prof-inline-input no-export-ui" style="flex:1; font-size:11px;">
                  <button type="button" id="btn-add-tag" class="pill-btn no-export-ui" style="padding:3px 8px; font-size:10px;">＋追加</button>
                </div>
                <div id="p-tag-list" class="tag-chip-list"></div>
              </div>
            </div>

            <!-- 写真ドラッグ＆拡大縮小エリア -->
            <div style="display:flex; flex-direction:column; align-items:center; gap:4px; flex-shrink:0;">
              <div class="prof-photo-frame rect-frame" id="p-photo-stage">
                ${currentImg ? `<img id="p-photo-img" src="${currentImg}" style="transform:translate(calc(-50% + ${imgX}px), calc(-50% + ${imgY}px)) scale(${imgScale});">` : `<div id="p-photo-empty" style="text-align:center; color:var(--mc-main); font-size:10px;"><i data-lucide="user" style="width:26px; height:26px;"></i><div>画像を選択</div></div>`}
              </div>
              <div class="no-export-ui" style="display:flex; gap:4px; align-items:center;">
                <label class="pill-btn" style="padding:2px 8px; font-size:9px; cursor:pointer;">変更<input type="file" id="p-img-input" accept="image/*" style="display:none;"></label>
                <input type="range" id="p-img-zoom" min="0.5" max="2.5" step="0.05" value="${imgScale}" style="width:54px;">
              </div>
            </div>
          </div>

          <!-- ＼＼ 私の推し ／／ -->
          <div class="prof-box" style="font-size:11px;">
            <div class="mycard-section-title">＼＼ 私の推し ／／</div>
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
              <span style="white-space:nowrap;">推しの担当カラーは</span>
              <input type="text" id="p-color-name" class="prof-inline-input" style="flex:1;" value="${o?.colorName || ''}">
              <button type="button" id="btn-open-color-modal" style="width:22px; height:22px; border-radius:50%; background:${currentColor}; border:2px solid #fff; box-shadow:0 0 0 1px var(--mc-border); cursor:pointer; flex-shrink:0;"></button>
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
              <div style="font-weight:900; font-size:11px; color:var(--mc-main); margin-bottom:4px;">like.</div>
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
              <div style="font-weight:900; font-size:11px; color:var(--mc-main);">尊さ・推し度</div>
              <div class="star-rating" id="p-stars">
                ${[1,2,3,4,5].map(n => `<span data-val="${n}" class="${n <= currentStars ? 'active' : ''}">★</span>`).join('')}
              </div>
              <div style="font-size:10px; font-weight:700; color:var(--mc-main); margin-top:4px;">叶えたい夢・目標</div>
              <input type="text" id="p-dream" class="prof-inline-input" style="width:100%; margin-top:2px;" value="${o?.dream || ''}">
            </div>
          </div>

          <!-- フリースペース -->
          <div class="prof-box">
            <div class="mycard-section-title">フリースペース</div>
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
          <div style="text-align:right; font-size:9px; color:var(--mc-main); opacity:0.75; font-weight:700; padding-top:2px;">
            Oshi-log Profile Card
          </div>
        </div>

        <!-- 下部保存・キャンセルボタン -->
        <div style="display:flex; gap:8px; margin-top:12px;">
          <button type="button" id="btn-cancel-prof" class="btn-secondary" style="flex:1;">キャンセル</button>
          <button type="button" id="btn-save-prof" class="btn-primary" style="flex:1.6;">この内容で保存する</button>
        </div>
        ${editId ? `<button type="button" id="btn-del-prof" class="btn-danger" style="width:100%; margin-top:8px; padding:8px; font-size:12px;">この推しを削除する</button>` : ''}
      </div>
    `;

    const scopeRoot = document.getElementById('oshi-prof-scope');
    applyMyCardScopeColor(scopeRoot, currentColor);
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
    body.querySelectorAll('.bg-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        body.querySelectorAll('.bg-opt').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentBg = btn.getAttribute('data-bg');
        document.getElementById('prof-sheet-bg').className = `prof-sheet-wrapper prof-bg-${currentBg}`;
      });
    });

    // 星評価
    body.querySelectorAll('#p-stars span').forEach(star => {
      star.addEventListener('click', () => {
        currentStars = Number(star.getAttribute('data-val'));
        body.querySelectorAll('#p-stars span').forEach(s => {
          s.classList.toggle('active', Number(s.getAttribute('data-val')) <= currentStars);
        });
      });
    });

    // 担当カラー選択モーダル（カード内だけプレビュー反映）
    document.getElementById('btn-open-color-modal').addEventListener('click', () => {
      openColorPickerModal(currentColor, currentImg, (pickedHex) => {
        currentColor = pickedHex;
        document.getElementById('btn-open-color-modal').style.background = pickedHex;
        applyMyCardScopeColor(scopeRoot, pickedHex);
      });
    });

    // プロフィール帳のみ画像保存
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

    const closeProf = () => {
      backToSystemMenu();
      if (typeof initRandomOshiTheme === 'function') initRandomOshiTheme();
    };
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
        closeProf();
      } catch (err) {
        alert('保存容量の上限に達しました。別の画像を選ぶか不要なデータを整理してください。');
      }
    });

    if (editId) {
      document.getElementById('btn-del-prof').addEventListener('click', () => {
        if (confirm('この推しデータを削除しますか？')) {
          deleteOshi(editId);
          closeProf();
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
// =========================================================
// タグ・定型文管理（フォルダ分け対応・初期サンプルなし）
// =========================================================
const STORAGE_KEY_TT_DATA = 'oshilog_tags_templates_v1';

function getTagsTemplatesData() {
  const SEED_KEY = 'oshilog_tt_genre_seeded_v1';
  let data = { tagFolders: [], tags: [], templateFolders: [], templates: [] };

  try {
    const raw = localStorage.getItem(STORAGE_KEY_TT_DATA);
    if (raw) {
      const parsed = JSON.parse(raw);
      data = {
        tagFolders: Array.isArray(parsed.tagFolders) ? parsed.tagFolders : [],
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
        templateFolders: Array.isArray(parsed.templateFolders) ? parsed.templateFolders : [],
        templates: Array.isArray(parsed.templates) ? parsed.templates : []
      };
    }
  } catch (e) {}

  // 初回のみ「ジャンル」フォルダと標準タグを自動追加（消した後に復活しない）
  if (!localStorage.getItem(SEED_KEY)) {
    const hasGenre = data.tagFolders.some(f => f.id === 'folder_default_genre');
    if (!hasGenre) {
      data.tagFolders.push({ id: 'folder_default_genre', name: 'ジャンル' });
      const defaults = ['ライブ', 'イベント', 'グッズ', '遠征', '記念日', '配信'];
      defaults.forEach((name, idx) => {
        if (!data.tags.some(t => t.name === name)) {
          data.tags.push({
            id: `tag_default_${idx}`,
            name,
            folderId: 'folder_default_genre'
          });
        }
      });
      localStorage.setItem(STORAGE_KEY_TT_DATA, JSON.stringify(data));
    }
    localStorage.setItem(SEED_KEY, '1');
  }

  return data;
}

function saveTagsTemplatesData(data) {
  localStorage.setItem(STORAGE_KEY_TT_DATA, JSON.stringify(data));
}

let currentTtTab = 'tags'; // 'tags' | 'templates'

window.renderTagsTemplatesPage = function() {
  const body = document.getElementById('generic-subpage-body');
  const data = getTagsTemplatesData();

  body.innerHTML = `
    <div class="tt-tabs">
      <button type="button" class="tt-tab-btn ${currentTtTab === 'tags' ? 'active' : ''}" onclick="switchTtTab('tags')">タグ管理</button>
      <button type="button" class="tt-tab-btn ${currentTtTab === 'templates' ? 'active' : ''}" onclick="switchTtTab('templates')">定型文管理</button>
    </div>

    <div style="display:flex; gap:8px; margin-bottom:14px;">
      <button type="button" class="pill-btn" style="flex:1; padding:9px;" onclick="createTtFolder()">＋ フォルダ作成</button>
      <button type="button" class="btn-primary" style="flex:1.4; padding:9px; font-size:12px;" onclick="${currentTtTab === 'tags' ? 'openAddTagModal()' : 'openTemplateModal(null)'}">
        ${currentTtTab === 'tags' ? '＋ タグを追加' : '＋ 定型文を追加'}
      </button>
    </div>

    <div id="tt-content-area"></div>
  `;

  const area = document.getElementById('tt-content-area');

  if (currentTtTab === 'tags') {
    // --- タグ管理表示 ---
    if (data.tagFolders.length === 0 && data.tags.length === 0) {
      area.innerHTML = `<p style="text-align:center; color:var(--text-sub); font-size:12px; padding:30px 0;">まだタグやフォルダがありません。<br>上のボタンから追加できます！</p>`;
    } else {
      let html = '';
      // フォルダごとの描画
      data.tagFolders.forEach(folder => {
        const folderTags = data.tags.filter(t => t.folderId === folder.id);
        html += `
          <div class="folder-box">
            <div class="folder-header">
              <div class="folder-title-wrap"><i data-lucide="folder" style="width:15px; height:15px;"></i><span>${folder.name}</span></div>
              <div class="folder-actions">
                <button type="button" class="pill-btn" style="padding:3px 8px; font-size:10px;" onclick="openAddTagModal('${folder.id}')">＋追加</button>
                <button type="button" class="pill-btn" style="padding:3px 8px; font-size:10px;" onclick="renameTtFolder('${folder.id}')">名前変更</button>
                <button type="button" class="pill-btn" style="padding:3px 8px; font-size:10px; color:#c94a4a;" onclick="deleteTtFolder('${folder.id}')">削除</button>
              </div>
            </div>
            <div class="tt-tag-wrap">
              ${folderTags.length > 0
                ? folderTags.map(t => `<span class="tt-tag-item">#${t.name}<button type="button" onclick="deleteTtTag('${t.id}')">×</button></span>`).join('')
                : `<span style="font-size:11px; color:var(--text-sub);">このフォルダにはまだタグがありません</span>`}
            </div>
          </div>
        `;
      });

      // 未分類タグ
      const uncategorizedTags = data.tags.filter(t => !t.folderId || !data.tagFolders.some(f => f.id === t.folderId));
      if (uncategorizedTags.length > 0) {
        html += `
          <div class="folder-box">
            <div class="folder-header">
              <div class="folder-title-wrap"><i data-lucide="tag" style="width:15px; height:15px;"></i><span>未分類のタグ</span></div>
            </div>
            <div class="tt-tag-wrap">
              ${uncategorizedTags.map(t => `<span class="tt-tag-item">#${t.name}<button type="button" onclick="deleteTtTag('${t.id}')">×</button></span>`).join('')}
            </div>
          </div>
        `;
      }
      area.innerHTML = html;
    }
  } else {
    // --- 定型文管理表示 ---
    if (data.templateFolders.length === 0 && data.templates.length === 0) {
      area.innerHTML = `<p style="text-align:center; color:var(--text-sub); font-size:12px; padding:30px 0;">まだ定型文やフォルダがありません。<br>上のボタンから追加できます！</p>`;
    } else {
      let html = '';
      data.templateFolders.forEach(folder => {
        const folderTemps = data.templates.filter(item => item.folderId === folder.id);
        html += `
          <div class="folder-box">
            <div class="folder-header">
              <div class="folder-title-wrap"><i data-lucide="folder" style="width:15px; height:15px;"></i><span>${folder.name}</span></div>
              <div class="folder-actions">
                <button type="button" class="pill-btn" style="padding:3px 8px; font-size:10px;" onclick="openTemplateModal(null, '${folder.id}')">＋追加</button>
                <button type="button" class="pill-btn" style="padding:3px 8px; font-size:10px;" onclick="renameTtFolder('${folder.id}')">名前変更</button>
                <button type="button" class="pill-btn" style="padding:3px 8px; font-size:10px; color:#c94a4a;" onclick="deleteTtFolder('${folder.id}')">削除</button>
              </div>
            </div>
            ${folderTemps.length > 0
              ? folderTemps.map(item => renderTemplateCardHtml(item)).join('')
              : `<div style="font-size:11px; color:var(--text-sub);">このフォルダにはまだ定型文がありません</div>`}
          </div>
        `;
      });

      const uncategorizedTemps = data.templates.filter(item => !item.folderId || !data.templateFolders.some(f => f.id === item.folderId));
      if (uncategorizedTemps.length > 0) {
        html += `
          <div class="folder-box">
            <div class="folder-header">
              <div class="folder-title-wrap"><i data-lucide="file-text" style="width:15px; height:15px;"></i><span>未分類の定型文</span></div>
            </div>
            ${uncategorizedTemps.map(item => renderTemplateCardHtml(item)).join('')}
          </div>
        `;
      }
      area.innerHTML = html;
    }
  }

  lucide.createIcons();
};

function renderTemplateCardHtml(item) {
  return `
    <div class="template-card">
      <div class="template-card-head">
        <span class="template-title">${item.title}</span>
        <div style="display:flex; gap:4px; flex-shrink:0;">
          <button type="button" class="pill-btn" style="background:var(--theme-main); color:#fff; padding:3px 10px; font-size:10px;" onclick="copyTemplateText('${item.id}', this)">コピー</button>
          <button type="button" class="pill-btn" style="padding:3px 8px; font-size:10px;" onclick="openTemplateModal('${item.id}')">編集</button>
        </div>
      </div>
      <div class="template-body">${item.body}</div>
    </div>
  `;
}

window.switchTtTab = function(tab) {
  currentTtTab = tab;
  renderTagsTemplatesPage();
};

// フォルダ作成
window.createTtFolder = function() {
  const label = currentTtTab === 'tags' ? 'タグ用フォルダ名' : '定型文用フォルダ名';
  const name = prompt(`${label}を入力してください`);
  if (!name || !name.trim()) return;
  const data = getTagsTemplatesData();
  const newFolder = { id: 'fld_' + Date.now(), name: name.trim() };
  if (currentTtTab === 'tags') data.tagFolders.push(newFolder);
  else data.templateFolders.push(newFolder);
  saveTagsTemplatesData(data);
  renderTagsTemplatesPage();
};

// フォルダ名前変更
window.renameTtFolder = function(folderId) {
  const data = getTagsTemplatesData();
  const list = currentTtTab === 'tags' ? data.tagFolders : data.templateFolders;
  const target = list.find(f => f.id === folderId);
  if (!target) return;
  const nextName = prompt('新しいフォルダ名を入力してください', target.name);
  if (!nextName || !nextName.trim()) return;
  target.name = nextName.trim();
  saveTagsTemplatesData(data);
  renderTagsTemplatesPage();
};

// フォルダ削除（中のタグ・定型文は消さずに「未分類」へ移動）
window.deleteTtFolder = function(folderId) {
  if (!confirm('このフォルダを削除しますか？（中の項目は「未分類」に残ります）')) return;
  const data = getTagsTemplatesData();
  if (currentTtTab === 'tags') {
    data.tagFolders = data.tagFolders.filter(f => f.id !== folderId);
    data.tags.forEach(t => { if (t.folderId === folderId) t.folderId = ''; });
  } else {
    data.templateFolders = data.templateFolders.filter(f => f.id !== folderId);
    data.templates.forEach(t => { if (t.folderId === folderId) t.folderId = ''; });
  }
  saveTagsTemplatesData(data);
  renderTagsTemplatesPage();
};

// タグ追加モーダル
window.openAddTagModal = function(defaultFolderId = '') {
  const data = getTagsTemplatesData();
  const modalOverlay = document.getElementById('modal-overlay');
  const modalCard = document.getElementById('modal-card-container');

  modalCard.style.background = 'var(--bg-card)';
  modalCard.style.boxShadow = '';
  modalCard.style.maxHeight = '85vh';
  modalCard.style.overflow = 'auto';

  modalCard.innerHTML = `
    <div style="padding:18px;">
      <h3 style="text-align:center; font-size:15px; font-weight:900; color:var(--text-accent); margin-bottom:14px;">タグを追加</h3>
      <div style="margin-bottom:10px;">
        <div style="font-size:11px; font-weight:700; color:var(--text-accent); margin-bottom:4px;">フォルダを選択</div>
        <select id="tt-tag-folder" class="prof-inline-input" style="width:100%; padding:8px;">
          <option value="">未分類</option>
          ${data.tagFolders.map(f => `<option value="${f.id}" ${f.id === defaultFolderId ? 'selected' : ''}>${f.name}</option>`).join('')}
        </select>
      </div>
      <div style="margin-bottom:16px;">
        <div style="font-size:11px; font-weight:700; color:var(--text-accent); margin-bottom:4px;">タグ名（#は自動で付きます）</div>
        <input type="text" id="tt-tag-name" class="prof-inline-input" style="width:100%; padding:8px;" placeholder="例: 現場記録">
      </div>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn-secondary" style="flex:1;" onclick="document.getElementById('modal-overlay').classList.add('hidden')">キャンセル</button>
        <button type="button" class="btn-primary" style="flex:1.5;" id="btn-save-tt-tag">追加する</button>
      </div>
    </div>
  `;
  modalOverlay.classList.remove('hidden');

  document.getElementById('btn-save-tt-tag').addEventListener('click', () => {
    const raw = document.getElementById('tt-tag-name').value.trim().replace(/^#+/, '');
    if (!raw) { alert('タグ名を入力してください'); return; }
    const folderId = document.getElementById('tt-tag-folder').value;
    data.tags.push({ id: 'tag_' + Date.now(), name: raw, folderId });
    saveTagsTemplatesData(data);
    modalOverlay.classList.add('hidden');
    renderTagsTemplatesPage();
  });
};

window.deleteTtTag = function(tagId) {
  const data = getTagsTemplatesData();
  data.tags = data.tags.filter(t => t.id !== tagId);
  saveTagsTemplatesData(data);
  renderTagsTemplatesPage();
};

// 定型文追加・編集モーダル
window.openTemplateModal = function(editId = null, defaultFolderId = '') {
  const data = getTagsTemplatesData();
  const target = editId ? data.templates.find(t => t.id === editId) : null;
  const selectedFolder = target ? target.folderId : defaultFolderId;

  const modalOverlay = document.getElementById('modal-overlay');
  const modalCard = document.getElementById('modal-card-container');

  modalCard.style.background = 'var(--bg-card)';
  modalCard.style.boxShadow = '';
  modalCard.style.maxHeight = '85vh';
  modalCard.style.overflow = 'auto';

  modalCard.innerHTML = `
    <div style="padding:18px;">
      <h3 style="text-align:center; font-size:15px; font-weight:900; color:var(--text-accent); margin-bottom:14px;">
        ${target ? '定型文を編集' : '定型文を追加'}
      </h3>
      <div style="margin-bottom:10px;">
        <div style="font-size:11px; font-weight:700; color:var(--text-accent); margin-bottom:4px;">フォルダを選択</div>
        <select id="tt-temp-folder" class="prof-inline-input" style="width:100%; padding:8px;">
          <option value="">未分類</option>
          ${data.templateFolders.map(f => `<option value="${f.id}" ${f.id === selectedFolder ? 'selected' : ''}>${f.name}</option>`).join('')}
        </select>
      </div>
      <div style="margin-bottom:10px;">
        <div style="font-size:11px; font-weight:700; color:var(--text-accent); margin-bottom:4px;">タイトル</div>
        <input type="text" id="tt-temp-title" class="prof-inline-input" style="width:100%; padding:8px;" value="${target ? target.title : ''}" placeholder="例: グッズ交換ポスト用">
      </div>
      <div style="margin-bottom:16px;">
        <div style="font-size:11px; font-weight:700; color:var(--text-accent); margin-bottom:4px;">本文</div>
        <textarea id="tt-temp-body" class="prof-inline-input" rows="5" style="width:100%; padding:8px; resize:vertical;" placeholder="コピーして使いたい文章を入力">${target ? target.body : ''}</textarea>
      </div>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn-secondary" style="flex:1;" onclick="document.getElementById('modal-overlay').classList.add('hidden')">キャンセル</button>
        <button type="button" class="btn-primary" style="flex:1.5;" id="btn-save-tt-temp">保存する</button>
      </div>
      ${target ? `<button type="button" class="btn-danger" style="width:100%; margin-top:8px; padding:8px; font-size:12px;" id="btn-del-tt-temp">この定型文を削除する</button>` : ''}
    </div>
  `;
  modalOverlay.classList.remove('hidden');

  document.getElementById('btn-save-tt-temp').addEventListener('click', () => {
    const title = document.getElementById('tt-temp-title').value.trim();
    const bodyText = document.getElementById('tt-temp-body').value;
    if (!title || !bodyText.trim()) { alert('タイトルと本文を入力してください'); return; }
    const folderId = document.getElementById('tt-temp-folder').value;

    if (target) {
      target.title = title;
      target.body = bodyText;
      target.folderId = folderId;
    } else {
      data.templates.push({ id: 'tmp_' + Date.now(), title, body: bodyText, folderId });
    }
    saveTagsTemplatesData(data);
    modalOverlay.classList.add('hidden');
    renderTagsTemplatesPage();
  });

  if (target) {
    document.getElementById('btn-del-tt-temp').addEventListener('click', () => {
      if (!confirm('この定型文を削除しますか？')) return;
      data.templates = data.templates.filter(t => t.id !== target.id);
      saveTagsTemplatesData(data);
      modalOverlay.classList.add('hidden');
      renderTagsTemplatesPage();
    });
  }
};

// 定型文ワンタップコピー
window.copyTemplateText = async function(tempId, btnEl) {
  const data = getTagsTemplatesData();
  const target = data.templates.find(t => t.id === tempId);
  if (!target) return;
  try {
    await navigator.clipboard.writeText(target.body);
    const orig = btnEl.textContent;
    btnEl.textContent = 'コピー済！';
    setTimeout(() => { btnEl.textContent = orig; }, 1200);
  } catch (e) {
    alert('コピーに失敗しました');
  }
};
// =========================================================
// マイカード（自分特化オタクプロフィールカード）
// =========================================================
const STORAGE_KEY_MYCARD = 'oshilog_mycard_v1';

function getMyCardData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MYCARD);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    name: '',
    callStyle: '',
    age: '',
    area: '',
    color: '#8c6d5e',
    sheetBg: 'grid',
    image: '',
    imgX: 0,
    imgY: 0,
    imgScale: 1,
    genre: '',
    tags: [],
    motto: '',
    stance: '',
    accountPolicy: '',
    ngList: '',
    free: '',
    xUrl: '',
    insta: '',
    tiktok: '',
    otherUrl: ''
  };
}

function saveMyCardData(data) {
  localStorage.setItem(STORAGE_KEY_MYCARD, JSON.stringify(data));
}

function applyMyCardScopeColor(scopeEl, hexColor) {
  if (!scopeEl || !hexColor) return;
  scopeEl.style.setProperty('--mc-main', hexColor);
  scopeEl.style.setProperty('--mc-light', `${hexColor}22`);
  scopeEl.style.setProperty('--mc-border', `${hexColor}55`);
}

window.renderMyCardPage = function() {
  const body = document.getElementById('generic-subpage-body');
  const d = getMyCardData();

  let currentBg = d.sheetBg || 'grid';
  let currentColor = d.color || '#8c6d5e';
  let currentImg = d.image || '';
  let imgX = d.imgX || 0;
  let imgY = d.imgY || 0;
  let imgScale = d.imgScale || 1;
  let tags = Array.isArray(d.tags) ? [...d.tags] : [];

  body.innerHTML = `
    <div id="mycard-scope-root" class="mycard-scope">
      <!-- 上部ツールバー（柄切り替え・カラー・画像保存） -->
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:10px; flex-wrap:wrap;">
        <div class="prof-bg-tabs" style="border:1px solid var(--theme-border);">
          <button type="button" class="pill-btn mc-bg-opt ${currentBg==='plain'?'active':''}" data-bg="plain">無地</button>
          <button type="button" class="pill-btn mc-bg-opt ${currentBg==='check'?'active':''}" data-bg="check">チェック</button>
          <button type="button" class="pill-btn mc-bg-opt ${currentBg==='dot'?'active':''}" data-bg="dot">ドット</button>
          <button type="button" class="pill-btn mc-bg-opt ${currentBg==='grid'?'active':''}" data-bg="grid">方眼</button>
        </div>
        <div style="display:flex; gap:6px; align-items:center;">
          <button type="button" id="btn-mc-color" class="pill-btn" style="display:inline-flex; align-items:center; gap:5px; padding:5px 10px;">
            <span id="mc-color-dot" style="width:12px; height:12px; border-radius:50%; background:${currentColor}; border:1px solid #fff;"></span>
            <span>色</span>
          </button>
          <button type="button" id="btn-mc-export-img" class="pill-btn" style="background:var(--theme-main); color:#fff; padding:6px 12px;">画像保存</button>
        </div>
      </div>

      <!-- マイカード本体シート -->
      <div id="mycard-sheet-bg" class="prof-sheet-wrapper prof-bg-${currentBg}" style="border-radius:20px; box-shadow:0 4px 14px rgba(0,0,0,0.05);">
        <!-- ヘッダータイトル -->
        <div style="text-align:center; font-weight:900; font-size:13px; color:var(--mc-main); letter-spacing:0.08em; margin-bottom:10px;">
          ★ MY OTAKU PROFILE ★
        </div>

        <!-- 上段：基本属性 ＋ アイコン写真 -->
        <div style="display:flex; gap:10px; align-items:center; margin-bottom:10px;">
          <div style="display:flex; flex-direction:column; align-items:center; gap:4px; flex-shrink:0;">
            <div class="prof-photo-frame" id="mc-photo-stage">
              ${currentImg ? `<img id="mc-photo-img" src="${currentImg}" style="transform:translate(calc(-50% + ${imgX}px), calc(-50% + ${imgY}px)) scale(${imgScale});">` : `<div style="text-align:center; color:var(--mc-main); font-size:9px;"><i data-lucide="user" style="width:24px; height:24px;"></i><div>アイコン</div></div>`}
            </div>
            <div class="no-export-ui" style="display:flex; gap:4px; align-items:center;">
              <label class="pill-btn" style="padding:2px 7px; font-size:9px; cursor:pointer;">変更<input type="file" id="mc-img-input" accept="image/*" style="display:none;"></label>
              <input type="range" id="mc-img-zoom" min="0.5" max="2.5" step="0.05" value="${imgScale}" style="width:48px;">
            </div>
          </div>

          <div style="flex:1; min-width:0;">
            <div class="prof-box" style="margin-bottom:6px; padding:8px 10px;">
              <div class="mycard-label">名前 / 呼び方</div>
              <input type="text" id="mc-name" class="prof-inline-input" style="width:100%;" placeholder="例: 〇〇（呼びタメ◎）" value="${d.name || ''}">
            </div>
            <div style="display:flex; gap:6px;">
              <div class="prof-box" style="flex:1; margin-bottom:0; padding:7px 8px;">
                <div class="mycard-label">年齢層・表記</div>
                <input type="text" id="mc-age" class="prof-inline-input" style="width:100%; font-size:11px;" placeholder="例: 20↑ / 成人済" value="${d.age || ''}">
              </div>
              <div class="prof-box" style="flex:1; margin-bottom:0; padding:7px 8px;">
                <div class="mycard-label">居住地・参戦</div>
                <input type="text" id="mc-area" class="prof-inline-input" style="width:100%; font-size:11px;" placeholder="例: 関西 / 遠征◎" value="${d.area || ''}">
              </div>
            </div>
          </div>
        </div>

        <!-- 活動スタイル・ジャンル -->
        <div class="prof-box" style="font-size:11px;">
          <div class="mycard-section-title">＼＼ オタ活スタイル ／／</div>
          <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
            <span style="white-space:nowrap; font-weight:700; color:var(--mc-main);">主な界隈</span>
            <input type="text" id="mc-genre" class="prof-inline-input" style="flex:1;" placeholder="例: ゲーム / 2.5次元 / 歌い手" value="${d.genre || ''}">
          </div>
          <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
            <span style="white-space:nowrap; font-weight:700; color:var(--mc-main);">モットー</span>
            <input type="text" id="mc-motto" class="prof-inline-input" style="flex:1;" placeholder="例: マイペースに楽しく現場参戦！" value="${d.motto || ''}">
          </div>
          <div>
            <div style="display:flex; align-items:center; gap:4px;">
              <span style="font-size:10px; font-weight:700; color:var(--mc-main);">スタイルタグ</span>
              <input type="text" id="mc-tag-input" class="prof-inline-input no-export-ui" style="flex:1; font-size:11px;" placeholder="例: 現場勢 / 痛バ">
              <button type="button" id="btn-mc-add-tag" class="pill-btn no-export-ui" style="padding:3px 8px; font-size:10px;">＋追加</button>
            </div>
            <div id="mc-tag-list" class="tag-chip-list"></div>
          </div>
        </div>

        <!-- スタンス・注意事項 -->
        <div class="prof-box" style="font-size:11px;">
          <div class="mycard-section-title">＼＼ スタンス・注意事項 ／／</div>
          <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
            <span style="white-space:nowrap; font-weight:700; color:var(--mc-main);">同担・他担</span>
            <input type="text" id="mc-stance" class="prof-inline-input" style="flex:1;" placeholder="例: 同担歓迎◎ / 他担大歓迎" value="${d.stance || ''}">
          </div>
          <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
            <span style="white-space:nowrap; font-weight:700; color:var(--mc-main);">運用方針</span>
            <input type="text" id="mc-policy" class="prof-inline-input" style="flex:1;" placeholder="例: 無言フォローOK / 日常ツイ多め" value="${d.accountPolicy || ''}">
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <span style="white-space:nowrap; font-weight:700; color:var(--mc-main);">地雷・配慮</span>
            <input type="text" id="mc-ng" class="prof-inline-input" style="flex:1;" placeholder="例: 特になし（自衛済）" value="${d.ngList || ''}">
          </div>
        </div>

        <!-- フリースペース（取引ルール・一言など） -->
        <div class="prof-box">
          <div class="mycard-section-title">フリースペース・取引メモ</div>
          <textarea id="mc-free" class="prof-inline-input" rows="2" style="width:100%; resize:none;" placeholder="挨拶やグッズ交換・梱包ルールなどを自由に記入">${d.free || ''}</textarea>
        </div>

        <!-- SNSアカウント -->
        <div class="prof-box" style="font-size:10px; margin-bottom:4px;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
            <div>X: <input type="text" id="mc-x" class="prof-inline-input" style="width:80%;" placeholder="@ID" value="${d.xUrl || ''}"></div>
            <div>インスタ: <input type="text" id="mc-ig" class="prof-inline-input" style="width:65%;" placeholder="@ID" value="${d.insta || ''}"></div>
            <div>TikTok: <input type="text" id="mc-tt" class="prof-inline-input" style="width:68%;" placeholder="@ID" value="${d.tiktok || ''}"></div>
            <div>その他: <input type="text" id="mc-other" class="prof-inline-input" style="width:68%;" placeholder="lit.link等" value="${d.otherUrl || ''}"></div>
          </div>
        </div>

        <div style="text-align:right; font-size:9px; color:var(--mc-main); opacity:0.75; font-weight:700; padding-top:2px;">
          Oshi-log My Profile Card
        </div>
      </div>

      <!-- 下部保存ボタン -->
      <div style="margin-top:12px;">
        <button type="button" id="btn-save-mycard" class="btn-primary" style="width:100%;">マイカードを保存する</button>
      </div>
    </div>
  `;

  const scopeRoot = document.getElementById('mycard-scope-root');
  applyMyCardScopeColor(scopeRoot, currentColor);
  lucide.createIcons();

  // タグ描画・追加
  function renderMcTags() {
    const list = document.getElementById('mc-tag-list');
    list.innerHTML = tags.map((t, i) => `<span class="tag-chip">#${t}<button type="button" class="no-export-ui" data-idx="${i}">×</button></span>`).join('');
    list.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        tags.splice(Number(b.getAttribute('data-idx')), 1);
        renderMcTags();
      });
    });
  }
  renderMcTags();

  document.getElementById('btn-mc-add-tag').addEventListener('click', () => {
    const inp = document.getElementById('mc-tag-input');
    const val = inp.value.trim().replace(/^#+/, '');
    if (val && !tags.includes(val)) {
      tags.push(val);
      inp.value = '';
      renderMcTags();
    }
  });

  // 背景柄切り替え
  body.querySelectorAll('.mc-bg-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      body.querySelectorAll('.mc-bg-opt').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentBg = btn.getAttribute('data-bg');
      document.getElementById('mycard-sheet-bg').className = `prof-sheet-wrapper prof-bg-${currentBg}`;
    });
  });

  // マイカード専用カラー選択（アプリ全体は変えずカード内だけ反映）
  document.getElementById('btn-mc-color').addEventListener('click', () => {
    openColorPickerModal(currentColor, currentImg, (pickedHex) => {
      currentColor = pickedHex;
      document.getElementById('mc-color-dot').style.background = pickedHex;
      applyMyCardScopeColor(scopeRoot, pickedHex);
    });
  });

  // アイコン位置ドラッグ＆拡大縮小
  function updateMcPhotoTransform() {
    const imgEl = document.getElementById('mc-photo-img');
    if (imgEl) imgEl.style.transform = `translate(calc(-50% + ${imgX}px), calc(-50% + ${imgY}px)) scale(${imgScale})`;
  }
  const stage = document.getElementById('mc-photo-stage');
  let isDragging = false, startX = 0, startY = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (!currentImg) { document.getElementById('mc-img-input').click(); return; }
    isDragging = true; startX = e.clientX - imgX; startY = e.clientY - imgY;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    imgX = e.clientX - startX; imgY = e.clientY - startY;
    updateMcPhotoTransform();
  });
  stage.addEventListener('pointerup', () => { isDragging = false; });

  document.getElementById('mc-img-zoom').addEventListener('input', (e) => {
    imgScale = Number(e.target.value);
    updateMcPhotoTransform();
  });

  document.getElementById('mc-img-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    currentImg = await compressImageFile(file, 600, 0.82);
    imgX = 0; imgY = 0; imgScale = 1;
    document.getElementById('mc-img-zoom').value = 1;
    stage.innerHTML = `<img id="mc-photo-img" src="${currentImg}" style="transform:translate(-50%, -50%) scale(1);">`;
  });

  // 画像保存（1行省略・文字見切れ防止付き）
  document.getElementById('btn-mc-export-img').addEventListener('click', async () => {
    const targetEl = document.getElementById('mycard-sheet-bg');
    const nameStr = document.getElementById('mc-name').value.trim() || 'mycard';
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
      }

      div.textContent = inp.value;

      inp.parentNode.insertBefore(div, inp);
      inp.style.display = 'none';
      tempReplacements.push({ inp, div });
    });

    try {
      const canvas = await html2canvas(targetEl, { scale: 2, useCORS: true });
      const link = document.createElement('a');
      link.download = `${nameStr}_mycard.jpg`;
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

  // データ保存
  document.getElementById('btn-save-mycard').addEventListener('click', () => {
    try {
      saveMyCardData({
        name: document.getElementById('mc-name').value.trim(),
        age: document.getElementById('mc-age').value.trim(),
        area: document.getElementById('mc-area').value.trim(),
        color: currentColor,
        sheetBg: currentBg,
        image: currentImg,
        imgX, imgY, imgScale,
        genre: document.getElementById('mc-genre').value.trim(),
        tags: tags,
        motto: document.getElementById('mc-motto').value.trim(),
        stance: document.getElementById('mc-stance').value.trim(),
        accountPolicy: document.getElementById('mc-policy').value.trim(),
        ngList: document.getElementById('mc-ng').value.trim(),
        free: document.getElementById('mc-free').value,
        xUrl: document.getElementById('mc-x').value.trim(),
        insta: document.getElementById('mc-ig').value.trim(),
        tiktok: document.getElementById('mc-tt').value.trim(),
        otherUrl: document.getElementById('mc-other').value.trim()
      });
      const btn = document.getElementById('btn-save-mycard');
      const orig = btn.textContent;
      btn.textContent = '保存しました！';
      setTimeout(() => { btn.textContent = orig; }, 1400);
    } catch (err) {
      alert('保存容量の上限に達しました。別の画像を選ぶか不要なデータを整理してください。');
    }
  });
};

// =========================================================
// データ管理（バックアップ保存・復元・容量確認・初期化）
// =========================================================
window.renderDataManagePage = function() {
  const body = document.getElementById('generic-subpage-body');

  // 現在の保存データ状況と使用容量を計算
  let totalBytes = 0;
  let keyCount = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('oshilog_')) {
      const v = localStorage.getItem(k) || '';
      totalBytes += (k.length + v.length) * 2;
      keyCount++;
    }
  }

  const usedKB = (totalBytes / 1024).toFixed(1);
  const maxKB = 5120; // ブラウザ標準目安 5MB
  const percent = Math.min(100, Math.round((totalBytes / (maxKB * 1024)) * 100));

  const oshis = typeof getOshiList === 'function' ? getOshiList() : [];
  const hasMyCard = !!localStorage.getItem('oshilog_mycard_v1');

  body.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <!-- 保存データ状況＆容量ゲージ -->
      <div class="prof-box" style="margin-bottom:0;">
        <div style="display:flex; align-items:center; gap:6px; font-weight:900; font-size:13px; color:var(--theme-main); margin-bottom:8px;">
          <i data-lucide="database" style="width:16px; height:16px;"></i>
          <span>現在の保存データ状況</span>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-main); margin-bottom:6px;">
          <span>登録中の推し: <strong>${oshis.length}人</strong> / マイカード: <strong>${hasMyCard ? '作成済' : '未作成'}</strong></span>
          <span>データ項目: <strong>${keyCount}件</strong></span>
        </div>
        <div style="background:var(--theme-light); border-radius:99px; height:10px; overflow:hidden; margin-bottom:4px;">
          <div style="width:${percent}%; height:100%; background:var(--theme-main); transition:width 0.3s;"></div>
        </div>
        <div style="text-align:right; font-size:10px; color:var(--text-sub);">
          使用容量目安: ${usedKB} KB / 5,120 KB（${percent}%）
        </div>
      </div>

      <!-- バックアップ保存 -->
      <div class="prof-box" style="margin-bottom:0;">
        <div style="display:flex; align-items:center; gap:6px; font-weight:900; font-size:13px; color:var(--theme-main); margin-bottom:4px;">
          <i data-lucide="download" style="width:16px; height:16px;"></i>
          <span>バックアップを保存（書き出し）</span>
        </div>
        <p style="font-size:11px; color:var(--text-sub); line-height:1.5; margin-bottom:10px;">
          推しプロフィール・画像・マイカード・タグ・定型文などの全データを1つのファイル（.json）にまとめて保存します。LINEのKeepメモやドライブに送っておくと、機種変更や別端末への引き継ぎもそのまま行えます。
        </p>
        <button type="button" id="btn-export-backup" class="btn-primary" style="width:100%; display:flex; align-items:center; justify-content:center; gap:6px;">
          <i data-lucide="file-down" style="width:16px; height:16px;"></i>
          <span>バックアップファイルをダウンロード</span>
        </button>
      </div>

      <!-- バックアップから復元 -->
      <div class="prof-box" style="margin-bottom:0;">
        <div style="display:flex; align-items:center; gap:6px; font-weight:900; font-size:13px; color:var(--theme-main); margin-bottom:4px;">
          <i data-lucide="upload" style="width:16px; height:16px;"></i>
          <span>バックアップから復元（読み込み）</span>
        </div>
        <p style="font-size:11px; color:var(--text-sub); line-height:1.5; margin-bottom:10px;">
          保存しておいたバックアップファイル（.json）を選んでデータを復元します。<br>
          <span style="color:#d9534f; font-weight:700;">※現在のデータは選択したファイルの内容で上書きされます。</span>
        </p>
        <label class="btn-secondary" style="width:100%; display:flex; align-items:center; justify-content:center; gap:6px; cursor:pointer; box-sizing:border-box;">
          <i data-lucide="folder-open" style="width:16px; height:16px;"></i>
          <span>バックアップファイルを選択して復元</span>
          <input type="file" id="input-import-backup" accept=".json,application/json" style="display:none;">
        </label>
      </div>

      <!-- アプリデータの初期化 -->
      <div class="prof-box" style="margin-bottom:0; border-color:#f5c2c7; background:#fffafa;">
        <div style="display:flex; align-items:center; gap:6px; font-weight:900; font-size:13px; color:#c9302c; margin-bottom:4px;">
          <i data-lucide="trash-2" style="width:16px; height:16px;"></i>
          <span>アプリデータの初期化</span>
        </div>
        <p style="font-size:11px; color:var(--text-sub); line-height:1.5; margin-bottom:10px;">
          このブラウザに保存されている「おしろぐ」の全データを削除し、最初の状態に戻します。消したデータは元に戻せません。
        </p>
        <button type="button" id="btn-reset-all-data" class="btn-danger" style="width:100%; padding:10px; font-size:12px;">
          すべてのデータを初期化する
        </button>
      </div>
    </div>
  `;

  lucide.createIcons();

  // バックアップ保存処理
  document.getElementById('btn-export-backup').addEventListener('click', () => {
    const backupData = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('oshilog_')) {
        backupData[k] = localStorage.getItem(k);
      }
    }

    const payload = {
      app: 'oshi-log',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: backupData
    };

    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');

    const a = document.createElement('a');
    a.href = url;
    a.download = `oshilog_backup_${y}-${m}-${d}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // バックアップ復元処理
  document.getElementById('input-import-backup').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || parsed.app !== 'oshi-log' || typeof parsed.data !== 'object') {
          alert('おしろぐの正しいバックアップファイルではありません。');
          return;
        }

        if (!confirm('バックアップファイルの内容で現在のデータを上書き復元しますか？')) {
          return;
        }

        // 既存のoshilog_データを一旦クリアしてから書き込み
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('oshilog_')) keysToRemove.push(k);
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));

        Object.entries(parsed.data).forEach(([k, v]) => {
          if (k.startsWith('oshilog_') && typeof v === 'string') {
            localStorage.setItem(k, v);
          }
        });

        alert('データの復元が完了しました！画面を再読み込みします。');
        location.reload();
      } catch (err) {
        alert('ファイルの読み込みに失敗しました。ファイルが破損している可能性があります。');
      }
    };
    reader.readAsText(file);
  });

  // 初期化処理（2段階確認）
  document.getElementById('btn-reset-all-data').addEventListener('click', () => {
    if (!confirm('本当にすべてのデータを削除して初期化しますか？\n（バックアップを取っていない場合、元に戻せません）')) {
      return;
    }
    if (!confirm('最終確認：推しの情報・マイカード・タグなどすべて消去されます。よろしいですか？')) {
      return;
    }

    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('oshilog_')) keysToRemove.push(k);
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));

    alert('すべてのデータを初期化しました。');
    location.reload();
  });
};
// =========================================================
// タグ管理サブページ（推しタグ確認・標準/自由タグの追加と削除）
// =========================================================
window.openTagManagePage = function() {
  const page = document.getElementById('view-system');
  if (!page) return;

  const allTags = typeof getAllTags === 'function' ? getAllTags() : [];
  const oshiTags = allTags.filter(t => t.isOshi);
  const customTags = typeof getCustomTags === 'function' ? getCustomTags() : [];

  page.innerHTML = `
    <div class="plan-container">
      <div class="plan-header">
        <button type="button" id="btn-back-system-from-tag" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
        <div class="plan-header-title">タグ管理</div>
      </div>

      <div class="prof-box" style="display:flex; flex-direction:column; gap:12px;">
        <div>
          <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:4px;">新しいタグを追加</div>
          <div style="display:flex; gap:6px;">
            <input type="text" id="tag-manage-inp" class="prof-inline-input" style="flex:1;" placeholder="例：遠征、神席、サイン会">
            <button type="button" id="btn-tag-manage-add" class="pill-btn" style="background:var(--theme-main); color:#fff; font-weight:900; padding:0 14px;">追加</button>
          </div>
          <div style="font-size:10px; color:var(--text-sub); margin-top:4px;">※「#」は自動で付くので文字だけでOKです</div>
        </div>

        <div style="border-top:1px dashed var(--theme-border); padding-top:10px;">
          <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:6px;">ジャンル・自由タグ（${customTags.length}件）</div>
          ${customTags.length === 0 ? `
            <div style="font-size:11px; color:var(--text-sub); padding:6px 0;">まだタグがありません</div>
          ` : `
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              ${customTags.map(t => `
                <span class="oshi-tag-chip" style="display:inline-flex; align-items:center; gap:6px; padding-right:8px; cursor:default;">
                  <span>#${t.name}</span>
                  <button type="button" class="btn-tag-del" data-tag-id="${t.id}" style="border:none; background:transparent; color:var(--text-sub); font-size:13px; line-height:1; cursor:pointer; padding:0;" title="削除">×</button>
                </span>
              `).join('')}
            </div>
          `}
        </div>

        <div style="border-top:1px dashed var(--theme-border); padding-top:10px;">
          <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:6px;">推しタグ（自動連動）</div>
          ${oshiTags.length === 0 ? `
            <div style="font-size:11px; color:var(--text-sub); padding:6px 0;">推しを登録するとここに自動表示されます</div>
          ` : `
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              ${oshiTags.map(t => `
                <span class="oshi-tag-chip active" style="cursor:default;">${t.name}</span>
              `).join('')}
            </div>
          `}
          <div style="font-size:10px; color:var(--text-sub); margin-top:4px;">※推しの追加・編集・削除は「推し管理」から行えます</div>
        </div>
      </div>
    </div>
  `;

  // もどるボタン（システム画面の描画関数名に合わせて戻す）
  document.getElementById('btn-back-system-from-tag').addEventListener('click', () => {
    if (typeof renderSystemMainPage === 'function') {
      renderSystemMainPage();
    } else if (typeof renderSystemPage === 'function') {
      renderSystemPage();
    }
  });

  // タグ追加
  const addTagAction = () => {
    const inp = document.getElementById('tag-manage-inp');
    const name = inp.value.trim();
    if (!name) return;
    const added = typeof addCustomTag === 'function' ? addCustomTag(name) : null;
    if (!added) {
      alert('同じ名前のタグがすでに登録されています');
      return;
    }
    openTagManagePage();
  };

  document.getElementById('btn-tag-manage-add').addEventListener('click', addTagAction);
  document.getElementById('tag-manage-inp').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTagAction();
    }
  });

  // タグ削除
  page.querySelectorAll('.btn-tag-del').forEach(btn => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.tagId;
      if (!confirm('このタグを削除しますか？')) return;
      if (typeof deleteCustomTag === 'function') deleteCustomTag(tid);
      openTagManagePage();
    });
  });
};