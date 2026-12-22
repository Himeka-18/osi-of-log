const STORAGE_KEY = 'oshilog_app_data_v1';

// 初期データ構造
const defaultAppData = {
  oshis: [],        // 推しリスト { id, name, group, color, startDate, birthday, anniversary, memo }
  tags: [],         // 共通タグ・定型文
  plans: [],        // カウントダウン・予定
  bank: {
    boxes: [],      // 貯金箱・目標
    records: []     // 貯金・出費履歴
  },
  logs: [],         // ライブ・思い出ログ
  homeCustom: {}    // ホーム画面カスタム設定
};

// 全データを読み込む
function loadAppData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return JSON.parse(JSON.stringify(defaultAppData));
  try {
    const parsed = JSON.parse(raw);
    return { ...JSON.parse(JSON.stringify(defaultAppData)), ...parsed };
  } catch (e) {
    console.error('データ読み込みエラー:', e);
    return JSON.parse(JSON.stringify(defaultAppData));
  }
}

// 全データを保存する
function saveAppData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// --- 推しデータ専用の便利関数 ---
function getOshiList() {
  return loadAppData().oshis || [];
}

function saveOshi(oshiObj) {
  const data = loadAppData();
  const index = data.oshis.findIndex(o => o.id === oshiObj.id);
  if (index >= 0) {
    data.oshis[index] = oshiObj; // 更新
  } else {
    oshiObj.id = 'oshi_' + Date.now();
    data.oshis.push(oshiObj);    // 新規追加
  }
  saveAppData(data);
  return oshiObj;
}

function deleteOshi(id) {
  const data = loadAppData();
  data.oshis = data.oshis.filter(o => o.id !== id);
  saveAppData(data);
}

// --- バックアップ・復元・初期化 ---
function exportBackupJSON() {
  const data = loadAppData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `oshilog_backup_${today}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importBackupJSON(file, callback) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      if (imported && typeof imported === 'object') {
        saveAppData({ ...JSON.parse(JSON.stringify(defaultAppData)), ...imported });
        callback(true);
      } else {
        callback(false);
      }
    } catch (err) {
      callback(false);
    }
  };
  reader.readAsText(file);
}

function resetAllAppData() {
  localStorage.removeItem(STORAGE_KEY);
}