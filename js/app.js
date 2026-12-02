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

// 登録されている推しからランダムでテーマカラーを適用する
function initRandomOshiTheme() {
  // storage.js が読み込まれていれば推しリストを取得
  if (typeof getOshiList === 'function') {
    const oshiList = getOshiList();
    // テーマカラーが設定されている推しだけを抽出
    const coloredOshis = oshiList.filter(oshi => oshi.color);
    
    if (coloredOshis.length > 0) {
      const randomIndex = Math.floor(Math.random() * coloredOshis.length);
      applyThemeColor(coloredOshis[randomIndex].color);
    }
  }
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