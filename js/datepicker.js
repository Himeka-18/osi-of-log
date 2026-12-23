// =========================================================
// おしろぐ共通：カスタム日付選択シート（全 <input type="date"> 自動対応）
// =========================================================
(function() {
  let activeInput = null;
  let pickYear = new Date().getFullYear();
  let pickMonth = new Date().getMonth(); // 0-11
  let mode = 'day'; // 'day' | 'ym'

  function parseDateValue(val) {
    if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
      const [y, m, d] = val.split('-').map(Number);
      return { y, m: m - 1, d };
    }
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
  }

  function formatDate(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function openOshiDatePicker(inputEl) {
    const existing = document.getElementById('oshi-dp-backdrop');
    if (existing) existing.remove();

    activeInput = inputEl;
    const init = parseDateValue(inputEl.value);
    pickYear = init.y;
    pickMonth = init.m;
    const selectedStr = inputEl.value || '';
    const todayStr = (() => {
      const n = new Date();
      return formatDate(n.getFullYear(), n.getMonth(), n.getDate());
    })();
    mode = 'day';

    // シート外枠は最初に1回だけ作る（アニメーションの再再生・チカチカ防止）
    const backdrop = document.createElement('div');
    backdrop.id = 'oshi-dp-backdrop';
    backdrop.className = 'bank-sheet-backdrop oshi-dp-backdrop';

    const panel = document.createElement('div');
    panel.className = 'bank-sheet-panel oshi-dp-panel';
    backdrop.appendChild(panel);

    function commitDate(dateStr) {
      if (!activeInput) return;
      activeInput.value = dateStr;
      activeInput.dispatchEvent(new Event('input', { bubbles: true }));
      activeInput.dispatchEvent(new Event('change', { bubbles: true }));
      backdrop.remove();
      activeInput = null;
    }

    function render() {
      if (mode === 'ym') {
        panel.innerHTML = `
          <div class="oshi-dp-title">年・月をえらぶ</div>
          <div class="oshi-dp-ym-head">
            <button type="button" id="oshi-dp-prev-y" class="bank-arrow-btn" style="width:32px; height:32px;">‹</button>
            <span class="oshi-dp-ym-year">${pickYear}年</span>
            <button type="button" id="oshi-dp-next-y" class="bank-arrow-btn" style="width:32px; height:32px;">›</button>
          </div>
          <div class="plan-ym-grid">
            ${Array.from({ length: 12 }).map((_, mIdx) => `
              <button type="button" class="plan-ym-btn ${mIdx === pickMonth ? 'active' : ''}" data-m="${mIdx}">
                ${mIdx + 1}月
              </button>
            `).join('')}
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" id="oshi-dp-back-day" class="btn-secondary" style="flex:1;">カレンダーへ</button>
            <button type="button" id="oshi-dp-close" class="btn-primary" style="flex:1;">閉じる</button>
          </div>
        `;

        panel.querySelector('#oshi-dp-prev-y').addEventListener('click', () => { pickYear--; render(); });
        panel.querySelector('#oshi-dp-next-y').addEventListener('click', () => { pickYear++; render(); });
        panel.querySelectorAll('.plan-ym-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            pickMonth = Number(btn.dataset.m);
            mode = 'day';
            render();
          });
        });
        panel.querySelector('#oshi-dp-back-day').addEventListener('click', () => { mode = 'day'; render(); });
        panel.querySelector('#oshi-dp-close').addEventListener('click', () => backdrop.remove());
        return;
      }

      const firstDay = new Date(pickYear, pickMonth, 1);
      const lastDay = new Date(pickYear, pickMonth + 1, 0);
      const startOffset = (firstDay.getDay() + 6) % 7;
      const daysInMonth = lastDay.getDate();

      const cells = [];
      for (let i = 0; i < startOffset; i++) {
        cells.push('<div class="oshi-dp-cell empty"></div>');
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const ds = formatDate(pickYear, pickMonth, d);
        const dow = new Date(pickYear, pickMonth, d).getDay();
        const isToday = ds === todayStr;
        const isSel = ds === selectedStr;
        cells.push(`
          <button type="button" class="oshi-dp-cell ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''} ${dow === 6 ? 'sat' : dow === 0 ? 'sun' : ''}" data-ds="${ds}">
            ${d}
          </button>
        `);
      }

      panel.innerHTML = `
        <div class="oshi-dp-head">
          <button type="button" id="oshi-dp-prev-m" class="bank-arrow-btn" style="width:32px; height:32px;">‹</button>
          <button type="button" id="oshi-dp-toggle-ym" class="pill-btn oshi-dp-ym-trigger">${pickYear}年 ${pickMonth + 1}月 ▾</button>
          <button type="button" id="oshi-dp-next-m" class="bank-arrow-btn" style="width:32px; height:32px;">›</button>
        </div>

        <div class="oshi-dp-grid">
          <div class="oshi-dp-week">月</div>
          <div class="oshi-dp-week">火</div>
          <div class="oshi-dp-week">水</div>
          <div class="oshi-dp-week">木</div>
          <div class="oshi-dp-week">金</div>
          <div class="oshi-dp-week sat">土</div>
          <div class="oshi-dp-week sun">日</div>
          ${cells.join('')}
        </div>

        <div style="display:flex; gap:8px; margin-top:12px;">
          <button type="button" id="oshi-dp-clear" class="btn-secondary" style="flex:1; font-size:12px;">クリア</button>
          <button type="button" id="oshi-dp-today" class="btn-secondary" style="flex:1; font-size:12px;">今日</button>
          <button type="button" id="oshi-dp-close" class="btn-primary" style="flex:1; font-size:12px;">閉じる</button>
        </div>
      `;

      panel.querySelector('#oshi-dp-prev-m').addEventListener('click', () => {
        pickMonth--;
        if (pickMonth < 0) { pickMonth = 11; pickYear--; }
        render();
      });
      panel.querySelector('#oshi-dp-next-m').addEventListener('click', () => {
        pickMonth++;
        if (pickMonth > 11) { pickMonth = 0; pickYear++; }
        render();
      });
      panel.querySelector('#oshi-dp-toggle-ym').addEventListener('click', () => {
        mode = 'ym';
        render();
      });
      panel.querySelectorAll('.oshi-dp-cell[data-ds]').forEach(btn => {
        btn.addEventListener('click', () => commitDate(btn.dataset.ds));
      });
      panel.querySelector('#oshi-dp-clear').addEventListener('click', () => commitDate(''));
      panel.querySelector('#oshi-dp-today').addEventListener('click', () => commitDate(todayStr));
      panel.querySelector('#oshi-dp-close').addEventListener('click', () => backdrop.remove());
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });

    document.body.appendChild(backdrop);
    render();
  }

  document.addEventListener('click', (e) => {
    const el = e.target;
    if (el && el.tagName === 'INPUT' && el.type === 'date' && !el.disabled && !el.readOnly) {
      e.preventDefault();
      openOshiDatePicker(el);
    }
  });
})();