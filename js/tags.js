// =========================================================
// おしろぐ共通：タグ取得＆複数選択チップUI
// 「システム > タグ・定型文」(oshilog_tags_templates_v1) と完全連動
// =========================================================
(function() {
  const STORAGE_KEY_TT_DATA = 'oshilog_tags_templates_v1';

  // タグ・定型文のデータを読み込み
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

  // 登録済みの推しを安全に取得
  function getOshisSafe() {
    if (typeof getOshiList === 'function') return getOshiList();
    try {
      const raw = localStorage.getItem('oshilog_oshis_v1');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  // 全タグ一覧を取得（推しタグ ＋ タグ管理に登録された全タグ）
  window.getAllTags = function() {
    const oshiTags = getOshisSafe().map(o => ({
      id: o.id,
      name: o.name,
      isOshi: true,
      folderId: '__oshi__'
    }));
    const tt = loadTtDataSafe();
    const customTags = tt.tags.map(t => ({
      id: t.id,
      name: t.name,
      isOshi: false,
      folderId: t.folderId || ''
    }));
    return [...oshiTags, ...customTags];
  };

  // IDからタグ名を取得
  window.getTagNameById = function(tagId) {
    if (!tagId) return '';
    const found = getAllTags().find(t => t.id === tagId);
    return found ? found.name : '';
  };

  // 旧データの oshiId（単数）を tags（配列）に安全に変換するヘルパー
  window.normalizeTags = function(item) {
    if (!item) return [];
    if (Array.isArray(item.tags)) return item.tags.slice();
    if (item.oshiId) return [item.oshiId];
    return [];
  };

  // どの画面でも使える「複数選択タグチップUI」を描画・連動
  window.renderTagSelector = function(container, selectedIds, onChange) {
    if (!container) return;
    const selected = new Set(Array.isArray(selectedIds) ? selectedIds : []);
    const oshiTags = getOshisSafe().map(o => ({ id: o.id, name: o.name }));
    const tt = loadTtDataSafe();

    if (oshiTags.length === 0 && tt.tags.length === 0) {
      container.innerHTML = `<div style="font-size:11px; color:var(--text-sub);">タグはまだありません（システム「タグ・定型文」から追加できます）</div>`;
      return;
    }

    let html = '<div class="oshi-tag-picker">';

    // 推しタグ
    if (oshiTags.length > 0) {
      html += `
        <div class="oshi-tag-group">
          ${oshiTags.map(t => `
            <button type="button" class="oshi-tag-chip is-oshi ${selected.has(t.id) ? 'active' : ''}" data-tag-id="${t.id}">
              ${t.name}
            </button>
          `).join('')}
        </div>
      `;
    }

    // フォルダごとのタグ
    tt.tagFolders.forEach(folder => {
      const fTags = tt.tags.filter(t => t.folderId === folder.id);
      if (fTags.length === 0) return;
      html += `
        <div class="oshi-tag-group">
          ${fTags.map(t => `
            <button type="button" class="oshi-tag-chip ${selected.has(t.id) ? 'active' : ''}" data-tag-id="${t.id}">
              #${t.name}
            </button>
          `).join('')}
        </div>
      `;
    });

    // 未分類タグ
    const uncat = tt.tags.filter(t => !t.folderId || !tt.tagFolders.some(f => f.id === t.folderId));
    if (uncat.length > 0) {
      html += `
        <div class="oshi-tag-group">
          ${uncat.map(t => `
            <button type="button" class="oshi-tag-chip ${selected.has(t.id) ? 'active' : ''}" data-tag-id="${t.id}">
              #${t.name}
            </button>
          `).join('')}
        </div>
      `;
    }

    html += '</div>';
    container.innerHTML = html;

    container.querySelectorAll('.oshi-tag-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.tagId;
        if (selected.has(tid)) {
          selected.delete(tid);
          btn.classList.remove('active');
        } else {
          selected.add(tid);
          btn.classList.add('active');
        }
        if (typeof onChange === 'function') {
          onChange(Array.from(selected));
        }
      });
    });
  };
})();