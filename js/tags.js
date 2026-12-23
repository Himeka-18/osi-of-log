// =========================================================
// おしろぐ共通：タグ取得＆ボトムシート複数選択UI
// 「システム > タグ・定型文」(oshilog_tags_templates_v1) と完全連動
// =========================================================
(function() {
  const STORAGE_KEY_TT_DATA = 'oshilog_tags_templates_v1';

  function loadTtDataSafe() {
    if (typeof getTagsTemplatesData === 'function') {
      return getTagsTemplatesData();
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TT_DATA);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          tagFolders: Array.isArray(parsed.tagFolders) ? parsed.tagFolders : [],
          tags: Array.isArray(parsed.tags) ? parsed.tags : []
        };
      }
    } catch (e) {}
    return { tagFolders: [], tags: [] };
  }

  function getOshisSafe() {
    if (typeof getOshiList === 'function') return getOshiList();
    try {
      const raw = localStorage.getItem('oshilog_oshis_v1');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  // 全タグ一覧（推しタグ ＋ 重複を除いたカスタムタグ）
  window.getAllTags = function() {
    const oshis = getOshisSafe();
    const oshiNames = new Set(oshis.map(o => o.name));
    const oshiTags = oshis.map(o => ({
      id: o.id,
      name: o.name,
      isOshi: true,
      folderId: '__oshi__'
    }));
    const tt = loadTtDataSafe();
    const customTags = tt.tags
      .filter(t => !oshiNames.has(t.name))
      .map(t => ({
        id: t.id,
        name: t.name,
        isOshi: false,
        folderId: t.folderId || ''
      }));
    return [...oshiTags, ...customTags];
  };

  window.getTagNameById = function(tagId) {
    if (!tagId) return '';
    const found = getAllTags().find(t => t.id === tagId);
    if (found) return found.name;
    // 重複除外で隠れた旧タグIDも名前を引けるようにする
    const raw = loadTtDataSafe().tags.find(t => t.id === tagId);
    return raw ? raw.name : '';
  };

  window.normalizeTags = function(item) {
    if (!item) return [];
    if (Array.isArray(item.tags)) return item.tags.slice();
    if (item.oshiId) return [item.oshiId];
    return [];
  };

  // ボトムシートを開く
  function openTagPickerSheet(initialSelectedIds, onConfirm) {
    const existing = document.getElementById('tag-picker-sheet-overlay');
    if (existing) existing.remove();

    const selected = new Set(Array.isArray(initialSelectedIds) ? initialSelectedIds : []);
    const allOshis = getOshisSafe();
    const oshiNames = new Set(allOshis.map(o => o.name));
    const tt = loadTtDataSafe();

    // タブ一覧を構築
    const tabs = [{ id: 'all', label: 'すべて' }];
    if (allOshis.length > 0) tabs.push({ id: '__oshi__', label: '推し' });
    tt.tagFolders.forEach(f => {
      const hasVisible = tt.tags.some(t => t.folderId === f.id && !oshiNames.has(t.name));
      if (hasVisible) tabs.push({ id: f.id, label: f.name });
    });
    const hasUncat = tt.tags.some(t => (!t.folderId || !tt.tagFolders.some(f => f.id === t.folderId)) && !oshiNames.has(t.name));
    if (hasUncat) tabs.push({ id: '__uncat__', label: '未分類' });

    let activeTab = 'all';

    const overlay = document.createElement('div');
    overlay.id = 'tag-picker-sheet-overlay';
    overlay.className = 'tag-sheet-overlay';
    overlay.innerHTML = `
      <div class="tag-sheet-panel">
        <div class="tag-sheet-header">
          <div class="tag-sheet-title">タグを選ぶ</div>
          <button type="button" class="tag-sheet-close" aria-label="閉じる">×</button>
        </div>

        <div class="tag-sheet-tabs" id="tag-sheet-tabs">
          ${tabs.map(t => `
            <button type="button" class="tag-sheet-tab ${t.id === activeTab ? 'active' : ''}" data-tab="${t.id}">
              ${t.label}
            </button>
          `).join('')}
        </div>

        <div class="tag-sheet-body" id="tag-sheet-body"></div>

        <div class="tag-sheet-footer">
          <button type="button" class="btn-secondary" id="tag-sheet-clear" style="flex:1;">クリア</button>
          <button type="button" class="btn-primary" id="tag-sheet-done" style="flex:2;">完了（${selected.size}件）</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const bodyEl = overlay.querySelector('#tag-sheet-body');
    const doneBtn = overlay.querySelector('#tag-sheet-done');

    function updateDoneLabel() {
      doneBtn.textContent = `完了（${selected.size}件）`;
    }

    function renderChips() {
      const chips = [];
      if (activeTab === 'all' || activeTab === '__oshi__') {
        allOshis.forEach(o => {
          chips.push({ id: o.id, label: o.name, isOshi: true });
        });
      }
      tt.tags.forEach(t => {
        if (oshiNames.has(t.name)) return;
        const isUncat = !t.folderId || !tt.tagFolders.some(f => f.id === t.folderId);
        if (
          activeTab === 'all' ||
          (activeTab === '__uncat__' && isUncat) ||
          activeTab === t.folderId
        ) {
          chips.push({ id: t.id, label: '#' + t.name, isOshi: false });
        }
      });

      if (chips.length === 0) {
        bodyEl.innerHTML = `<div style="text-align:center; font-size:12px; color:var(--text-sub); padding:24px 0;">このカテゴリにタグがありません</div>`;
        return;
      }

      bodyEl.innerHTML = `
        <div class="tag-sheet-chips">
          ${chips.map(c => `
            <button type="button" class="oshi-tag-chip ${c.isOshi ? 'is-oshi' : ''} ${selected.has(c.id) ? 'active' : ''}" data-tag-id="${c.id}">
              ${c.label}
            </button>
          `).join('')}
        </div>
      `;

      bodyEl.querySelectorAll('.oshi-tag-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const tid = btn.dataset.tagId;
          if (selected.has(tid)) {
            selected.delete(tid);
            btn.classList.remove('active');
          } else {
            selected.add(tid);
            btn.classList.add('active');
          }
          updateDoneLabel();
        });
      });
    }

    overlay.querySelectorAll('.tag-sheet-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        activeTab = tabBtn.dataset.tab;
        overlay.querySelectorAll('.tag-sheet-tab').forEach(b => b.classList.remove('active'));
        tabBtn.classList.add('active');
        renderChips();
      });
    });

    const closeSheet = () => overlay.remove();
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeSheet();
    });
    overlay.querySelector('.tag-sheet-close').addEventListener('click', closeSheet);

    overlay.querySelector('#tag-sheet-clear').addEventListener('click', () => {
      selected.clear();
      updateDoneLabel();
      renderChips();
    });

    doneBtn.addEventListener('click', () => {
      if (typeof onConfirm === 'function') onConfirm(Array.from(selected));
      closeSheet();
    });

    renderChips();
  }

  // 入力画面に表示するコンパクトUI（選択済みタグ ＋「＋ タグを選ぶ」ボタン）
  window.renderTagSelector = function(container, selectedIds, onChange) {
    if (!container) return;
    let current = Array.isArray(selectedIds) ? selectedIds.slice() : [];

    function draw() {
      const chipsHtml = current.map(tid => {
        const name = getTagNameById(tid);
        if (!name) return '';
        const isOshi = getOshisSafe().some(o => o.id === tid);
        return `
          <span class="selected-tag-pill ${isOshi ? 'is-oshi' : ''}">
            ${isOshi ? name : '#' + name}
            <button type="button" class="selected-tag-remove" data-tag-id="${tid}" aria-label="外す">×</button>
          </span>
        `;
      }).join('');

      container.innerHTML = `
        <div class="tag-selector-compact">
          ${chipsHtml}
          <button type="button" class="tag-picker-open-btn">＋ タグを選ぶ</button>
        </div>
      `;

      container.querySelectorAll('.selected-tag-remove').forEach(btn => {
        btn.addEventListener('click', () => {
          const tid = btn.dataset.tagId;
          current = current.filter(id => id !== tid);
          draw();
          if (typeof onChange === 'function') onChange(current.slice());
        });
      });

      container.querySelector('.tag-picker-open-btn').addEventListener('click', () => {
        openTagPickerSheet(current, (nextIds) => {
          current = nextIds;
          draw();
          if (typeof onChange === 'function') onChange(current.slice());
        });
      });
    }

    draw();
  };
})();