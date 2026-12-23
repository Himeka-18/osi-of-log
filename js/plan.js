// =========================================================
// プラン（カウントダウン・予定管理・やることメモ・カレンダー）
// =========================================================
(function() {
  const STORAGE_KEY_PLAN = 'oshilog_plan_v1';

  const PLAN_CATEGORIES = ['現場・ライブ', 'イベント・コラボ', '発売日・配信', '記念日・その他'];
  const PLAN_STATUSES = ['参加予定', '申込前', '抽選待ち', '当選・入金済', '準備完了'];
  const DEFAULT_PACKING = ['チケット', 'ペンライト', 'スマホ', 'モバイルバッテリー'];

  function getTodayDate() {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function formatDateStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getTodayStr() {
    return formatDateStr(getTodayDate());
  }

  function diffDaysFromToday(dateStr) {
    const parts = dateStr.split('-').map(Number);
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const today = getTodayDate();
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  }

  function getNextAnnualDate(dateStr, noYear) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 年が入っている場合（noYear が false で YYYY-MM-DD 形式）
    if (!noYear && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      const exact = new Date(y, m - 1, d);
      exact.setHours(0, 0, 0, 0);
      // 未来または今日なら、そのままその年を使う！
      if (exact >= today) return exact;
    }

    // 年なし（MM-DD）または過去の記念日なら、一番近い次の月日にする
    const parts = dateStr.length === 5 ? dateStr.split('-') : dateStr.slice(5).split('-');
    const [m, d] = parts.map(Number);
    let target = new Date(today.getFullYear(), m - 1, d);
    target.setHours(0, 0, 0, 0);
    if (target < today) {
      target = new Date(today.getFullYear() + 1, m - 1, d);
    }
    return target;
  }

  function getCountdownsForDate(targetDateStr, countdowns) {
    if (!countdowns || !targetDateStr) return [];
    const [, tm, td] = targetDateStr.split('-').map(Number);
    return countdowns.filter(cc => {
      if (!cc.date) return false;
      // 年なし（MM-DD）の記念日は毎年その月日に表示
      if (cc.noYear || cc.date.length === 5) {
        const [cm, cd] = (cc.date.length === 5 ? cc.date : cc.date.slice(5)).split('-').map(Number);
        return cm === tm && cd === td;
      }
      // 年ありのものは、その日付と完全一致するときに表示
      return cc.date === targetDateStr;
    });
  }

  function loadPlanState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PLAN);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.events)) {
          if (!Array.isArray(parsed.customCountdowns)) parsed.customCountdowns = [];
          if (!Array.isArray(parsed.todos)) parsed.todos = [];
          if (!Array.isArray(parsed.pinnedIds)) parsed.pinnedIds = [];
          return parsed;
        }
      }
    } catch (e) {}

    return {
      events: [],
      customCountdowns: [], // { id, title, date, noYear, kind: 'countdown' | 'annual' | 'elapsed', oshiId }
      todos: [],
      pinnedIds: []
    };
  }

  function savePlanState(state) {
    localStorage.setItem(STORAGE_KEY_PLAN, JSON.stringify(state));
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

  function getOshiNameById(oshiId) {
    if (!oshiId) return '';
    const found = getOshisSafe().find(o => o.id === oshiId);
    return found ? found.name : '';
  }

  let activeTab = 'events';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let selectedDateStr = '';

  function resetCalendarToToday() {
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth();
    selectedDateStr = '';
  }

  function buildCountdownItems(state) {
    const items = [];
    const todayStr = getTodayStr();

    // 1. 登録済みの推しから誕生日・記念日を自動連動
    getOshisSafe().forEach(oshi => {
      if (oshi.birthday) {
        const nextD = getNextAnnualDate(oshi.birthday, oshi.birthday.length === 5);
        if (nextD) {
          const days = Math.round((nextD - getTodayDate()) / (1000 * 60 * 60 * 24));
          const id = `oshi_bday_${oshi.id}`;
          items.push({
            id,
            typeLabel: '毎年記念日',
            title: `${oshi.name} 誕生日`,
            days,
            mainText: days === 0 ? '当日！' : `あと${days}日`,
            dateLabel: `${nextD.getMonth() + 1}/${nextD.getDate()}`,
            fullDate: formatDateStr(nextD),
            isAnnual: true,
            pinned: state.pinnedIds.includes(id),
            eventId: null,
            customId: null
          });
        }
      }
      if (oshi.anniversary) {
        const nextD = getNextAnnualDate(oshi.anniversary, oshi.anniversary.length === 5);
        if (nextD) {
          const days = Math.round((nextD - getTodayDate()) / (1000 * 60 * 60 * 24));
          const id = `oshi_anniv_${oshi.id}`;
          items.push({
            id,
            typeLabel: '毎年記念日',
            title: `${oshi.name} 記念日`,
            days,
            mainText: days === 0 ? '当日！' : `あと${days}日`,
            dateLabel: `${nextD.getMonth() + 1}/${nextD.getDate()}`,
            fullDate: formatDateStr(nextD),
            isAnnual: true,
            pinned: state.pinnedIds.includes(id),
            eventId: null,
            customId: null
          });
        }
      }
    });

    // 2. カウントダウン「＋ 追加」で作成したカスタムカード
    (state.customCountdowns || []).forEach(cc => {
      let days = 0;
      let mainText = '';
      let dateLabel = cc.date;
      let typeLabel = 'カウントダウン';
      let isAnnual = false;
      let fullDate = cc.date;

      if (cc.kind === 'elapsed') {
        const elapsed = -diffDaysFromToday(cc.date) + 1; // 初日を1日目とする
        days = 99999; // 経過日数は残り日数順の後ろに配置（ピン留めなら先頭）
        mainText = elapsed > 0 ? `${elapsed}日目` : `あと${Math.abs(elapsed - 1)}日`;
        dateLabel = `${cc.date}〜`;
        typeLabel = getOshiNameById(cc.oshiId) || '記念日経過';
      } else if (cc.kind === 'annual') {
        const nextD = getNextAnnualDate(cc.date, cc.noYear);
        if (nextD) {
          days = Math.round((nextD - getTodayDate()) / (1000 * 60 * 60 * 24));
          mainText = days === 0 ? '当日！' : `あと${days}日`;
          dateLabel = `${nextD.getFullYear() > new Date().getFullYear() ? nextD.getFullYear() + '/' : ''}${nextD.getMonth() + 1}/${nextD.getDate()}`;
          fullDate = formatDateStr(nextD);
          typeLabel = '毎年記念日';
          isAnnual = true;
        }
      } else {
        days = diffDaysFromToday(cc.date);
        if (days < 0) return; // 過ぎた通常カウントダウンは非表示
        mainText = days === 0 ? '当日！' : `あと${days}日`;
        const p = cc.date.split('-');
        dateLabel = `${Number(p[1])}/${Number(p[2])}`;
      }

      items.push({
        id: cc.id,
        typeLabel,
        title: cc.title,
        days,
        mainText,
        dateLabel,
        fullDate,
        isAnnual,
        pinned: state.pinnedIds.includes(cc.id),
        eventId: null,
        customId: cc.id
      });
    });

    // 3. 登録予定からカウントダウン作成
    state.events.forEach(ev => {
      let targetDateStr = ev.date;
      let days = diffDaysFromToday(ev.date);

      if (ev.isAnnual || ev.category === '記念日・その他') {
        const nextD = getNextAnnualDate(ev.date, false);
        if (nextD) {
          targetDateStr = formatDateStr(nextD);
          days = Math.round((nextD - getTodayDate()) / (1000 * 60 * 60 * 24));
        }
      } else if (ev.date < todayStr) {
        return;
      }

      const dParts = targetDateStr.split('-');
      items.push({
        id: ev.id,
        typeLabel: ev.isAnnual ? '毎年記念日' : 'カウントダウン',
        title: ev.title,
        days,
        mainText: days === 0 ? '当日！' : `あと${days}日`,
        dateLabel: `${Number(dParts[1])}/${Number(dParts[2])}`,
        fullDate: targetDateStr,
        isAnnual: !!ev.isAnnual,
        pinned: state.pinnedIds.includes(ev.id),
        eventId: ev.id,
        customId: null
      });
    });

    // ピン留めを先頭に、残りは日付が早い順
    items.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return a.days - b.days;
    });

    return items;
  }

  // メイン画面描画
  window.renderPlanMainPage = function() {
    const page = document.getElementById('view-plan');
    if (!page) return;

    const state = loadPlanState();
    const countdowns = buildCountdownItems(state);
    const todayStr = getTodayStr();

    let displayEvents = state.events.filter(ev => ev.date >= todayStr || ev.isAnnual);
    if (selectedDateStr) {
      displayEvents = state.events.filter(ev => ev.date === selectedDateStr);
    }
    displayEvents.sort((a, b) => a.date.localeCompare(b.date));

    // 日付が選択されているとき、一致するカウントダウンも拾う
    const matchedCountdowns = selectedDateStr
      ? getCountdownsForDate(selectedDateStr, state.customCountdowns || [])
      : [];

    const firstDay = new Date(calYear, calMonth, 1);
    const lastDay = new Date(calYear, calMonth + 1, 0);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = lastDay.getDate();

    const monthAnnivDays = new Set();
    countdowns.forEach(c => {
      if (c.isAnnual) {
        const p = c.fullDate.split('-').map(Number);
        if (p[0] === calYear && p[1] - 1 === calMonth) monthAnnivDays.add(p[2]);
      }
    });

    const calCells = [];
    for (let i = 0; i < startOffset; i++) {
      calCells.push('<div class="plan-cal-cell empty"></div>');
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dow = new Date(calYear, calMonth, d).getDay();
      const hasEvent = state.events.some(ev => ev.date === ds);
      const hasAnniv = monthAnnivDays.has(d);
      const isToday = ds === todayStr;
      const isSel = ds === selectedDateStr;

      calCells.push(`
        <div class="plan-cal-cell ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-date="${ds}">
          <span class="plan-cal-num ${dow === 6 ? 'sat' : dow === 0 ? 'sun' : ''}">${d}</span>
          <div class="plan-cal-dots">
            ${hasEvent ? '<span class="plan-cal-dot"></span>' : ''}
            ${hasAnniv ? '<span class="plan-cal-dot anniv"></span>' : ''}
          </div>
        </div>
      `);
    }

    page.innerHTML = `
      <div class="plan-container">
        <div class="plan-header">
          <div class="plan-header-title">プラン</div>
        </div>

        <!-- カウントダウン横スクロール＋「＋ 追加」カード -->
        <div class="plan-countdown-strip">
          ${countdowns.map(c => `
            <div class="plan-cd-card ${c.pinned ? 'pinned' : ''}" data-event-id="${c.eventId || ''}" data-custom-id="${c.customId || ''}">
              <button type="button" class="plan-cd-pin-btn" data-pin-id="${c.id}" title="ピン留め切替">${c.pinned ? '★' : '☆'}</button>
              <div class="plan-cd-type">${c.typeLabel}</div>
              <div class="plan-cd-title">${c.title}</div>
              <div class="plan-cd-days">${c.mainText}</div>
              <div class="plan-cd-date">${c.dateLabel}</div>
            </div>
          `).join('')}

          <button type="button" id="btn-plan-add-cd" class="plan-cd-add-card">
            <span style="font-size:18px; font-weight:900; line-height:1;">＋</span>
            <span style="font-size:11px; font-weight:900;">追加</span>
          </button>
        </div>
        <div id="plan-cd-dots" class="plan-cd-dots"></div>

        <!-- タブ切替＆お知らせ貼付 -->
        <div class="plan-tab-row">
          <div class="plan-tab-group">
            <button type="button" id="plan-tab-events" class="plan-tab-btn ${activeTab === 'events' ? 'active' : ''}">直近・進行中</button>
            <button type="button" id="plan-tab-todos" class="plan-tab-btn ${activeTab === 'todos' ? 'active' : ''}">やることメモ</button>
          </div>
          <button type="button" id="btn-plan-paste-notice" class="pill-btn" style="font-size:10px; padding:4px 10px;">お知らせ貼付</button>
        </div>

        ${activeTab === 'events' ? `
          <div class="plan-list-box">
            ${selectedDateStr ? `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px dashed var(--theme-border);">
                <span style="font-size:11px; font-weight:800; color:var(--theme-main);">${selectedDateStr} の予定</span>
                <button type="button" id="btn-clear-sel-date" class="pill-btn" style="font-size:10px; padding:2px 8px;">すべて表示</button>
              </div>
            ` : ''}
            ${displayEvents.length === 0 && matchedCountdowns.length === 0 ? `
              <div style="text-align:center; padding:14px 0; font-size:11px; color:var(--text-sub);">表示する予定はありません</div>
            ` : `
              ${displayEvents.map(ev => `
                <div class="plan-item-row" data-open-ev="${ev.id}">
                  <div style="min-width:0; flex:1;">
                    <div style="display:flex; align-items:center; gap:5px; margin-bottom:2px; flex-wrap:wrap;">
                      <span style="font-size:10px; color:var(--text-sub);">${ev.date}</span>
                      <span class="plan-badge">${ev.status}</span>
                      ${(typeof normalizeTags === 'function' ? normalizeTags(ev) : (ev.oshiId ? [ev.oshiId] : []))
                        .map(tid => (typeof getTagNameById === 'function' ? getTagNameById(tid) : getOshiNameById(tid)))
                        .filter(Boolean)
                        .map(name => `<span class="plan-badge">${name}</span>`)
                        .join('')}
                    </div>
                    <div style="font-size:12px; font-weight:800; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ev.title}</div>
                  </div>
                  <i data-lucide="chevron-right" style="width:16px; height:16px; color:var(--theme-main); flex-shrink:0;"></i>
                </div>
              `).join('')}

              ${matchedCountdowns.map(cc => `
                <div class="plan-item-row" data-open-cc="${cc.id}" style="border-left:3px solid var(--theme-main); padding-left:8px;">
                  <div style="min-width:0; flex:1;">
                    <div style="font-size:10px; font-weight:800; color:var(--theme-main); margin-bottom:2px;">カウントダウン</div>
                    <div style="font-size:12px; font-weight:800; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${cc.title}</div>
                  </div>
                  <i data-lucide="chevron-right" style="width:16px; height:16px; color:var(--theme-main); flex-shrink:0;"></i>
                </div>
              `).join('')}
            `}
          </div>
        ` : `
          <div class="plan-list-box" style="padding:10px 12px;">
            <div style="font-size:11px; font-weight:800; color:var(--text-sub); text-align:center; margin-bottom:6px;">買いたいグッズや準備メモを追加</div>
            <div style="display:flex; gap:6px; margin-bottom:8px;">
              <input type="text" id="plan-todo-inp" class="prof-inline-input" style="flex:1; background:#fff;" placeholder="例：次のライブまでにペンラ購入">
              <button type="button" id="btn-plan-todo-add" class="pill-btn" style="background:var(--theme-light); color:var(--theme-main); font-weight:900;">追加</button>
            </div>
            ${state.todos.length === 0 ? `
              <div style="text-align:center; padding:8px 0; font-size:11px; color:var(--text-sub);">メモはまだありません</div>
            ` : state.todos.map(t => `
              <div style="display:flex; align-items:center; justify-content:space-between; padding:6px 0; border-bottom:1px solid #f3eff0;">
                <label style="display:flex; align-items:center; gap:8px; flex:1; cursor:pointer; font-size:12px; ${t.done ? 'text-decoration:line-through; color:var(--text-sub);' : 'font-weight:700; color:var(--text-main);'}">
                  <input type="checkbox" class="plan-todo-chk" data-id="${t.id}" ${t.done ? 'checked' : ''}>
                  <span>${t.text}</span>
                </label>
                <button type="button" class="plan-todo-del" data-id="${t.id}" style="border:none; background:transparent; color:var(--text-sub); cursor:pointer; font-size:14px;">×</button>
              </div>
            `).join('')}
          </div>
        `}

        <button type="button" id="btn-plan-create" class="btn-primary" style="width:100%; margin-bottom:6px;">プランをたてる</button>

        <!-- カレンダー -->
        <div class="plan-cal-header">
          <button type="button" id="btn-cal-prev" class="bank-arrow-btn" style="width:30px; height:30px;">
            <i data-lucide="chevron-left" style="width:16px; height:16px;"></i>
          </button>
          <button type="button" id="btn-cal-ym-picker" class="pill-btn" style="font-size:12px; font-weight:900; padding:5px 14px; cursor:pointer;">
            ${calYear}年 ${calMonth + 1}月 ▾
          </button>
          <button type="button" id="btn-cal-next" class="bank-arrow-btn" style="width:30px; height:30px;">
            <i data-lucide="chevron-right" style="width:16px; height:16px;"></i>
          </button>
        </div>

        <div class="plan-cal-grid">
          <div class="plan-cal-week">月</div>
          <div class="plan-cal-week">火</div>
          <div class="plan-cal-week">水</div>
          <div class="plan-cal-week">木</div>
          <div class="plan-cal-week">金</div>
          <div class="plan-cal-week sat">土</div>
          <div class="plan-cal-week sun">日</div>
          ${calCells.join('')}
        </div>
      </div>
    `;

    lucide.createIcons();

    // カウントダウン横スクロール ドット連動
    const stripEl = page.querySelector('.plan-countdown-strip');
    const dotsWrap = document.getElementById('plan-cd-dots');
    if (stripEl && dotsWrap) {
      const cards = Array.from(stripEl.children);
      if (cards.length <= 1) {
        dotsWrap.innerHTML = '';
      } else {
        dotsWrap.innerHTML = cards.map((_, i) =>
          `<span class="plan-cd-dot ${i === 0 ? 'active' : ''}" data-idx="${i}"></span>`
        ).join('');

        const dotEls = Array.from(dotsWrap.querySelectorAll('.plan-cd-dot'));

        dotEls.forEach((dot, i) => {
          dot.addEventListener('click', () => {
            cards[i].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
          });
        });

        stripEl.addEventListener('scroll', () => {
          const scrollLeft = stripEl.scrollLeft;
          const maxScroll = stripEl.scrollWidth - stripEl.clientWidth;
          if (maxScroll <= 0) return;
          const ratio = scrollLeft / maxScroll;
          const activeIdx = Math.min(cards.length - 1, Math.round(ratio * (cards.length - 1)));
          dotEls.forEach((d, i) => d.classList.toggle('active', i === activeIdx));
        }, { passive: true });
      }
    }

    // カウントダウン「＋ 追加」
    document.getElementById('btn-plan-add-cd').addEventListener('click', () => openCountdownEditPage(null));

    // ピン留め切替
    page.querySelectorAll('.plan-cd-pin-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pid = btn.dataset.pinId;
        const st = loadPlanState();
        if (st.pinnedIds.includes(pid)) {
          st.pinnedIds = st.pinnedIds.filter(id => id !== pid);
        } else {
          st.pinnedIds.push(pid);
        }
        savePlanState(st);
        renderPlanMainPage();
      });
    });

    // カウントダウンカードクリック
    page.querySelectorAll('.plan-cd-card').forEach(card => {
      card.addEventListener('click', () => {
        const eid = card.dataset.eventId;
        const cid = card.dataset.customId;
        if (eid) openPlanEditPage(eid);
        else if (cid) openCountdownEditPage(cid);
      });
    });

    // タブ切替
    document.getElementById('plan-tab-events').addEventListener('click', () => {
      activeTab = 'events';
      renderPlanMainPage();
    });
    document.getElementById('plan-tab-todos').addEventListener('click', () => {
      activeTab = 'todos';
      renderPlanMainPage();
    });

    // やることメモ
    const addTodoBtn = document.getElementById('btn-plan-todo-add');
    if (addTodoBtn) {
      addTodoBtn.addEventListener('click', () => {
        const inp = document.getElementById('plan-todo-inp');
        const text = inp.value.trim();
        if (!text) return;
        const st = loadPlanState();
        st.todos.unshift({ id: 'todo_' + Date.now(), text, done: false });
        savePlanState(st);
        renderPlanMainPage();
      });
    }
    page.querySelectorAll('.plan-todo-chk').forEach(chk => {
      chk.addEventListener('change', () => {
        const st = loadPlanState();
        const t = st.todos.find(item => item.id === chk.dataset.id);
        if (t) t.done = chk.checked;
        savePlanState(st);
        renderPlanMainPage();
      });
    });
    page.querySelectorAll('.plan-todo-del').forEach(btn => {
      btn.addEventListener('click', () => {
        const st = loadPlanState();
        st.todos = st.todos.filter(item => item.id !== btn.dataset.id);
        savePlanState(st);
        renderPlanMainPage();
      });
    });

    // 選択日付解除
    const clearBtn = document.getElementById('btn-clear-sel-date');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        selectedDateStr = '';
        renderPlanMainPage();
      });
    }

    // 予定クリック
    page.querySelectorAll('.plan-item-row[data-open-ev]').forEach(row => {
      row.addEventListener('click', () => openPlanEditPage(row.dataset.openEv));
    });

    // 予定欄のカウントダウンクリック
    page.querySelectorAll('.plan-item-row[data-open-cc]').forEach(row => {
      row.addEventListener('click', () => openCountdownEditPage(row.dataset.openCc));
    });

    // カレンダー月移動 & 年月ピッカー
    document.getElementById('btn-cal-prev').addEventListener('click', () => {
      calMonth--;
      if (calMonth < 0) { calMonth = 11; calYear--; }
      renderPlanMainPage();
    });
    document.getElementById('btn-cal-next').addEventListener('click', () => {
      calMonth++;
      if (calMonth > 11) { calMonth = 0; calYear++; }
      renderPlanMainPage();
    });
    document.getElementById('btn-cal-ym-picker').addEventListener('click', () => openYearMonthPicker());

    page.querySelectorAll('.plan-cal-cell[data-date]').forEach(cell => {
      cell.addEventListener('click', () => {
        const ds = cell.dataset.date;
        selectedDateStr = (selectedDateStr === ds) ? '' : ds;
        activeTab = 'events';
        renderPlanMainPage();
      });
    });

    document.getElementById('btn-plan-create').addEventListener('click', () => {
      openPlanEditPage(null, selectedDateStr ? { date: selectedDateStr } : null);
    });
    document.getElementById('btn-plan-paste-notice').addEventListener('click', () => {
      openNoticePastePage();
    });
  };

  // =========================================================
  // 年・月ジャンプ ボトムシート
  // =========================================================
  function openYearMonthPicker() {
    let pickYear = calYear;
    const backdrop = document.createElement('div');
    backdrop.className = 'bank-sheet-backdrop';

    function renderSheet() {
      backdrop.innerHTML = `
        <div class="bank-sheet-panel" style="text-align:center;">
          <div style="font-size:15px; font-weight:900; color:var(--text-main); margin-bottom:12px;">年・月を選んで移動</div>

          <div style="display:flex; justify-content:center; align-items:center; gap:18px; margin-bottom:6px;">
            <button type="button" id="ym-prev-year" class="bank-arrow-btn" style="width:32px; height:32px;">‹</button>
            <span style="font-size:16px; font-weight:900; color:var(--theme-main);">${pickYear}年</span>
            <button type="button" id="ym-next-year" class="bank-arrow-btn" style="width:32px; height:32px;">›</button>
          </div>

          <div class="plan-ym-grid">
            ${Array.from({ length: 12 }).map((_, mIdx) => `
              <button type="button" class="plan-ym-btn ${pickYear === calYear && mIdx === calMonth ? 'active' : ''}" data-month="${mIdx}">
                ${mIdx + 1}月
              </button>
            `).join('')}
          </div>

          <div style="display:flex; gap:10px;">
            <button type="button" id="ym-btn-close" class="btn-secondary" style="flex:1;">閉じる</button>
            <button type="button" id="ym-btn-today" class="btn-primary" style="flex:1;">今月にもどる</button>
          </div>
        </div>
      `;

      backdrop.querySelector('#ym-prev-year').addEventListener('click', () => { pickYear--; renderSheet(); });
      backdrop.querySelector('#ym-next-year').addEventListener('click', () => { pickYear++; renderSheet(); });
      backdrop.querySelectorAll('.plan-ym-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          calYear = pickYear;
          calMonth = Number(btn.dataset.month);
          backdrop.remove();
          renderPlanMainPage();
        });
      });
      backdrop.querySelector('#ym-btn-close').addEventListener('click', () => backdrop.remove());
      backdrop.querySelector('#ym-btn-today').addEventListener('click', () => {
        resetCalendarToToday();
        backdrop.remove();
        renderPlanMainPage();
      });
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });

    document.body.appendChild(backdrop);
    renderSheet();
  }

  // =========================================================
  // カウントダウン「＋ 追加」・編集ページ
  // =========================================================
  function openCountdownEditPage(editId) {
    const page = document.getElementById('view-plan');
    const state = loadPlanState();
    const cc = editId ? (state.customCountdowns || []).find(item => item.id === editId) : null;
    let selectedTags = typeof normalizeTags === 'function'
      ? normalizeTags(cc)
      : (cc && cc.oshiId ? [cc.oshiId] : []);

    page.innerHTML = `
      <div class="plan-container">
        <div class="plan-header">
          <button type="button" id="btn-back-plan" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
          <div class="plan-header-title">${cc ? 'カウントダウン編集' : 'カウントダウンを追加'}</div>
        </div>

        <div class="prof-box" style="display:flex; flex-direction:column; gap:10px;">
          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">表示タイプ</div>
            <select id="cc-inp-kind" class="prof-inline-input" style="width:100%;">
              <option value="countdown" ${!cc || cc.kind === 'countdown' ? 'selected' : ''}>イベントまでのカウントダウン</option>
              <option value="annual" ${cc && cc.kind === 'annual' ? 'selected' : ''}>毎年の記念日（誕生日・周年）</option>
              <option value="elapsed" ${cc && cc.kind === 'elapsed' ? 'selected' : ''}>推し始めた日からの日数</option>
            </select>
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">タイトル</div>
            <input type="text" id="cc-inp-title" class="prof-inline-input" style="width:100%;" placeholder="例：推し歴、デビュー記念日、ツアー初日" value="${cc ? cc.title : ''}">
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">日付</div>
            <input type="date" id="cc-inp-date" class="prof-inline-input" style="width:100%;" value="${cc ? (cc.date.length === 5 ? new Date().getFullYear() + '-' + cc.date : cc.date) : getTodayStr()}">
            <label style="display:flex; align-items:center; gap:6px; font-size:11px; font-weight:700; color:var(--text-sub); margin-top:6px;">
              <input type="checkbox" id="cc-inp-no-year" ${cc && (cc.noYear || cc.date.length === 5) ? 'checked' : ''}>
              <span>年は未設定（月日のみ）</span>
            </label>
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:5px;">タグ（複数選択OK・任意）</div>
            <div id="cc-tag-selector"></div>
          </div>

          <button type="button" id="btn-save-cc" class="btn-primary" style="width:100%; margin-top:4px;">${cc ? '更新する' : '追加する'}</button>
          ${cc ? `<button type="button" id="btn-del-cc" class="btn-danger" style="width:100%; padding:8px; font-size:12px;">削除する</button>` : ''}
        </div>
      </div>
    `;

    // 複数選択タグチップUIを描画
    const tagContainer = document.getElementById('cc-tag-selector');
    if (typeof renderTagSelector === 'function') {
      renderTagSelector(tagContainer, selectedTags, (nextTags) => {
        selectedTags = nextTags;
      });
    }

    document.getElementById('btn-back-plan').addEventListener('click', () => renderPlanMainPage());

    document.getElementById('btn-save-cc').addEventListener('click', () => {
      const title = document.getElementById('cc-inp-title').value.trim();
      const date = document.getElementById('cc-inp-date').value;
      if (!title || !date) { alert('タイトルと日付を入力してください'); return; }

      const st = loadPlanState();
      if (!Array.isArray(st.customCountdowns)) st.customCountdowns = [];

      const noYear = document.getElementById('cc-inp-no-year').checked;
      const savedDate = noYear ? date.slice(5) : date; // チェック時は 'MM-DD' のみ保存

      const payload = {
        id: cc ? cc.id : ('cc_' + Date.now()),
        kind: document.getElementById('cc-inp-kind').value,
        title,
        date: savedDate,
        noYear,
        tags: selectedTags,
        oshiId: selectedTags[0] || '' // 旧互換用
      };

      if (cc) {
        const idx = st.customCountdowns.findIndex(item => item.id === cc.id);
        if (idx !== -1) st.customCountdowns[idx] = payload;
      } else {
        st.customCountdowns.push(payload);
      }

      savePlanState(st);
      renderPlanMainPage();
    });

    const delBtn = document.getElementById('btn-del-cc');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (!confirm('このカウントダウンを削除しますか？')) return;
        const st = loadPlanState();
        st.customCountdowns = (st.customCountdowns || []).filter(item => item.id !== cc.id);
        st.pinnedIds = st.pinnedIds.filter(id => id !== cc.id);
        savePlanState(st);
        renderPlanMainPage();
      });
    }
  }

  // =========================================================
  // お知らせ貼付ページ
  // =========================================================
  function openNoticePastePage() {
    const page = document.getElementById('view-plan');
    page.innerHTML = `
      <div class="plan-container">
        <div class="plan-header">
          <button type="button" id="btn-back-plan" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
          <div class="plan-header-title">お知らせ文から予定を作成</div>
        </div>

        <div class="prof-box" style="display:flex; flex-direction:column; gap:10px;">
          <p style="font-size:11px; color:var(--text-sub); line-height:1.5;">
            公式SNSやサイトの告知文を貼り付けると、日付とタイトル候補を自動で読み取ります（URLを含めると参考リンクとして保存できます）。
          </p>
          <textarea id="notice-paste-text" class="prof-inline-input" style="width:100%; min-height:140px; padding:10px; line-height:1.5;" placeholder="例：【お知らせ】2026年12月24日(木) クリスマス配信ライブ開催決定！チケット受付は…"></textarea>
          <button type="button" id="btn-parse-notice" class="btn-primary" style="width:100%;">読み取って予定作成へ</button>
        </div>
      </div>
    `;

    document.getElementById('btn-back-plan').addEventListener('click', () => renderPlanMainPage());

    document.getElementById('btn-parse-notice').addEventListener('click', () => {
      const text = document.getElementById('notice-paste-text').value.trim();
      if (!text) { alert('お知らせ文を貼り付けてください'); return; }

      let extractedDate = getTodayStr();
      const ymd = text.match(/(\d{4})[年\/\-](\d{1,2})[月\/\-](\d{1,2})/);
      const md = text.match(/(\d{1,2})月(\d{1,2})日/);
      if (ymd) {
        extractedDate = `${ymd[1]}-${String(ymd[2]).padStart(2, '0')}-${String(ymd[3]).padStart(2, '0')}`;
      } else if (md) {
        const y = new Date().getFullYear();
        extractedDate = `${y}-${String(md[1]).padStart(2, '0')}-${String(md[2]).padStart(2, '0')}`;
      }

      const urlMatch = text.match(/https?:\/\/[^\s]+/);
      const extractedUrl = urlMatch ? urlMatch[0] : '';
      const firstLine = text.split('\n')[0].replace(/https?:\/\/[^\s]+/g, '').trim();
      const extractedTitle = firstLine.slice(0, 32);

      openPlanEditPage(null, {
        title: extractedTitle,
        date: extractedDate,
        memo: text.slice(0, 120),
        url: extractedUrl
      });
    });
  }

  // =========================================================
  // 予定作成・編集・持ち物チェック サブページ
  // =========================================================
  function openPlanEditPage(editId, prefill) {
    const page = document.getElementById('view-plan');
    const state = loadPlanState();
    const ev = editId ? state.events.find(item => item.id === editId) : null;

    const initTitle = ev ? ev.title : (prefill && prefill.title ? prefill.title : '');
    const initDate = ev ? ev.date : (prefill && prefill.date ? prefill.date : getTodayStr());
    const initCat = ev ? ev.category : '現場・ライブ';
    const initStatus = ev ? ev.status : '参加予定';
    const initOutfit = ev ? ev.outfit : '';
    const initMemo = ev ? ev.memo : (prefill && prefill.memo ? prefill.memo : '');
    const initUrl = ev ? (ev.url || '') : (prefill && prefill.url ? prefill.url : '');
    const initAnnual = ev ? !!ev.isAnnual : false;

    let selectedTags = typeof normalizeTags === 'function'
      ? normalizeTags(ev)
      : (ev && ev.oshiId ? [ev.oshiId] : []);

    let packingItems = ev && Array.isArray(ev.packing) ? ev.packing.map(p => ({ ...p })) : [];

    page.innerHTML = `
      <div class="plan-container">
        <div class="plan-header">
          <button type="button" id="btn-back-plan" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
          <div class="plan-header-title">${ev ? '予定の詳細・編集' : '新しい予定を追加'}</div>
        </div>

        <div class="prof-box" style="display:flex; flex-direction:column; gap:10px;">
          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">タイトル</div>
            <input type="text" id="plan-inp-title" class="prof-inline-input" style="width:100%;" placeholder="例：〇〇ドーム公演、コラボカフェ" value="${initTitle}">
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div>
              <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">日付</div>
              <input type="date" id="plan-inp-date" class="prof-inline-input" style="width:100%;" value="${initDate}">
            </div>
            <div>
              <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">カテゴリー</div>
              <select id="plan-inp-cat" class="prof-inline-input" style="width:100%;">
                ${PLAN_CATEGORIES.map(c => `<option value="${c}" ${initCat === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">ステータス</div>
            <select id="plan-inp-status" class="prof-inline-input" style="width:100%;">
              ${PLAN_STATUSES.map(s => `<option value="${s}" ${initStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:5px;">タグ（複数選択OK・任意）</div>
            <div id="plan-tag-selector"></div>
          </div>

          <label style="display:flex; align-items:center; gap:6px; font-size:11px; font-weight:700; color:var(--text-main);">
            <input type="checkbox" id="plan-inp-annual" ${initAnnual ? 'checked' : ''}>
            <span>毎年くり返す記念日（誕生日・周年など）</span>
          </label>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">参戦服・コーデメモ</div>
            <input type="text" id="plan-inp-outfit" class="prof-inline-input" style="width:100%;" placeholder="例：白ワンピース＋推し色リボン、痛バ" value="${initOutfit}">
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">詳細メモ（会場・時間など）</div>
            <input type="text" id="plan-inp-memo" class="prof-inline-input" style="width:100%;" placeholder="例：17:00開演 〇〇アリーナ" value="${initMemo}">
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">参考URL（任意）</div>
            <input type="url" id="plan-inp-url" class="prof-inline-input" style="width:100%;" placeholder="https://..." value="${initUrl}">
          </div>

          ${!ev ? `
            <label style="display:flex; align-items:center; gap:6px; font-size:11px; background:var(--theme-light); padding:8px 10px; border-radius:10px; color:var(--text-main);">
              <input type="checkbox" id="plan-inp-auto-pack" checked>
              <span>基本の持ち物セット（チケット・ペンライト・スマホ・モバイルバッテリー）を自動追加する</span>
            </label>
          ` : `
            <div style="border-top:1px dashed var(--theme-border); padding-top:8px;">
              <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:6px;">持ち物チェックリスト</div>
              <div id="plan-packing-list" style="display:flex; flex-direction:column; gap:4px; margin-bottom:6px;"></div>
              <div style="display:flex; gap:6px;">
                <input type="text" id="plan-pack-add-inp" class="prof-inline-input" style="flex:1;" placeholder="持ち物を追加（例：うちわ、双眼鏡）">
                <button type="button" id="btn-plan-pack-add" class="pill-btn" style="font-size:11px;">追加</button>
              </div>
            </div>
          `}

          <button type="button" id="btn-save-plan" class="btn-primary" style="width:100%; margin-top:4px;">${ev ? '更新する' : '追加する'}</button>
          ${ev ? `<button type="button" id="btn-del-plan" class="btn-danger" style="width:100%; padding:8px; font-size:12px;">この予定を削除する</button>` : ''}
        </div>
      </div>
    `;

    // 複数選択タグチップUIを描画
    const tagContainer = document.getElementById('plan-tag-selector');
    if (typeof renderTagSelector === 'function') {
      renderTagSelector(tagContainer, selectedTags, (nextTags) => {
        selectedTags = nextTags;
      });
    }

    document.getElementById('btn-back-plan').addEventListener('click', () => renderPlanMainPage());

    function renderPacking() {
      const wrap = document.getElementById('plan-packing-list');
      if (!wrap) return;
      wrap.innerHTML = packingItems.length === 0
        ? `<div style="font-size:10px; color:var(--text-sub);">持ち物は登録されていません</div>`
        : packingItems.map((p, idx) => `
          <div style="display:flex; align-items:center; justify-content:space-between; font-size:12px;">
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer; ${p.done ? 'text-decoration:line-through; color:var(--text-sub);' : ''}">
              <input type="checkbox" class="pack-chk" data-idx="${idx}" ${p.done ? 'checked' : ''}>
              <span>${p.label}</span>
            </label>
            <button type="button" class="pack-del" data-idx="${idx}" style="border:none; background:transparent; color:var(--text-sub); cursor:pointer;">×</button>
          </div>
        `).join('');

      wrap.querySelectorAll('.pack-chk').forEach(chk => {
        chk.addEventListener('change', () => {
          packingItems[chk.dataset.idx].done = chk.checked;
          renderPacking();
        });
      });
      wrap.querySelectorAll('.pack-del').forEach(btn => {
        btn.addEventListener('click', () => {
          packingItems.splice(Number(btn.dataset.idx), 1);
          renderPacking();
        });
      });
    }

    if (ev) {
      renderPacking();
      document.getElementById('btn-plan-pack-add').addEventListener('click', () => {
        const inp = document.getElementById('plan-pack-add-inp');
        const label = inp.value.trim();
        if (!label) return;
        packingItems.push({ label, done: false });
        inp.value = '';
        renderPacking();
      });
    }

    document.getElementById('btn-save-plan').addEventListener('click', () => {
      const title = document.getElementById('plan-inp-title').value.trim();
      const date = document.getElementById('plan-inp-date').value;
      if (!title || !date) { alert('タイトルと日付を入力してください'); return; }

      const st = loadPlanState();
      const payload = {
        id: ev ? ev.id : ('plan_' + Date.now()),
        title,
        date,
        category: document.getElementById('plan-inp-cat').value,
        status: document.getElementById('plan-inp-status').value,
        tags: selectedTags,
        oshiId: selectedTags[0] || '', // 旧互換用
        isAnnual: document.getElementById('plan-inp-annual').checked,
        outfit: document.getElementById('plan-inp-outfit').value.trim(),
        memo: document.getElementById('plan-inp-memo').value.trim(),
        url: document.getElementById('plan-inp-url').value.trim(),
        packing: ev
          ? packingItems
          : (document.getElementById('plan-inp-auto-pack').checked ? DEFAULT_PACKING.map(l => ({ label: l, done: false })) : [])
      };

      if (ev) {
        const idx = st.events.findIndex(item => item.id === ev.id);
        if (idx !== -1) st.events[idx] = payload;
      } else {
        st.events.push(payload);
      }

      savePlanState(st);
      renderPlanMainPage();
    });

    const delBtn = document.getElementById('btn-del-plan');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (!confirm('この予定を削除しますか？')) return;
        const st = loadPlanState();
        st.events = st.events.filter(item => item.id !== ev.id);
        st.pinnedIds = st.pinnedIds.filter(id => id !== ev.id);
        savePlanState(st);
        renderPlanMainPage();
      });
    }
  }

  // 初期表示＆タブ切り替え時に今月へ戻して描画
  document.addEventListener('DOMContentLoaded', () => {
    renderPlanMainPage();
    document.querySelectorAll('.nav-item').forEach(nav => {
      nav.addEventListener('click', () => {
        if (nav.dataset.target === 'view-plan') {
          resetCalendarToToday();
          renderPlanMainPage();
        }
      });
    });
  });
})();