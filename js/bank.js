// =========================================================
// バンク（推し貯金・出費・ガチャ・分析レポート）
// =========================================================
(function() {
  const STORAGE_KEY_BANK = 'oshilog_bank_v1';

  const EXPENSE_CATEGORIES = [
    'グッズ',
    'チケット',
    '遠征・交通',
    'カフェ・コラボ',
    '配信・円盤',
    'ガチャ・課金',
    'その他'
  ];

  function getTodayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatYen(num) {
    return '¥' + Number(num || 0).toLocaleString();
  }

  function loadBankState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_BANK);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.boxes)) return parsed;
      }
    } catch (e) {}

    return {
      boxes: [
        {
          id: 'box_default_1',
          name: 'ライブ・遠征貯金',
          target: 30000,
          saved: 0,
          oshiId: ''
        }
      ],
      coins: [
        { id: 'c1', amount: 100, label: 'SNS更新', oshiId: '' },
        { id: 'c2', amount: 300, label: 'ビジュが神', oshiId: '' },
        { id: 'c3', amount: 500, label: '尊い・供給過多', oshiId: '' }
      ],
      records: [],
      lastGachaDate: ''
    };
  }

  function saveBankState(state) {
    localStorage.setItem(STORAGE_KEY_BANK, JSON.stringify(state));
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

  function getTagFoldersSafe() {
    try {
      const raw = localStorage.getItem('oshilog_tags_templates_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed.folders) ? parsed.folders : [];
    } catch (e) {
      return [];
    }
  }

  function getOshiNameById(oshiId) {
    if (!oshiId) return '';
    const found = getOshisSafe().find(o => o.id === oshiId);
    return found ? found.name : '';
  }

  let currentBoxIndex = 0;

  // コイン落下＆ゲージ上昇演出を再生
  function playCoinDropAnimation(amount, newSaved, targetAmount) {
    const stage = document.getElementById('bank-box-stage');
    if (stage) {
      const coin = document.createElement('div');
      coin.className = 'bank-falling-coin';
      coin.textContent = 'Ⅰ';
      stage.appendChild(coin);
      setTimeout(() => coin.remove(), 700);
    }

    setTimeout(() => {
      const gaugeRect = document.getElementById('bank-svg-gauge');
      const amtEl = document.getElementById('bank-current-amount');
      const rateEl = document.getElementById('bank-rate-badge');
      const rate = targetAmount > 0 ? Math.min(100, Math.round((newSaved / targetAmount) * 100)) : 0;

      if (gaugeRect) {
        // SVG内タンク領域: y=34 〜 y=132 (高さ98)
        const maxH = 98;
        const fillH = Math.round((maxH * rate) / 100);
        gaugeRect.setAttribute('y', String(132 - fillH));
        gaugeRect.setAttribute('height', String(fillH));
      }
      if (amtEl) amtEl.textContent = formatYen(newSaved);
      if (rateEl) rateEl.textContent = `達成率 ${rate}%`;
    }, 320);
  }

  // メイン画面描画
  window.renderBankMainPage = function() {
    const page = document.getElementById('view-bank');
    if (!page) return;

    const state = loadBankState();
    const totalSlides = state.boxes.length + 1; // 最後は「＋貯金箱をつくる」
    if (currentBoxIndex >= totalSlides) currentBoxIndex = 0;

    const isAddSlide = currentBoxIndex === state.boxes.length;
    const activeBox = isAddSlide ? null : state.boxes[currentBoxIndex];

    const rate = activeBox && activeBox.target > 0
      ? Math.min(100, Math.round((activeBox.saved / activeBox.target) * 100))
      : 0;
    const fillH = Math.round((98 * rate) / 100);
    const fillY = 132 - fillH;

    // 最新の履歴3件
    const recentRecords = state.records.slice(0, 3);

    page.innerHTML = `
      <div class="bank-container">
        <div class="bank-header">
          <div class="bank-header-title">バンク</div>
          ${!isAddSlide ? `<button type="button" id="btn-bank-goal-edit" class="pill-btn bank-header-right" style="font-size:11px; padding:4px 12px;">目標</button>` : ''}
        </div>

        ${isAddSlide ? `
          <div class="bank-goal-summary">
            <div class="bank-goal-name">新しい貯金箱を追加</div>
            <div class="bank-current-amount" style="font-size:20px; padding:8px 0;">＋ 貯金箱をつくる</div>
          </div>
        ` : `
          <div class="bank-goal-summary">
            <div class="bank-goal-name">${activeBox.name}（目標 ${formatYen(activeBox.target)}）</div>
            <div id="bank-current-amount" class="bank-current-amount">${formatYen(activeBox.saved)}</div>
            <div id="bank-rate-badge" class="bank-rate-badge">達成率 ${rate}%</div>
          </div>
        `}

        <!-- カルーセル＆貯金箱イラスト -->
        <div class="bank-stage-wrap">
          <button type="button" id="btn-bank-prev" class="bank-arrow-btn" ${currentBoxIndex === 0 ? 'disabled' : ''}>
            <i data-lucide="chevron-left" style="width:18px; height:18px;"></i>
          </button>

          <div id="bank-box-stage" class="bank-box-stage">
            ${isAddSlide ? `
              <svg class="bank-svg-box" viewBox="0 0 140 150" style="cursor:pointer;" id="svg-add-new-box">
                <polygon points="36,14 122,14 102,32 16,32" fill="#fff" stroke="var(--theme-main)" stroke-width="2.5" stroke-dasharray="5 4" stroke-linejoin="round"/>
                <polygon points="102,32 122,14 122,116 102,134" fill="var(--theme-light)" stroke="var(--theme-main)" stroke-width="2.5" stroke-dasharray="5 4" stroke-linejoin="round"/>
                <rect x="16" y="32" width="86" height="102" fill="#fff" stroke="var(--theme-main)" stroke-width="2.5" stroke-dasharray="5 4" stroke-linejoin="round"/>
                <line x1="46" y1="23" x2="82" y2="23" stroke="var(--theme-main)" stroke-width="3" stroke-linecap="round"/>
                <circle cx="59" cy="83" r="22" fill="#fff" stroke="var(--theme-main)" stroke-width="2" stroke-dasharray="4 3"/>
                <line x1="59" y1="73" x2="59" y2="93" stroke="var(--theme-main)" stroke-width="3" stroke-linecap="round"/>
                <line x1="49" y1="83" x2="69" y2="83" stroke="var(--theme-main)" stroke-width="3" stroke-linecap="round"/>
              </svg>
            ` : `
              <svg class="bank-svg-box" viewBox="0 0 140 150">
                <defs>
                  <clipPath id="bank-front-clip">
                    <rect x="18" y="34" width="82" height="98" />
                  </clipPath>
                </defs>
                <!-- 上面 -->
                <polygon points="36,14 122,14 102,32 16,32" fill="#fff" stroke="var(--theme-main)" stroke-width="3" stroke-linejoin="round"/>
                <!-- 投入口（箱の真上に配置） -->
                <line x1="46" y1="23" x2="82" y2="23" stroke="var(--theme-main)" stroke-width="3.5" stroke-linecap="round"/>
                <!-- 右側面 -->
                <polygon points="102,32 122,14 122,116 102,134" fill="var(--theme-light)" stroke="var(--theme-main)" stroke-width="3" stroke-linejoin="round"/>
                <!-- 正面ベース -->
                <rect x="16" y="32" width="86" height="102" fill="#fff" stroke="var(--theme-main)" stroke-width="3" stroke-linejoin="round"/>
                <!-- 水位ゲージ -->
                <g clip-path="url(#bank-front-clip)">
                  <rect id="bank-svg-gauge" class="bank-gauge-rect" x="18" y="${fillY}" width="82" height="${fillH}" fill="var(--theme-light)" />
                </g>
                <!-- 正面コインマーク -->
                <circle cx="59" cy="83" r="24" fill="#fff" stroke="var(--theme-main)" stroke-width="2.5"/>
                <circle cx="59" cy="83" r="19" fill="none" stroke="var(--theme-main)" stroke-width="1.5" stroke-dasharray="3 3"/>
                <line x1="59" y1="73" x2="59" y2="93" stroke="var(--theme-main)" stroke-width="3" stroke-linecap="round"/>
              </svg>
            `}
          </div>

          <button type="button" id="btn-bank-next" class="bank-arrow-btn" ${currentBoxIndex === totalSlides - 1 ? 'disabled' : ''}>
            <i data-lucide="chevron-right" style="width:18px; height:18px;"></i>
          </button>
        </div>

        <!-- インジケーター -->
        <div class="bank-dots">
          ${Array.from({ length: totalSlides }).map((_, idx) => `<span class="bank-dot ${idx === currentBoxIndex ? 'active' : ''}"></span>`).join('')}
        </div>

        <!-- メインアクションボタン -->
        <div class="bank-action-row">
          ${isAddSlide ? `
            <button type="button" id="btn-bank-create-box" class="btn-primary" style="flex:1;">貯金箱をつくる</button>
          ` : `
            <button type="button" id="btn-bank-open-deposit" class="btn-primary" style="flex:1.15;">貯金する</button>
          `}
          <button type="button" id="btn-bank-open-expense" class="btn-secondary" style="flex:1;">＋出費</button>
        </div>

        <!-- 分析レポート入口 -->
        <div id="btn-bank-open-report" class="bank-card-link">
          <div style="display:flex; align-items:center; gap:10px;">
            <span class="bank-badge" style="padding:4px 10px;">分析</span>
            <div>
              <div style="font-size:13px; font-weight:900; color:var(--text-main);">レポート</div>
              <div style="font-size:10px; color:var(--text-sub);">今月・年間・推し別の収支グラフ</div>
            </div>
          </div>
          <i data-lucide="chevron-right" style="width:18px; height:18px; color:var(--theme-main);"></i>
        </div>

        <!-- きろく履歴 -->
        <div class="bank-history-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span style="font-size:13px; font-weight:900; color:var(--text-main);">きろく履歴</span>
            <button type="button" id="btn-bank-more-history" class="pill-btn" style="font-size:10px; padding:3px 10px;">もっとみる →</button>
          </div>
          ${recentRecords.length === 0 ? `
            <div style="text-align:center; padding:18px 0; font-size:11px; color:var(--text-sub);">
              まだ記録がありません。「貯金する」や「＋出費」から記録してみよう！
            </div>
          ` : recentRecords.map(rec => renderRecordRowHtml(rec, false)).join('')}
        </div>
      </div>
    `;

    lucide.createIcons();

    // カルーセル移動
    document.getElementById('btn-bank-prev').addEventListener('click', () => {
      if (currentBoxIndex > 0) {
        currentBoxIndex--;
        renderBankMainPage();
      }
    });
    document.getElementById('btn-bank-next').addEventListener('click', () => {
      if (currentBoxIndex < totalSlides - 1) {
        currentBoxIndex++;
        renderBankMainPage();
      }
    });

    if (isAddSlide) {
      document.getElementById('btn-bank-create-box').addEventListener('click', () => openGoalEditPage(null));
      document.getElementById('svg-add-new-box').addEventListener('click', () => openGoalEditPage(null));
    } else {
      document.getElementById('btn-bank-goal-edit').addEventListener('click', () => openGoalEditPage(activeBox.id));
      document.getElementById('btn-bank-open-deposit').addEventListener('click', () => openDepositBottomSheet(activeBox));
    }

    document.getElementById('btn-bank-open-expense').addEventListener('click', () => openExpensePage());
    document.getElementById('btn-bank-open-report').addEventListener('click', () => openReportPage());
    document.getElementById('btn-bank-more-history').addEventListener('click', () => openHistoryListPage());
  };

  function renderRecordRowHtml(rec, showDelete) {
    const isPlus = rec.type === 'deposit';
    const tagIds = typeof normalizeTags === 'function' ? normalizeTags(rec) : (rec.oshiId ? [rec.oshiId] : []);
    const tagNames = tagIds
      .map(tid => (typeof getTagNameById === 'function' ? getTagNameById(tid) : getOshiNameById(tid)))
      .filter(Boolean);
    const fallbackOshiName = tagNames.length === 0 ? (rec.oshiName || getOshiNameById(rec.oshiId)) : '';
    const displayTags = tagNames.length > 0 ? tagNames : (fallbackOshiName ? [fallbackOshiName] : []);

    return `
      <div class="bank-history-item">
        <div style="min-width:0; flex:1;">
          <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap; margin-bottom:3px;">
            ${rec.subType ? `<span class="bank-badge">${rec.subType}</span>` : ''}
            ${rec.boxName ? `<span class="bank-badge">${rec.boxName}</span>` : ''}
            ${displayTags.map(name => `<span class="bank-badge">${name}</span>`).join('')}
            <span style="font-size:10px; color:var(--text-sub);">${rec.date}</span>
          </div>
          <div style="font-size:12px; font-weight:800; color:var(--text-main); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${rec.title || (isPlus ? '貯金' : '出費')}
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
          <span style="font-size:13px; font-weight:900; color:${isPlus ? 'var(--theme-main)' : '#d9534f'};">
            ${isPlus ? '+' : '-'}${formatYen(rec.amount)}
          </span>
          ${showDelete ? `<button type="button" class="btn-del-bank-rec" data-id="${rec.id}" style="border:none; background:transparent; color:var(--text-sub); font-size:14px; cursor:pointer; padding:2px 4px;">×</button>` : ''}
        </div>
      </div>
    `;
  }

  // =========================================================
  // 1. 「貯金する」ボトムシート（ワンタップコイン ＋ 1日1回ガチャ）
  // =========================================================
  function openDepositBottomSheet(activeBox) {
    const state = loadBankState();
    const today = getTodayStr();
    const gachaDone = state.lastGachaDate === today;

    const backdrop = document.createElement('div');
    backdrop.className = 'bank-sheet-backdrop';
    backdrop.innerHTML = `
      <div class="bank-sheet-panel">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="bank-badge" style="font-size:11px; padding:4px 12px;">${activeBox.name}へ投入</span>
          <button type="button" id="btn-close-deposit-sheet" style="border:none; background:transparent; font-size:18px; color:var(--text-sub); cursor:pointer;">×</button>
        </div>

        <div class="bank-coin-grid">
          ${state.coins.slice(0, 6).map(c => `
            <button type="button" class="bank-coin-btn" data-coin-id="${c.id}">
              <div class="bank-coin-circle">
                <span style="font-weight:900; font-size:14px; color:var(--theme-main);">Ⅰ</span>
              </div>
              <div style="font-size:11px; font-weight:900; color:var(--theme-main);">+${c.amount}円</div>
              <div style="font-size:10px; color:var(--text-main); font-weight:700; max-width:74px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${c.label}</div>
            </button>
          `).join('')}

          <button type="button" id="btn-open-coin-edit" class="bank-coin-btn">
            <div class="bank-coin-circle dashed">
              <span style="font-weight:900; font-size:18px; color:var(--theme-main);">＋</span>
            </div>
            <div style="font-size:10px; font-weight:800; color:var(--theme-main);">＋</div>
            <div style="font-size:9px; color:var(--text-sub); line-height:1.2; text-align:center;">コイン編集<br>その他貯金</div>
          </button>
        </div>

        <div style="border-top:1px dashed var(--theme-border); padding-top:14px; text-align:center;">
          <div id="gacha-area">
            <button type="button" id="btn-run-daily-gacha" class="${gachaDone ? 'btn-secondary' : 'btn-primary'}" style="width:100%; max-width:290px;" ${gachaDone ? 'disabled' : ''}>
              ${gachaDone ? '本日のガチャ終了（また明日）' : '今日の貯金ガチャを回す'}
            </button>
            <div id="gacha-sub-text" style="font-size:10px; color:var(--text-sub); margin-top:6px;">貯金ガチャは1日1回まで回せます</div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const closeSheet = () => backdrop.remove();
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeSheet();
    });
    document.getElementById('btn-close-deposit-sheet').addEventListener('click', closeSheet);

    // ワンタップコイン投入
    backdrop.querySelectorAll('.bank-coin-btn[data-coin-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.getAttribute('data-coin-id');
        const st = loadBankState();
        const coin = st.coins.find(c => c.id === cid);
        const box = st.boxes.find(b => b.id === activeBox.id);
        if (!coin || !box) return;

        box.saved += Number(coin.amount);
        const recTags = typeof normalizeTags === 'function'
          ? normalizeTags(coin.tags?.length || coin.oshiId ? coin : box)
          : (coin.oshiId || box.oshiId ? [coin.oshiId || box.oshiId] : []);
        const oshiId = recTags[0] || '';
        st.records.unshift({
          id: 'rec_' + Date.now(),
          type: 'deposit',
          subType: 'ワンタップ貯金',
          boxId: box.id,
          boxName: box.name,
          tags: recTags,
          oshiId: oshiId,
          oshiName: getOshiNameById(oshiId),
          amount: Number(coin.amount),
          title: coin.label,
          date: getTodayStr()
        });
        saveBankState(st);
        closeSheet();
        playCoinDropAnimation(coin.amount, box.saved, box.target);
        setTimeout(() => renderBankMainPage(), 750);
      });
    });

    // 1日1回貯金ガチャ（回転演出 → 追加ボタン表示）
    document.getElementById('btn-run-daily-gacha').addEventListener('click', () => {
      const st = loadBankState();
      if (st.lastGachaDate === getTodayStr()) return;

      const gachaArea = document.getElementById('gacha-area');
      const candidates = [100, 100, 200, 200, 300, 500];
      const won = candidates[Math.floor(Math.random() * candidates.length)];

      // その日のガチャ権は回した時点で消費
      st.lastGachaDate = getTodayStr();
      saveBankState(st);

      // カプセル・金額ルーレット回転演出
      gachaArea.innerHTML = `
        <div style="padding:8px 0;">
          <div style="width:52px; height:52px; margin:0 auto 6px; border-radius:50%; border:3px solid var(--theme-main); background:var(--theme-light); display:flex; align-items:center; justify-content:center; font-weight:900; font-size:14px; color:var(--theme-main);" id="gacha-roulette-num">...</div>
          <div style="font-size:11px; font-weight:800; color:var(--theme-main);">ガチャ回転中...</div>
        </div>
      `;

      const numEl = document.getElementById('gacha-roulette-num');
      let tick = 0;
      const timer = setInterval(() => {
        numEl.textContent = candidates[tick % candidates.length] + '円';
        tick++;
        if (tick >= 12) {
          clearInterval(timer);
          numEl.textContent = `+${won}円`;
          gachaArea.innerHTML = `
            <div style="padding:4px 0;">
              <div style="font-size:11px; font-weight:800; color:var(--text-sub); margin-bottom:2px;">今日のガチャ結果</div>
              <div style="font-size:20px; font-weight:900; color:var(--theme-main); margin-bottom:8px;">+${won}円</div>
              <button type="button" id="btn-confirm-gacha-add" class="btn-primary" style="width:100%; max-width:290px;">
                ＋${won}円を貯金箱に追加する
              </button>
            </div>
          `;

          document.getElementById('btn-confirm-gacha-add').addEventListener('click', () => {
            const latestSt = loadBankState();
            const box = latestSt.boxes.find(b => b.id === activeBox.id);
            if (!box) return;

            box.saved += won;
            const recTags = typeof normalizeTags === 'function'
              ? normalizeTags(box)
              : (box.oshiId ? [box.oshiId] : []);
            const oshiId = recTags[0] || '';
            latestSt.records.unshift({
              id: 'rec_' + Date.now(),
              type: 'deposit',
              subType: '貯金ガチャ',
              boxId: box.id,
              boxName: box.name,
              tags: recTags,
              oshiId: oshiId,
              oshiName: getOshiNameById(oshiId),
              amount: won,
              title: `今日の貯金ガチャ（+${won}円）`,
              date: getTodayStr()
            });
            saveBankState(latestSt);
            closeSheet();
            playCoinDropAnimation(won, box.saved, box.target);
            setTimeout(() => renderBankMainPage(), 750);
          });
        }
      }, 75);
    });

    // コイン編集・その他貯金ページへ
    document.getElementById('btn-open-coin-edit').addEventListener('click', () => {
      closeSheet();
      openCoinEditAndCustomDepositPage(activeBox);
    });
  }

  // =========================================================
  // 2. 「その他貯金・コイン編集」ページ（タグ・定型文連携付き）
  // =========================================================
  function openCoinEditAndCustomDepositPage(activeBox) {
    const page = document.getElementById('view-bank');
    const state = loadBankState();
    const oshis = getOshisSafe();
    const tagFolders = getTagFoldersSafe();
    let customDepTags = typeof normalizeTags === 'function'
      ? normalizeTags(activeBox)
      : (activeBox.oshiId ? [activeBox.oshiId] : []);

    // タグ・定型文から全アイテムを抽出して貯金ルール候補にする
    const ruleSuggestions = [];
    tagFolders.forEach(f => {
      if (Array.isArray(f.items)) {
        f.items.forEach(item => {
          const text = typeof item === 'string' ? item : (item.text || item.label || '');
          if (text) ruleSuggestions.push({ folder: f.name, text });
        });
      }
    });

    page.innerHTML = `
      <div class="bank-container">
        <div class="bank-header">
          <button type="button" id="btn-back-bank-main" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
          <div class="bank-header-title">その他貯金・コイン編集</div>
        </div>

        <!-- 自由金額で貯金する -->
        <div class="prof-box" style="margin-bottom:12px;">
          <div style="font-size:13px; font-weight:900; color:var(--theme-main); margin-bottom:8px;">自由な金額を貯金する（${activeBox.name}）</div>
          <div style="margin-bottom:8px;">
            <div style="font-size:11px; font-weight:700; margin-bottom:3px;">金額（円）</div>
            <input type="number" id="custom-dep-amount" class="prof-inline-input" style="width:100%;" placeholder="例: 1000">
          </div>
          <div style="margin-bottom:8px;">
            <div style="font-size:11px; font-weight:700; margin-bottom:4px;">タグ（複数選択OK・任意）</div>
            <div id="custom-dep-tag-selector"></div>
          </div>
          <div style="margin-bottom:10px;">
            <div style="font-size:11px; font-weight:700; margin-bottom:3px;">メモ</div>
            <input type="text" id="custom-dep-memo" class="prof-inline-input" style="width:100%;" placeholder="例: 臨時収入・500円玉貯金">
          </div>
          <button type="button" id="btn-exec-custom-deposit" class="btn-primary" style="width:100%;">貯金箱へ投入する</button>
        </div>

        <!-- ワンタップコイン編集 -->
        <div class="prof-box" style="margin-bottom:0;">
          <div style="font-size:13px; font-weight:900; color:var(--theme-main); margin-bottom:4px;">ワンタップコインの編集（最大6個）</div>
          <p style="font-size:10px; color:var(--text-sub); margin-bottom:10px;">よく使うマイルールや対象の推しを登録できます。</p>

          <div id="coin-edit-list" style="display:flex; flex-direction:column; gap:8px; margin-bottom:10px;"></div>

          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
            <button type="button" id="btn-add-coin-slot" class="pill-btn" style="font-size:11px;">＋ コイン枠を追加</button>
            ${ruleSuggestions.length > 0 ? `<button type="button" id="btn-import-tag-rules" class="pill-btn" style="font-size:11px;">タグ・定型文から呼び出し</button>` : ''}
          </div>

          <div id="tag-rule-picker-box" class="hidden" style="background:var(--theme-light); padding:10px; border-radius:12px; margin-bottom:10px;">
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:6px;">タップしてコインに追加：</div>
            <div style="display:flex; flex-wrap:wrap; gap:5px;">
              ${ruleSuggestions.map((r, idx) => `<button type="button" class="pill-btn btn-pick-rule" data-idx="${idx}" style="font-size:10px; background:#fff;">[${r.folder}] ${r.text}</button>`).join('')}
            </div>
          </div>

          <button type="button" id="btn-save-coins" class="btn-primary" style="width:100%;">コイン設定を保存する</button>
        </div>
      </div>
    `;

    document.getElementById('btn-back-bank-main').addEventListener('click', () => renderBankMainPage());
    const customTagEl = document.getElementById('custom-dep-tag-selector');
    if (typeof renderTagSelector === 'function') {
      renderTagSelector(customTagEl, customDepTags, (nextTags) => {
        customDepTags = nextTags;
      });
    }
    // 自由貯金実行
    document.getElementById('btn-exec-custom-deposit').addEventListener('click', () => {
      const amt = Number(document.getElementById('custom-dep-amount').value);
      if (!amt || amt <= 0) { alert('金額を入力してください'); return; }
      const oshiId = customDepTags[0] || '';
      const memo = document.getElementById('custom-dep-memo').value.trim() || 'その他貯金';

      const st = loadBankState();
      const box = st.boxes.find(b => b.id === activeBox.id);
      if (!box) return;

      box.saved += amt;
      st.records.unshift({
        id: 'rec_' + Date.now(),
        type: 'deposit',
        subType: 'その他貯金',
        boxId: box.id,
        boxName: box.name,
        tags: customDepTags.slice(),
        oshiId: oshiId,
        oshiName: getOshiNameById(oshiId),
        amount: amt,
        title: memo,
        date: getTodayStr()
      });
      saveBankState(st);
      renderBankMainPage();
      playCoinDropAnimation(amt, box.saved, box.target);
    });

    // コインリスト編集UI
    let editingCoins = state.coins.map(c => ({ ...c }));

    function renderCoinEditRows() {
      const wrap = document.getElementById('coin-edit-list');
      wrap.innerHTML = editingCoins.map((c, idx) => `
        <div style="border:1px solid var(--theme-border); border-radius:12px; padding:8px; background:#fff;">
          <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
            <input type="text" class="prof-inline-input coin-inp-label" data-idx="${idx}" style="flex:1;" placeholder="ルール名" value="${c.label}">
            <input type="number" class="prof-inline-input coin-inp-amt" data-idx="${idx}" style="width:76px;" placeholder="金額" value="${c.amount}">
            <span style="font-size:11px;">円</span>
            <button type="button" class="btn-del-coin-slot" data-idx="${idx}" style="border:none; background:transparent; color:#d9534f; font-weight:900; cursor:pointer;">×</button>
          </div>
          <div style="display:flex; align-items:center; gap:6px; font-size:10px;">
            <span style="color:var(--text-sub);">紐づけ推し:</span>
            <select class="prof-inline-input coin-inp-oshi" data-idx="${idx}" style="flex:1; font-size:10px;">
              <option value="">貯金箱の設定に合わせる</option>
              ${oshis.map(o => `<option value="${o.id}" ${c.oshiId === o.id ? 'selected' : ''}>${o.name}</option>`).join('')}
            </select>
          </div>
        </div>
      `).join('');

      wrap.querySelectorAll('.coin-inp-label').forEach(el => {
        el.addEventListener('input', () => { editingCoins[el.dataset.idx].label = el.value; });
      });
      wrap.querySelectorAll('.coin-inp-amt').forEach(el => {
        el.addEventListener('input', () => { editingCoins[el.dataset.idx].amount = Number(el.value) || 0; });
      });
      wrap.querySelectorAll('.coin-inp-oshi').forEach(el => {
        el.addEventListener('change', () => { editingCoins[el.dataset.idx].oshiId = el.value; });
      });
      wrap.querySelectorAll('.btn-del-coin-slot').forEach(el => {
        el.addEventListener('click', () => {
          editingCoins.splice(Number(el.dataset.idx), 1);
          renderCoinEditRows();
        });
      });
    }
    renderCoinEditRows();

    document.getElementById('btn-add-coin-slot').addEventListener('click', () => {
      if (editingCoins.length >= 6) { alert('ワンタップコインは最大6個まで登録できます'); return; }
      editingCoins.push({ id: 'c_' + Date.now(), amount: 100, label: 'マイルール', oshiId: '' });
      renderCoinEditRows();
    });

    const importBtn = document.getElementById('btn-import-tag-rules');
    if (importBtn) {
      importBtn.addEventListener('click', () => {
        document.getElementById('tag-rule-picker-box').classList.toggle('hidden');
      });
      page.querySelectorAll('.btn-pick-rule').forEach(btn => {
        btn.addEventListener('click', () => {
          if (editingCoins.length >= 6) { alert('ワンタップコインは最大6個までです'); return; }
          const r = ruleSuggestions[Number(btn.dataset.idx)];
          const numMatch = r.text.match(/(\d+)/);
          const amt = numMatch ? Number(numMatch[1]) : 100;
          editingCoins.push({ id: 'c_' + Date.now(), amount: amt, label: r.text, oshiId: '' });
          renderCoinEditRows();
        });
      });
    }

    document.getElementById('btn-save-coins').addEventListener('click', () => {
      const st = loadBankState();
      st.coins = editingCoins.filter(c => c.label.trim() && c.amount > 0);
      saveBankState(st);
      renderBankMainPage();
    });
  }

  // =========================================================
  // 3. 「＋出費」記録ページ（貯金箱からの引き落とし対応）
  // =========================================================
  function openExpensePage() {
    const page = document.getElementById('view-bank');
    const state = loadBankState();
    let selectedTags = [];

    page.innerHTML = `
      <div class="bank-container">
        <div class="bank-header">
          <button type="button" id="btn-back-bank-main" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
          <div class="bank-header-title">推し活の出費を記録</div>
        </div>

        <div class="prof-box" style="display:flex; flex-direction:column; gap:10px;">
          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">金額（円）</div>
            <input type="number" id="exp-amount" class="prof-inline-input" style="width:100%; font-size:16px;" placeholder="例：3500">
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">貯金箱から使う（任意・達成途中でも可）</div>
            <select id="exp-use-box" class="prof-inline-input" style="width:100%;">
              <option value="">貯金箱からは使わない（通常の出費）</option>
              ${state.boxes.map(b => `<option value="${b.id}">${b.name}（残高 ${formatYen(b.saved)}）から使う</option>`).join('')}
            </select>
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">カテゴリー</div>
            <select id="exp-category" class="prof-inline-input" style="width:100%;">
              ${EXPENSE_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
            </select>
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:4px;">タグ（複数選択OK・任意）</div>
            <div id="exp-tag-selector"></div>
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">メモ・内訳</div>
            <input type="text" id="exp-memo" class="prof-inline-input" style="width:100%;" placeholder="例：アクスタ2個、ツアー大阪公演">
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">日付</div>
            <input type="date" id="exp-date" class="prof-inline-input" style="width:100%;" value="${getTodayStr()}">
          </div>

          <div style="display:flex; gap:8px; margin-top:6px;">
            <button type="button" id="btn-cancel-exp" class="btn-secondary" style="flex:1;">キャンセル</button>
            <button type="button" id="btn-save-exp" class="btn-primary" style="flex:1.5;">記録する</button>
          </div>
        </div>
      </div>
    `;

    const expTagEl = document.getElementById('exp-tag-selector');
    if (typeof renderTagSelector === 'function') {
      renderTagSelector(expTagEl, selectedTags, (nextTags) => {
        selectedTags = nextTags;
      });
    }

    document.getElementById('btn-back-bank-main').addEventListener('click', () => renderBankMainPage());
    document.getElementById('btn-cancel-exp').addEventListener('click', () => renderBankMainPage());

    document.getElementById('btn-save-exp').addEventListener('click', () => {
      const amt = Number(document.getElementById('exp-amount').value);
      if (!amt || amt <= 0) { alert('金額を入力してください！'); return; }

      const useBoxId = document.getElementById('exp-use-box').value;
      const cat = document.getElementById('exp-category').value;
      const oshiId = selectedTags[0] || '';
      const memo = document.getElementById('exp-memo').value.trim();
      const date = document.getElementById('exp-date').value || getTodayStr();

      const st = loadBankState();
      let usedBoxName = '';
      if (useBoxId) {
        const box = st.boxes.find(b => b.id === useBoxId);
        if (box) {
          box.saved = Math.max(0, box.saved - amt);
          usedBoxName = box.name;
        }
      }

      st.records.unshift({
        id: 'rec_' + Date.now(),
        type: 'expense',
        subType: useBoxId ? '貯金達成・使用' : cat,
        category: cat,
        boxId: useBoxId,
        boxName: usedBoxName,
        tags: selectedTags.slice(),
        oshiId: oshiId,
        oshiName: getOshiNameById(oshiId),
        amount: amt,
        title: memo || (usedBoxName ? `${usedBoxName} を使用` : cat),
        date: date
      });

      saveBankState(st);
      renderBankMainPage();
    });
  }

  // =========================================================
  // 4. 貯金箱の目標作成・編集ページ
  // =========================================================
  function openGoalEditPage(editBoxId) {
    const page = document.getElementById('view-bank');
    const state = loadBankState();
    const targetBox = editBoxId ? state.boxes.find(b => b.id === editBoxId) : null;
    let selectedTags = typeof normalizeTags === 'function'
      ? normalizeTags(targetBox)
      : (targetBox && targetBox.oshiId ? [targetBox.oshiId] : []);

    page.innerHTML = `
      <div class="bank-container">
        <div class="bank-header">
          <button type="button" id="btn-back-bank-main" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
          <div class="bank-header-title">${targetBox ? '貯金目標の編集' : '新しい貯金箱をつくる'}</div>
        </div>

        <div class="prof-box" style="display:flex; flex-direction:column; gap:10px;">
          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">貯金箱の名前（目標）</div>
            <input type="text" id="goal-name" class="prof-inline-input" style="width:100%;" placeholder="例：夏の全国ツアー遠征費" value="${targetBox ? targetBox.name : ''}">
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:3px;">目標金額（円）</div>
            <input type="number" id="goal-target" class="prof-inline-input" style="width:100%;" placeholder="例：30000" value="${targetBox ? targetBox.target : 30000}">
          </div>

          <div>
            <div style="font-size:11px; font-weight:800; color:var(--theme-main); margin-bottom:4px;">タグ（複数選択OK・任意）</div>
            <div id="goal-tag-selector"></div>
          </div>

          <button type="button" id="btn-save-goal" class="btn-primary" style="width:100%; margin-top:4px;">保存する</button>
          ${targetBox && state.boxes.length > 1 ? `<button type="button" id="btn-del-goal" class="btn-danger" style="width:100%; padding:8px; font-size:12px;">この貯金箱を削除する</button>` : ''}
        </div>
      </div>
    `;

    const goalTagEl = document.getElementById('goal-tag-selector');
    if (typeof renderTagSelector === 'function') {
      renderTagSelector(goalTagEl, selectedTags, (nextTags) => {
        selectedTags = nextTags;
      });
    }

    document.getElementById('btn-back-bank-main').addEventListener('click', () => renderBankMainPage());

    document.getElementById('btn-save-goal').addEventListener('click', () => {
      const name = document.getElementById('goal-name').value.trim();
      const target = Number(document.getElementById('goal-target').value);
      const oshiId = selectedTags[0] || '';
      if (!name) { alert('貯金箱の名前を入力してください'); return; }
      if (!target || target <= 0) { alert('目標金額を入力してください'); return; }

      const st = loadBankState();
      if (targetBox) {
        const b = st.boxes.find(item => item.id === targetBox.id);
        if (b) {
          b.name = name;
          b.target = target;
          b.tags = selectedTags.slice();
          b.oshiId = oshiId;
        }
      } else {
        st.boxes.push({
          id: 'box_' + Date.now(),
          name,
          target,
          saved: 0,
          tags: selectedTags.slice(),
          oshiId
        });
        currentBoxIndex = st.boxes.length - 1;
      }
      saveBankState(st);
      renderBankMainPage();
    });

    const delBtn = document.getElementById('btn-del-goal');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (!confirm('この貯金箱を削除しますか？')) return;
        const st = loadBankState();
        st.boxes = st.boxes.filter(b => b.id !== targetBox.id);
        currentBoxIndex = 0;
        saveBankState(st);
        renderBankMainPage();
      });
    }
  }

  // =========================================================
  // 5. 分析レポートページ（今月・年間・推し別・カテゴリー別）
  // =========================================================
  function openReportPage() {
    const page = document.getElementById('view-bank');
    const state = loadBankState();
    let mode = 'month'; // 'month' | 'year'

    function renderReportContent() {
      const now = new Date();
      const ymPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const yPrefix = `${now.getFullYear()}`;

      const filtered = state.records.filter(r =>
        mode === 'month' ? r.date.startsWith(ymPrefix) : r.date.startsWith(yPrefix)
      );

      let totalDep = 0;
      let totalExp = 0;
      const oshiMap = {};
      const catMap = {};

      filtered.forEach(r => {
        const amt = Number(r.amount) || 0;
        const oName = r.oshiName || getOshiNameById(r.oshiId) || '指定なし（全体）';
        if (!oshiMap[oName]) oshiMap[oName] = { dep: 0, exp: 0 };

        if (r.type === 'deposit') {
          totalDep += amt;
          oshiMap[oName].dep += amt;
        } else {
          totalExp += amt;
          oshiMap[oName].exp += amt;
          const cName = r.category || r.subType || 'その他';
          catMap[cName] = (catMap[cName] || 0) + amt;
        }
      });

      const maxBal = Math.max(totalDep, totalExp, 1);

      page.innerHTML = `
        <div class="bank-container">
          <div class="bank-header">
            <button type="button" id="btn-back-bank-main" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
            <div class="bank-header-title">レポート</div>
          </div>

          <div style="display:flex; justify-content:center; gap:8px; margin-bottom:14px;">
            <button type="button" id="rep-tab-month" class="pill-btn ${mode === 'month' ? 'active' : ''}" style="${mode === 'month' ? 'background:var(--theme-main); color:#fff;' : ''}">今月（${now.getMonth() + 1}月）</button>
            <button type="button" id="rep-tab-year" class="pill-btn ${mode === 'year' ? 'active' : ''}" style="${mode === 'year' ? 'background:var(--theme-main); color:#fff;' : ''}">年間（${now.getFullYear()}年）</button>
          </div>

          <!-- 貯金と出費のバランス -->
          <div class="prof-box" style="margin-bottom:12px;">
            <div style="font-size:13px; font-weight:900; color:var(--text-main); margin-bottom:10px;">貯金と出費のバランス</div>
            <div style="margin-bottom:10px;">
              <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:800;">
                <span>貯めたお金（＋）</span>
                <span style="color:var(--theme-main);">${formatYen(totalDep)}</span>
              </div>
              <div class="bank-bar-track"><div class="bank-bar-fill" style="width:${Math.round((totalDep / maxBal) * 100)}%;"></div></div>
            </div>
            <div>
              <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:800;">
                <span>使ったお金（−）</span>
                <span style="color:#d9534f;">${formatYen(totalExp)}</span>
              </div>
              <div class="bank-bar-track"><div class="bank-bar-fill" style="width:${Math.round((totalExp / maxBal) * 100)}%; background:#d9534f;"></div></div>
            </div>
          </div>

          <!-- 推し・タグ別の記録 -->
          <div class="prof-box" style="margin-bottom:12px;">
            <div style="font-size:13px; font-weight:900; color:var(--text-main); margin-bottom:10px;">推し・タグ別の記録</div>
            ${Object.keys(oshiMap).length === 0 ? `<div style="text-align:center; font-size:11px; color:var(--text-sub); padding:10px 0;">対象期間の記録がありません</div>` : Object.entries(oshiMap).map(([name, val]) => {
              const sum = val.dep + val.exp || 1;
              return `
                <div style="margin-bottom:10px;">
                  <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:800;">
                    <span>${name}</span>
                    <span style="color:var(--text-sub);">出費 <strong style="color:#d9534f;">${formatYen(val.exp)}</strong> / 貯金 <strong style="color:var(--theme-main);">${formatYen(val.dep)}</strong></span>
                  </div>
                  <div class="bank-bar-track"><div class="bank-bar-fill" style="width:${Math.round((val.dep / sum) * 100)}%;"></div></div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- カテゴリー別の出費内訳 -->
          <div class="prof-box" style="margin-bottom:0;">
            <div style="font-size:13px; font-weight:900; color:var(--text-main); margin-bottom:10px;">カテゴリー別の出費内訳</div>
            ${Object.keys(catMap).length === 0 ? `<div style="text-align:center; font-size:11px; color:var(--text-sub); padding:10px 0;">該当する出費記録はありません</div>` : Object.entries(catMap).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => `
              <div style="margin-bottom:10px;">
                <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:800;">
                  <span>${cat}</span>
                  <span style="color:#d9534f;">${formatYen(amt)}</span>
                </div>
                <div class="bank-bar-track"><div class="bank-bar-fill" style="width:${Math.round((amt / Math.max(totalExp, 1)) * 100)}%; background:#d9534f;"></div></div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      document.getElementById('btn-back-bank-main').addEventListener('click', () => renderBankMainPage());
      document.getElementById('rep-tab-month').addEventListener('click', () => { mode = 'month'; renderReportContent(); });
      document.getElementById('rep-tab-year').addEventListener('click', () => { mode = 'year'; renderReportContent(); });
    }

    renderReportContent();
  }

  // =========================================================
  // 6. きろく履歴一覧ページ（検索・絞り込み・削除付き）
  // =========================================================
  function openHistoryListPage() {
    const page = document.getElementById('view-bank');
    let keyword = '';
    let typeFilter = 'all'; // 'all' | 'deposit' | 'expense'

    function renderList() {
      const state = loadBankState();
      const filtered = state.records.filter(r => {
        if (typeFilter !== 'all' && r.type !== typeFilter) return false;
        if (keyword) {
          const tagNames = (typeof normalizeTags === 'function' ? normalizeTags(r) : (r.oshiId ? [r.oshiId] : []))
            .map(tid => (typeof getTagNameById === 'function' ? getTagNameById(tid) : getOshiNameById(tid)))
            .filter(Boolean)
            .join(' ');
          const hay = `${r.title} ${r.boxName} ${r.oshiName} ${tagNames} ${r.subType} ${r.date}`.toLowerCase();
          if (!hay.includes(keyword.toLowerCase())) return false;
        }
        return true;
      });

      page.innerHTML = `
        <div class="bank-container">
          <div class="bank-header">
            <button type="button" id="btn-back-bank-main" class="pill-btn" style="position:absolute; left:0; font-size:11px; padding:4px 10px;">← もどる</button>
            <div class="bank-header-title">きろく履歴</div>
          </div>

          <div style="display:flex; gap:6px; margin-bottom:10px;">
            <input type="text" id="hist-search-inp" class="prof-inline-input" style="flex:1; background:#fff; border-radius:99px; padding:6px 12px;" placeholder="キーワード・推し名で検索" value="${keyword}">
          </div>

          <div style="display:flex; gap:6px; margin-bottom:10px;">
            <button type="button" class="pill-btn hist-f-btn" data-f="all" style="${typeFilter === 'all' ? 'background:var(--theme-main); color:#fff;' : ''}">すべて</button>
            <button type="button" class="pill-btn hist-f-btn" data-f="deposit" style="${typeFilter === 'deposit' ? 'background:var(--theme-main); color:#fff;' : ''}">貯金のみ（＋）</button>
            <button type="button" class="pill-btn hist-f-btn" data-f="expense" style="${typeFilter === 'expense' ? 'background:var(--theme-main); color:#fff;' : ''}">出費のみ（−）</button>
          </div>

          <div class="bank-history-card">
            ${filtered.length === 0 ? `<div style="text-align:center; padding:20px 0; font-size:11px; color:var(--text-sub);">該当する履歴がありません</div>` : filtered.map(rec => renderRecordRowHtml(rec, true)).join('')}
          </div>
        </div>
      `;

      document.getElementById('btn-back-bank-main').addEventListener('click', () => renderBankMainPage());
      document.getElementById('hist-search-inp').addEventListener('input', (e) => {
        keyword = e.target.value;
        renderList();
      });
      page.querySelectorAll('.hist-f-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          typeFilter = btn.dataset.f;
          renderList();
        });
      });

      page.querySelectorAll('.btn-del-bank-rec').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!confirm('この履歴を削除しますか？')) return;
          const st = loadBankState();
          st.records = st.records.filter(r => r.id !== btn.dataset.id);
          saveBankState(st);
          renderList();
        });
      });
    }

    renderList();
  }

  // 初期表示＆ナビ切り替え時に描画
  document.addEventListener('DOMContentLoaded', () => {
    renderBankMainPage();
    document.querySelectorAll('.nav-item[data-target="view-bank"]').forEach(nav => {
      nav.addEventListener('click', () => renderBankMainPage());
    });
  });
})();