// 1つのカラーコード（例: #de6e89）から薄い背景色や枠線色を自動生成して適用する関数
function applyThemeColor(hexColor) {
  if (!hexColor) return; // 色指定がなければ初期のブラウンのまま

  const root = document.documentElement;
  root.style.setProperty('--theme-main', hexColor);
  root.style.setProperty('--text-accent', hexColor);
  // 透明度（HEXの末尾2桁）を使って薄い背景・枠線・影を自動生成
  root.style.setProperty('--theme-light', `${hexColor}26`);  // 約15%の薄さ
  root.style.setProperty('--theme-border', `${hexColor}4d`); // 約30%の薄さ
  root.style.setProperty('--theme-shadow', `${hexColor}59`); // 約35%の影
  root.style.setProperty('--bg-app', `${hexColor}0a`);       // ごく薄い背景色
}

// ホーム表示選択がONの推しからランダムでテーマカラーを適用する
function initRandomOshiTheme() {
  const root = document.documentElement;
  if (typeof getOshiList === 'function') {
    const oshiList = getOshiList();
    // 「ホーム表示選択」がON（showOnHome !== false）かつカラーが設定されている推しを抽出
    const homeOshis = oshiList.filter(oshi => oshi.showOnHome !== false && oshi.color);

    if (homeOshis.length > 0) {
      const randomIndex = Math.floor(Math.random() * homeOshis.length);
      applyThemeColor(homeOshis[randomIndex].color);
      return;
    }
  }

  // 該当が0人の場合は初期のブラウンに戻す
  root.style.setProperty('--bg-outer', '#f2efed');
  root.style.setProperty('--bg-app', '#fcfaf8');
  root.style.setProperty('--theme-main', '#8c6d5e');
  root.style.setProperty('--theme-light', '#efe8e4');
  root.style.setProperty('--theme-border', '#dfd5cf');
  root.style.setProperty('--theme-shadow', 'rgba(140, 109, 94, 0.35)');
  root.style.setProperty('--text-accent', '#6e5041');
}

document.addEventListener('DOMContentLoaded', () => {
  // Lucideアイコンの初期化
  lucide.createIcons();

  // 起動時にランダム推しカラーを適用（未登録ならブラウンのまま）
  initRandomOshiTheme();

  // 下部ナビゲーションのタブ切り替え処理
  const navItems = document.querySelectorAll('.nav-item');
  const viewSections = document.querySelectorAll('.view-section');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetId = item.getAttribute('data-target');

      navItems.forEach(nav => nav.classList.remove('active'));
      viewSections.forEach(sec => sec.classList.remove('active'));

      item.classList.add('active');
      const targetSection = document.getElementById(`view-${targetId}`);
      if (targetSection) {
        targetSection.classList.add('active');
      }
    });
  });
});