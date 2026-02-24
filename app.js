/* ========================================
   ニーチェの超人 - App.js Ver.0.3
   Firebase Auth + Firestore Edition
   ======================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-analytics.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/12.9.0/firebase-firestore.js";

// ── Firebase Init ──
const firebaseConfig = {
  apiKey: "AIzaSyDx1NArLLXRxUOoTl2uQCTMXbDM6EDNBjs",
  authDomain: "nietzsche-bb838.firebaseapp.com",
  projectId: "nietzsche-bb838",
  storageBucket: "nietzsche-bb838.firebasestorage.app",
  messagingSenderId: "125868470713",
  appId: "1:125868470713:web:a7bbd18377952033a30668",
  measurementId: "G-P5D0Y6QLHG",
};
const fbApp = initializeApp(firebaseConfig);
getAnalytics(fbApp);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);

// ── Game Constants ──
const STATS = ['身体', '器用', '精神', '知力', '魅力'];
const BELIEFS = ['快楽', '進化', '復讐', '感情'];
const DEPARTMENTS = ['観', '解', '起', '得', 'フリー'];
const ALL_SINGS = ['魔法', '妖力', '科学', '魂', '神秘', '気'];
const GENDERS = ['男性', '女性', 'その他'];
const SKILL_MAX = 12;
const SKILL_INIT = 2;
const MERIT = { STAT: 1, ND: 15, SING: 20 };
const SKILL_MAP = {
  身体: ['格闘', '射撃', '回避', '追跡', '新体操'],
  器用: ['応急処置', '機械', '操縦', '芸術', '手際'],
  精神: ['幸運', '直感', '特異性', '気', '魂'],
  知力: ['生物', '歴史', '世間', '科学', '情報収集'],
  魅力: ['説得', '演技', '神秘', '妖力', '魔力'],
};
const STAT_ICON = { 身体: '💪', 器用: '🎯', 精神: '🧠', 知力: '📚', 魅力: '✨' };

// ── App State ──
let currentUser = null;
let editingChar = null;
let editingId = null;
let currentDetailId = null;

// ── Auth State Listener ──
onAuthStateChanged(auth, (user) => {
  currentUser = user;
  updateNavAuth();
});

function updateNavAuth() {
  document.querySelectorAll('.auth-only').forEach(el => el.classList.toggle('hidden', !currentUser));
  document.querySelectorAll('.guest-only').forEach(el => el.classList.toggle('hidden', !!currentUser));
  if (currentUser) {
    const el = document.getElementById('nav-user-email');
    if (el) el.textContent = '👤 ' + (currentUser.email.split('@')[0] || currentUser.email);
  }
}

// ── Auth Modal ──
function showAuthModal(tab = 'login') {
  document.getElementById('auth-modal').classList.remove('hidden');
  switchAuthTab(tab);
}
function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
  clearAuthErrors();
}
function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('form-login').classList.toggle('hidden', !isLogin);
  document.getElementById('form-register').classList.toggle('hidden', isLogin);
  document.getElementById('tab-login').classList.toggle('active', isLogin);
  document.getElementById('tab-register').classList.toggle('active', !isLogin);
}
function clearAuthErrors() {
  ['login-error', 'register-error'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.textContent = ''; el.classList.add('hidden'); }
  });
}
function showAuthError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.classList.remove('hidden'); }
}

// Firebase Auth error messages
function authErrMsg(code) {
  const m = {
    'auth/user-not-found': 'このメールアドレスは登録されていません。',
    'auth/wrong-password': 'パスワードが間違っています。',
    'auth/invalid-credential': 'メールアドレスまたはパスワードが間違っています。',
    'auth/email-already-in-use': 'このメールアドレスは既に使用されています。',
    'auth/weak-password': 'パスワードは6文字以上にしてください。',
    'auth/invalid-email': 'メールアドレスの形式が正しくありません。',
    'auth/too-many-requests': '試行回数が多すぎます。しばらくしてから再試行してください。',
  };
  return m[code] || 'エラーが発生しました。もう一度お試しください。';
}

async function handleLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-password').value;
  if (!email || !pass) { showAuthError('login-error', 'メールアドレスとパスワードを入力してください。'); return; }
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    closeAuthModal();
    showToast('ログインしました！', 'success');
    navigate('my-list');
  } catch (e) { showAuthError('login-error', authErrMsg(e.code)); }
}

async function handleRegister() {
  const email = document.getElementById('register-email').value.trim();
  const pass = document.getElementById('register-password').value;
  if (!email || !pass) { showAuthError('register-error', 'メールアドレスとパスワードを入力してください。'); return; }
  try {
    await createUserWithEmailAndPassword(auth, email, pass);
    closeAuthModal();
    showToast('アカウントを作成しました！', 'success');
    navigate('my-list');
  } catch (e) { showAuthError('register-error', authErrMsg(e.code)); }
}

async function handlePasswordReset() {
  const email = document.getElementById('login-email').value.trim();
  if (!email) { showAuthError('login-error', 'メールアドレスを入力してから送信してください。'); return; }
  try {
    await sendPasswordResetEmail(auth, email);
    showToast('パスワードリセットメールを送信しました。', 'success');
  } catch (e) { showAuthError('login-error', authErrMsg(e.code)); }
}

async function handleLogout() {
  await fbSignOut(auth);
  showToast('ログアウトしました。', 'info');
  navigate('home');
}

// ── Navigation ──
function navigate(page, data = null) {
  if ((page === 'my-list' || page === 'create') && !currentUser) {
    showToast('この機能はログインが必要です。', 'error');
    showAuthModal();
    return;
  }
  document.querySelectorAll('.nav-link').forEach(el => {
    el.classList.toggle('active', el.dataset.nav === page);
  });
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');
  switch (page) {
    case 'public-list': renderPublicList(); break;
    case 'my-list': renderMyList(); break;
    case 'create': initCreate(data); break;
    case 'detail': renderDetail(data); break;
  }
  window.scrollTo(0, 0);
}

// ── DOM Ready ──
document.addEventListener('DOMContentLoaded', () => {
  // Nav links
  document.querySelectorAll('[data-nav]').forEach(el =>
    el.addEventListener('click', () => navigate(el.dataset.nav))
  );
  document.getElementById('nav-home').addEventListener('click', () => navigate('home'));

  // Nav auth buttons
  document.getElementById('nav-login-btn').addEventListener('click', () => showAuthModal());
  document.getElementById('nav-logout-btn').addEventListener('click', handleLogout);

  // Hero create button
  document.getElementById('hero-create-btn').addEventListener('click', () => {
    if (currentUser) navigate('create');
    else { showToast('キャラクター作成にはログインが必要です。', 'error'); showAuthModal(); }
  });

  // Auth modal tabs
  document.getElementById('tab-login').addEventListener('click', () => switchAuthTab('login'));
  document.getElementById('tab-register').addEventListener('click', () => switchAuthTab('register'));

  // Auth form buttons
  document.getElementById('btn-login').addEventListener('click', handleLogin);
  document.getElementById('btn-register').addEventListener('click', handleRegister);
  document.getElementById('btn-reset').addEventListener('click', handlePasswordReset);
  document.getElementById('auth-close-btn').addEventListener('click', closeAuthModal);
  document.getElementById('auth-modal').addEventListener('click', e => {
    if (e.target === document.getElementById('auth-modal')) closeAuthModal();
  });

  // Nav scroll
  const nav = document.querySelector('.nav');
  window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 20));
});

// ── Firestore ──
async function fetchAllChars() {
  const snap = await getDocs(collection(db, 'characters'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
async function fetchMyChars() {
  if (!currentUser) return [];
  const q = query(collection(db, 'characters'), where('uid', '==', currentUser.uid));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
async function fetchChar(id) {
  const snap = await getDoc(doc(db, 'characters', id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
async function saveToFirestore(data, id = null) {
  if (!currentUser) throw new Error('Not logged in');
  data.uid = currentUser.uid;
  data.updatedAt = new Date().toISOString();
  if (id) {
    await updateDoc(doc(db, 'characters', id), data);
    return id;
  } else {
    data.createdAt = new Date().toISOString();
    const ref = await addDoc(collection(db, 'characters'), data);
    return ref.id;
  }
}
async function deleteFromFirestore(id) {
  await deleteDoc(doc(db, 'characters', id));
}

// ── n度判定 ──
function calcND(char) {
  const total = Object.values(char.stats).reduce((a, b) => a + b, 0);
  const sc = (char.singularities || []).length;
  if (total >= 35 || sc >= 2) return '超人';
  if (total >= 25 || sc >= 1) return '才人';
  return '常人';
}
function ndBadge(nd) {
  return { 常人: 'badge-joujin', 才人: 'badge-saijin', 超人: 'badge-choujin' }[nd] || 'badge-joujin';
}

// ── Default Character ──
function newChar() {
  const stats = {};
  STATS.forEach(s => stats[s] = 2);
  const skills = {};
  Object.values(SKILL_MAP).flat().forEach(sk => skills[sk] = SKILL_INIT);
  return {
    name: '', belief: '快楽', department: '観', age: '', occupation: '',
    gender: '', singularities: [], memo: '', meritPoints: 0,
    hp: 10, tp: 10, scenarios: [], stats, skills,
  };
}

// ── Skill Budget ──
function budgetUsed(char, stat) {
  return SKILL_MAP[stat].reduce((s, sk) => {
    const extra = (char.skills[sk] || SKILL_INIT) - SKILL_INIT;
    return s + Math.max(0, extra);
  }, 0);
}

// ── Loading Helper ──
function setLoading(containerId) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = '<div class="loading-container"><div class="loading-spinner"></div><div class="loading-text">読み込み中...</div></div>';
}

// ── Public List ──
async function renderPublicList() {
  setLoading('public-list-content');
  try {
    const chars = await fetchAllChars();
    chars.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    const el = document.getElementById('public-list-content');
    el.innerHTML = `
      <div class="list-header">
        <h2>📜 公開キャラクター一覧（${chars.length}体）</h2>
        <span class="readonly-notice">👁 閲覧モード</span>
      </div>
      ${chars.length === 0
        ? `<div class="empty-state"><div class="empty-state-icon">⚔️</div><h3>まだキャラクターがいません</h3><p>ログインして最初のキャラクターを作成しましょう。</p></div>`
        : `<div class="character-grid">${chars.map(c => charCard(c, false)).join('')}</div>`
      }
    `;
  } catch (e) {
    document.getElementById('public-list-content').innerHTML =
      `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>読み込みエラー</h3><p>${e.message}</p></div>`;
  }
}

// ── My List ──
async function renderMyList() {
  setLoading('my-list-content');
  try {
    const chars = await fetchMyChars();
    chars.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    const el = document.getElementById('my-list-content');
    el.innerHTML = `
      <div class="list-header">
        <h2>⚔️ マイキャラクター（${chars.length}体）</h2>
        <button class="btn btn-primary" onclick="window.navigate('create')">✦ 新規作成</button>
      </div>
      ${chars.length === 0
        ? `<div class="empty-state"><div class="empty-state-icon">⚔️</div><h3>まだキャラクターがいません</h3><p>「新規作成」から最初のキャラクターを作りましょう。</p><button class="btn btn-primary btn-lg" onclick="window.navigate('create')">✦ 新規作成</button></div>`
        : `<div class="character-grid">${chars.map(c => charCard(c, true)).join('')}</div>`
      }
    `;
  } catch (e) {
    document.getElementById('my-list-content').innerHTML =
      `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>読み込みエラー</h3><p>${e.message}</p></div>`;
  }
}

// ── Character Card ──
function charCard(char, isOwner) {
  const nd = calcND(char);
  const sings = char.singularities || [];
  return `
    <div class="character-card" onclick="window.navigate('detail','${char.id}')">
      <div class="card-header">
        <div class="card-name">${esc(char.name) || '名無し'}</div>
        <span class="card-badge ${ndBadge(nd)}">${nd}</span>
      </div>
      <div class="card-info">
        ${char.belief ? `<span class="card-info-item">信念：${char.belief}</span>` : ''}
        ${char.department ? `<span class="card-info-item">部署：${char.department}</span>` : ''}
        ${sings.length ? `<span class="card-info-item">✦ ${sings.join('・')}</span>` : ''}
        ${char.occupation ? `<span class="card-info-item">${esc(char.occupation)}</span>` : ''}
      </div>
      <div class="card-stats">
        ${STATS.map(s => `<div class="card-stat"><span class="card-stat-label">${s}</span><span class="card-stat-value">${char.stats[s]}</span></div>`).join('')}
        <div class="card-stat"><span class="card-stat-label">HP</span><span class="card-stat-value hp-color">${char.hp || 0}</span></div>
        <div class="card-stat"><span class="card-stat-label">TP</span><span class="card-stat-value tp-color">${char.tp || 0}</span></div>
      </div>
      ${isOwner ? `
        <div class="card-actions" onclick="event.stopPropagation()">
          <button class="btn btn-secondary btn-sm" onclick="window.navigate('create','${char.id}')">✏️ 編集</button>
          <button class="btn btn-danger btn-sm" onclick="window.confirmDelete('${char.id}')">🗑️ 削除</button>
          <button class="btn btn-secondary btn-sm" onclick="window.copyJSON('${char.id}')">📋 JSON</button>
        </div>` : ''}
    </div>`;
}

// ── Create / Edit ──
async function initCreate(charId = null) {
  editingId = charId || null;
  if (charId) {
    setLoading('create-content');
    const char = await fetchChar(charId);
    if (!char || char.uid !== currentUser?.uid) {
      showToast('このキャラクターは編集できません。', 'error');
      navigate('my-list'); return;
    }
    editingChar = char;
  } else {
    editingChar = newChar();
  }
  renderCreateForm();
}

function renderCreateForm() {
  const c = editingChar;
  const nd = calcND(c);
  const total = Object.values(c.stats).reduce((a, b) => a + b, 0);
  const sings = c.singularities || [];

  document.getElementById('create-content').innerHTML = `
    <div class="create-header">
      <h2>${editingId ? '⚔️ キャラクター編集' : '⚔️ 新規キャラクター作成'}</h2>
      <div class="flex gap-1">
        <button class="btn btn-secondary" onclick="window.navigate('my-list')">← 戻る</button>
        <button class="btn btn-primary" onclick="window.saveChar()">💾 保存</button>
      </div>
    </div>
    <div class="create-layout">

      <!-- 左: 基本情報 -->
      <div class="panel">
        <div class="panel-header"><div class="panel-header-icon">📋</div><h3>基本情報</h3></div>
        <div class="panel-body">
          <div class="form-group">
            <label class="form-label">名前</label>
            <input class="form-input" type="text" id="char-name" value="${esc(c.name)}"
              placeholder="キャラクター名" oninput="window.setField('name',this.value)">
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">年齢</label>
              <input class="form-input" type="number" value="${c.age}" placeholder="年齢"
                oninput="window.setField('age',this.value)" min="1" max="999">
            </div>
            <div class="form-group">
              <label class="form-label">性別</label>
              <select class="form-select" onchange="window.setField('gender',this.value)">
                <option value="" ${!c.gender ? 'selected' : ''}>選択...</option>
                ${GENDERS.map(g => `<option value="${g}" ${c.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">職業</label>
            <input class="form-input" type="text" value="${esc(c.occupation)}" placeholder="職業"
              oninput="window.setField('occupation',this.value)">
          </div>
          <div class="form-group">
            <label class="form-label">信念</label>
            <select class="form-select" onchange="window.setField('belief',this.value)">
              ${BELIEFS.map(b => `<option value="${b}" ${c.belief === b ? 'selected' : ''}>${b}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">部署</label>
            <select class="form-select" onchange="window.setField('department',this.value)">
              ${DEPARTMENTS.map(d => `<option value="${d}" ${c.department === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">✦ 特異性（取得：${MERIT.SING}pt消費 / 返却で還元）</label>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
              ${ALL_SINGS.map(s => {
    const owned = sings.includes(s);
    return `<button class="btn btn-sm ${owned ? 'btn-primary' : 'btn-secondary'}" onclick="window.toggleSing('${s}')">${s}</button>`;
  }).join('')}
            </div>
            <div class="form-hint">現在：${sings.length ? sings.join('・') : 'なし'}</div>
          </div>
          <div class="form-group">
            <label class="form-label">🏆 功績点</label>
            <div style="display:flex;align-items:center;gap:8px;">
              <button class="stat-btn" onclick="window.chMerit(-1)">−</button>
              <input class="form-input" type="number" id="merit-input" value="${c.meritPoints}"
                style="text-align:center;font-weight:700;" min="0"
                oninput="window.setField('meritPoints',parseInt(this.value)||0)">
              <button class="stat-btn" onclick="window.chMerit(1)">+</button>
            </div>
            <div class="form-hint">ステ+1：${MERIT.STAT}pt ／ n度昇格：${MERIT.ND}pt ／ 特異性：${MERIT.SING}pt</div>
          </div>
          <div class="form-group">
            <label class="form-label">📝 キャラクターメモ</label>
            <textarea class="form-textarea" style="min-height:120px;"
              placeholder="背景・性格・設定など..."
              oninput="window.setField('memo',this.value)">${esc(c.memo)}</textarea>
          </div>
        </div>
      </div>

      <!-- 中: ステータス + HP/TP -->
      <div class="panel">
        <div class="panel-header"><div class="panel-header-icon">⚡</div><h3>ステータス</h3></div>
        <div class="panel-body">
          <div class="stat-summary">
            <div>
              <div class="stat-summary-label">現在のn度（自動判定）</div>
              <div class="stat-summary-value valid" style="font-size:1.3rem;">${nd}</div>
            </div>
            <div style="text-align:right;">
              <div class="stat-summary-label">ステータス合計</div>
              <div class="stat-summary-value valid">${total} pt</div>
            </div>
          </div>
          <div class="form-hint" style="margin-bottom:1rem;padding:8px;background:rgba(212,168,83,0.05);border-radius:6px;line-height:1.8;">
            常人：合計24以下 かつ 特異性なし<br>才人：合計25以上 or 特異性1個<br>超人：合計35以上 or 特異性2個以上
          </div>
          ${STATS.map(s => {
    const v = c.stats[s];
    const pct = Math.min((v / 20) * 100, 100);
    const canUp = (c.meritPoints || 0) >= MERIT.STAT;
    return `
              <div class="stat-item">
                <div class="stat-name">${STAT_ICON[s]} ${s}</div>
                <div class="stat-controls">
                  <button class="stat-btn" onclick="window.chStat('${s}',-1)" ${v <= 1 ? 'disabled' : ''} title="-1（1pt還元）">−</button>
                  <div class="stat-value">${v}</div>
                  <button class="stat-btn" onclick="window.chStat('${s}',1)" ${!canUp ? 'disabled' : ''} title="+1（1pt消費）">+</button>
                </div>
                <div class="stat-bar-container">
                  <div class="stat-bar" style="width:${pct}%"></div>
                </div>
              </div>`;
  }).join('')}

          <!-- HP / TP 手動設定 -->
          <div class="hp-tp-row">
            <div class="hp-tp-item">
              <div class="hp-tp-label">❤️ HP</div>
              <div class="hp-tp-controls">
                <button class="stat-btn" onclick="window.chHP(-1)" ${c.hp <= 0 ? 'disabled' : ''}>−</button>
                <span class="hp-tp-value hp-color">${c.hp}</span>
                <button class="stat-btn" onclick="window.chHP(1)">+</button>
              </div>
              <div class="form-hint" style="margin-top:4px;">身体×5 = ${c.stats['身体'] * 5}</div>
            </div>
            <div class="hp-tp-item">
              <div class="hp-tp-label">💠 TP</div>
              <div class="hp-tp-controls">
                <button class="stat-btn" onclick="window.chTP(-1)" ${c.tp <= 0 ? 'disabled' : ''}>−</button>
                <span class="hp-tp-value tp-color">${c.tp}</span>
                <button class="stat-btn" onclick="window.chTP(1)">+</button>
              </div>
              <div class="form-hint" style="margin-top:4px;">精神×5 = ${c.stats['精神'] * 5}</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;margin-top:8px;">
            <button class="btn btn-secondary btn-sm" onclick="window.autoCalcHPTP()" style="flex:1;">
              🔄 HP/TPを自動計算に戻す
            </button>
          </div>
        </div>
      </div>

      <!-- 右: 技能 -->
      <div class="panel">
        <div class="panel-header"><div class="panel-header-icon">🎭</div><h3>技能（上限:${SKILL_MAX}固定）</h3></div>
        <div class="panel-body">
          <div class="form-hint" style="margin-bottom:1rem;padding:8px;background:rgba(212,168,83,0.05);border-radius:6px;line-height:1.8;">
            各カテゴリ振り分け可能ポイント＝対応ステータス値<br>技能の上限12・初期値2
          </div>
          ${STATS.map(s => {
    const sv = c.stats[s];
    const used = budgetUsed(c, s);
    const left = sv - used;
    return `
              <div class="skill-category">
                <div class="skill-category-header">
                  <span class="skill-category-name">${STAT_ICON[s]} ${s}系</span>
                  <span class="skill-category-stat ${left < 0 ? 'text-error' : 'text-gold'}">残${left}pt / ${sv}pt</span>
                </div>
                ${SKILL_MAP[s].map(sk => {
      const sv2 = c.skills[sk] !== undefined ? c.skills[sk] : SKILL_INIT;
      return `
                    <div class="skill-item">
                      <span class="skill-name">${sk}</span>
                      <input type="range" class="skill-range" min="${SKILL_INIT}" max="${SKILL_MAX}" value="${Math.min(sv2, SKILL_MAX)}"
                        oninput="window.chSkill('${s}','${sk}',parseInt(this.value))">
                      <input type="number" class="skill-input ${sv2 > SKILL_MAX ? 'error' : ''}"
                        value="${sv2}" min="${SKILL_INIT}" max="${SKILL_MAX}"
                        oninput="window.chSkill('${s}','${sk}',parseInt(this.value)||${SKILL_INIT})">
                      <span class="skill-max">/${SKILL_MAX}</span>
                    </div>`;
    }).join('')}
              </div>`;
  }).join('')}
        </div>
      </div>
    </div>`;
}

// ── Field Mutators ──
window.setField = (f, v) => { if (editingChar) editingChar[f] = v; };

window.chMerit = (d) => {
  if (!editingChar) return;
  const next = (editingChar.meritPoints || 0) + d;
  if (next < 0) { showToast('功績点が0未満になります。', 'error'); return; }
  editingChar.meritPoints = next;
  const el = document.getElementById('merit-input');
  if (el) el.value = next;
  renderCreateForm();
};

window.chStat = (s, d) => {
  if (!editingChar) return;
  if (d > 0) {
    if ((editingChar.meritPoints || 0) < MERIT.STAT) { showToast(`功績点が不足しています（必要:${MERIT.STAT}pt）`, 'error'); return; }
    editingChar.stats[s] += 1;
    editingChar.meritPoints -= MERIT.STAT;
  } else {
    if (editingChar.stats[s] <= 1) { showToast('ステータスは1以上必要です。', 'error'); return; }
    editingChar.stats[s] -= 1;
    editingChar.meritPoints += MERIT.STAT;
    // バジェット超過の技能を調整
    const budget = editingChar.stats[s];
    let used = budgetUsed(editingChar, s);
    if (used > budget) {
      SKILL_MAP[s].forEach(sk => {
        if (used <= budget) return;
        const over = Math.min(editingChar.skills[sk] - SKILL_INIT, used - budget);
        if (over > 0) { editingChar.skills[sk] -= over; used -= over; }
      });
    }
  }
  renderCreateForm();
};

window.chHP = (d) => {
  if (!editingChar) return;
  const next = (editingChar.hp || 0) + d;
  if (next < 0) return;
  editingChar.hp = next;
  renderCreateForm();
};

window.chTP = (d) => {
  if (!editingChar) return;
  const next = (editingChar.tp || 0) + d;
  if (next < 0) return;
  editingChar.tp = next;
  renderCreateForm();
};

window.autoCalcHPTP = () => {
  if (!editingChar) return;
  editingChar.hp = editingChar.stats['身体'] * 5;
  editingChar.tp = editingChar.stats['精神'] * 5;
  renderCreateForm();
  showToast('HP/TPを自動計算値に設定しました。', 'info');
};

window.toggleSing = (s) => {
  if (!editingChar) return;
  if (!editingChar.singularities) editingChar.singularities = [];
  const idx = editingChar.singularities.indexOf(s);
  if (idx >= 0) {
    editingChar.singularities.splice(idx, 1);
    editingChar.meritPoints = (editingChar.meritPoints || 0) + MERIT.SING;
    showToast(`「${s}」を削除し、${MERIT.SING}pt還元。`, 'info');
  } else {
    if ((editingChar.meritPoints || 0) < MERIT.SING) { showToast(`特異性取得には${MERIT.SING}ptが必要です。`, 'error'); return; }
    editingChar.singularities.push(s);
    editingChar.meritPoints -= MERIT.SING;
    showToast(`「${s}」を取得（${MERIT.SING}pt消費）。`, 'success');
  }
  renderCreateForm();
};

window.chSkill = (stat, sk, v) => {
  if (!editingChar) return;
  const clamped = Math.max(SKILL_INIT, Math.min(v || SKILL_INIT, SKILL_MAX));
  const old = editingChar.skills[sk] !== undefined ? editingChar.skills[sk] : SKILL_INIT;
  const diff = clamped - old;
  const budget = editingChar.stats[stat];
  const used = budgetUsed(editingChar, stat);
  if (diff > 0 && used + diff > budget) {
    const maxAdd = budget - used;
    editingChar.skills[sk] = old + (maxAdd > 0 ? maxAdd : 0);
    showToast(`${stat}系の残ポイントが不足しています。`, 'error');
  } else {
    editingChar.skills[sk] = clamped;
  }
  // UI部分更新
  document.querySelectorAll('.skill-item').forEach(item => {
    const nameEl = item.querySelector('.skill-name');
    if (nameEl && nameEl.textContent === sk) {
      const range = item.querySelector('.skill-range');
      const num = item.querySelector('.skill-input');
      const nv = editingChar.skills[sk];
      if (range && range !== document.activeElement) range.value = nv;
      if (num && num !== document.activeElement) num.value = nv;
    }
  });
  // バジェット表示更新
  document.querySelectorAll('.skill-category-header').forEach(h => {
    const nEl = h.querySelector('.skill-category-name');
    if (nEl && nEl.textContent.includes(stat)) {
      const sEl = h.querySelector('.skill-category-stat');
      const nu = budgetUsed(editingChar, stat);
      const nl = editingChar.stats[stat] - nu;
      sEl.textContent = `残${nl}pt / ${editingChar.stats[stat]}pt`;
      sEl.className = `skill-category-stat ${nl < 0 ? 'text-error' : 'text-gold'}`;
    }
  });
};

// ── Save Character ──
window.saveChar = async () => {
  const c = editingChar;
  if (!c) return;
  if (!c.name.trim()) { showToast('キャラクター名を入力してください。', 'error'); document.getElementById('char-name')?.focus(); return; }
  for (const s of STATS) {
    if (budgetUsed(c, s) > c.stats[s]) { showToast(`${s}系の技能ポイントが超過しています！`, 'error'); return; }
  }
  try {
    const id = await saveToFirestore({ ...c }, editingId);
    showToast(`「${c.name}」を保存しました！`, 'success');
    editingId = id;
    navigate('detail', id);
  } catch (e) {
    showToast('保存に失敗しました：' + e.message, 'error');
  }
};

// ── Detail ──
async function renderDetail(charId) {
  currentDetailId = charId;
  setLoading('detail-content');
  try {
    const c = await fetchChar(charId);
    if (!c) { document.getElementById('detail-content').innerHTML = `<div class="empty-state"><div class="empty-state-icon">❓</div><h3>キャラクターが見つかりません</h3><button class="btn btn-primary" onclick="window.navigate('public-list')">一覧に戻る</button></div>`; return; }
    const nd = calcND(c);
    const total = Object.values(c.stats).reduce((a, b) => a + b, 0);
    const sings = c.singularities || [];
    const isOwner = currentUser && currentUser.uid === c.uid;
    const scenarios = c.scenarios || [];
    let ndHint = nd === '常人' ? `才人昇格：${MERIT.ND}pt or 特異性取得` : nd === '才人' ? `超人昇格：${MERIT.ND}pt or 特異性2個` : '最高位到達 ✦';

    document.getElementById('detail-content').innerHTML = `
      <div class="detail-header">
        <div class="detail-title-area">
          <h2 class="detail-name">${esc(c.name) || '名無し'}</h2>
          <span class="card-badge ${ndBadge(nd)}">${nd}</span>
          ${!isOwner ? '<span class="readonly-notice">👁 閲覧のみ</span>' : ''}
        </div>
        <div class="flex gap-1">
          <button class="btn btn-secondary" onclick="window.navigate('public-list')">← 一覧</button>
          ${isOwner ? `<button class="btn btn-primary" onclick="window.navigate('create','${c.id}')">✏️ 編集</button>
          <button class="btn btn-secondary" onclick="window.copyJSON('${c.id}')">📋 JSON</button>` : ''}
        </div>
      </div>
      <div class="detail-layout">

        <div class="panel">
          <div class="panel-header"><div class="panel-header-icon">📋</div><h3>基本情報</h3></div>
          <div class="panel-body">
            <div class="detail-info-grid">
              <div class="detail-info-item"><div class="detail-info-label">n度</div><div class="detail-info-value">${nd}</div></div>
              <div class="detail-info-item"><div class="detail-info-label">信念</div><div class="detail-info-value">${c.belief || '—'}</div></div>
              <div class="detail-info-item"><div class="detail-info-label">部署</div><div class="detail-info-value">${c.department || '—'}</div></div>
              <div class="detail-info-item"><div class="detail-info-label">年齢</div><div class="detail-info-value">${c.age || '—'}</div></div>
              <div class="detail-info-item"><div class="detail-info-label">性別</div><div class="detail-info-value">${c.gender || '—'}</div></div>
              <div class="detail-info-item"><div class="detail-info-label">職業</div><div class="detail-info-value">${esc(c.occupation) || '—'}</div></div>
              <div class="detail-info-item" style="grid-column:1/-1"><div class="detail-info-label">✦ 特異性</div><div class="detail-info-value">${sings.length ? sings.join('・') : 'なし'}</div></div>
            </div>
            ${c.memo ? `<div class="mt-2"><div class="detail-info-label mb-1">📝 メモ</div><div style="font-size:.9rem;color:var(--text-secondary);line-height:1.8;white-space:pre-wrap;padding:.75rem;background:rgba(255,255,255,.02);border-radius:6px;">${esc(c.memo)}</div></div>` : ''}
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><div class="panel-header-icon">⚡</div><h3>ステータス（合計 ${total}pt）</h3></div>
          <div class="panel-body">
            <div class="detail-stat-grid">
              ${STATS.map(s => `<div class="detail-stat-item"><div class="detail-stat-name">${STAT_ICON[s]} ${s}</div><div class="detail-stat-value">${c.stats[s]}</div></div>`).join('')}
            </div>
            <div class="hp-tp-row" style="margin-top:1rem;">
              <div class="hp-tp-item"><div class="hp-tp-label">❤️ HP</div><div class="hp-tp-value hp-color">${c.hp || 0}</div></div>
              <div class="hp-tp-item"><div class="hp-tp-label">💠 TP</div><div class="hp-tp-value tp-color">${c.tp || 0}</div></div>
            </div>
          </div>
        </div>

        <div class="panel detail-full-width">
          <div class="panel-header"><div class="panel-header-icon">🎭</div><h3>技能一覧</h3></div>
          <div class="panel-body">
            <div class="detail-skill-grid">
              ${STATS.map(s => {
      const sv = c.stats[s];
      const used = budgetUsed(c, s);
      return `<div class="detail-skill-category">
                  <div class="detail-skill-cat-name">${STAT_ICON[s]} ${s}系（${used}/${sv}pt使用）</div>
                  ${SKILL_MAP[s].map(sk => `
                    <div class="detail-skill-row">
                      <span class="detail-skill-name">${sk}</span>
                      <span class="detail-skill-value">${c.skills[sk] !== undefined ? c.skills[sk] : SKILL_INIT}</span>
                    </div>`).join('')}
                </div>`;
    }).join('')}
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><div class="panel-header-icon">🏆</div><h3>功績点</h3></div>
          <div class="panel-body">
            <div class="merit-display">
              <div class="merit-value">${c.meritPoints || 0}</div>
              <div><div class="merit-label">功績点 残り</div><div class="form-hint" style="margin-top:4px;">${ndHint}</div></div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><div class="panel-header-icon">📖</div><h3>通過シナリオ（${scenarios.length}件）</h3></div>
          <div class="panel-body" id="scenario-body">
            ${renderScenarioList(scenarios, c.id, isOwner)}
            ${isOwner ? renderScenarioAddForm(c.id) : ''}
          </div>
        </div>

      </div>`;
  } catch (e) {
    document.getElementById('detail-content').innerHTML =
      `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>読み込みエラー</h3><p>${e.message}</p></div>`;
  }
}

// ── Scenarios ──
function renderScenarioList(scenarios, charId, isOwner) {
  if (!scenarios.length) return `<div class="text-dim" style="text-align:center;padding:1rem;font-size:.85rem;">まだ通過シナリオはありません</div>`;
  return `<ul class="scenario-list">${scenarios.map((s, i) => `
    <li class="scenario-item" style="flex-direction:column;align-items:flex-start;gap:4px;">
      <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="scenario-bullet"></span>
          <span class="scenario-name" style="font-weight:600;">${esc(s.name || '無題')}</span>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <span class="scenario-date">${s.date || ''}</span>
          ${isOwner ? `<button class="btn btn-secondary btn-sm" onclick="window.editScenario('${charId}',${i})">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="window.delScenario('${charId}',${i})">🗑️</button>` : ''}
        </div>
      </div>
      ${s.memo ? `<div style="font-size:.82rem;color:var(--text-secondary);margin-left:16px;line-height:1.7;white-space:pre-wrap;">${esc(s.memo)}</div>` : ''}
    </li>`).join('')}</ul>`;
}

function renderScenarioAddForm(charId) {
  return `<div class="scenario-add" style="flex-direction:column;gap:8px;margin-top:.75rem;padding-top:.75rem;border-top:1px solid var(--border-subtle);">
    <div class="form-label">＋ シナリオ追加</div>
    <input class="form-input" type="text" id="sc-title" placeholder="シナリオタイトル">
    <textarea class="form-textarea" id="sc-memo" placeholder="メモ（任意）" style="min-height:60px;"></textarea>
    <button class="btn btn-primary btn-sm" onclick="window.addScenario('${charId}')">追加</button>
  </div>`;
}

window.addScenario = async (charId) => {
  const name = document.getElementById('sc-title')?.value.trim();
  if (!name) { showToast('シナリオタイトルを入力してください。', 'error'); return; }
  try {
    const c = await fetchChar(charId);
    if (!c) return;
    const scenarios = c.scenarios || [];
    scenarios.push({ name, memo: document.getElementById('sc-memo')?.value.trim() || '', date: new Date().toLocaleDateString('ja-JP') });
    await updateDoc(doc(db, 'characters', charId), { scenarios, updatedAt: new Date().toISOString() });
    showToast(`「${name}」を追加しました。`, 'success');
    renderDetail(charId);
  } catch (e) { showToast('追加失敗：' + e.message, 'error'); }
};

window.editScenario = async (charId, idx) => {
  const c = await fetchChar(charId);
  if (!c || !c.scenarios[idx]) return;
  const s = c.scenarios[idx];
  showModal('✏️ シナリオを編集', '', `
    <div class="form-group"><label class="form-label">タイトル</label><input class="form-input" type="text" id="edit-sc-title" value="${esc(s.name || '')}"></div>
    <div class="form-group"><label class="form-label">メモ</label><textarea class="form-textarea" id="edit-sc-memo" style="min-height:100px;">${esc(s.memo || '')}</textarea></div>`,
    [{ text: 'キャンセル', cls: 'btn-secondary', cb: 'window.closeModal()' },
    { text: '保存', cls: 'btn-primary', cb: `window.saveEditScenario('${charId}',${idx})` }]
  );
};

window.saveEditScenario = async (charId, idx) => {
  const name = document.getElementById('edit-sc-title')?.value.trim();
  if (!name) { showToast('タイトルを入力してください。', 'error'); return; }
  try {
    const c = await fetchChar(charId);
    c.scenarios[idx].name = name;
    c.scenarios[idx].memo = document.getElementById('edit-sc-memo')?.value.trim() || '';
    await updateDoc(doc(db, 'characters', charId), { scenarios: c.scenarios, updatedAt: new Date().toISOString() });
    closeModal(); showToast('シナリオを更新しました。', 'success'); renderDetail(charId);
  } catch (e) { showToast('更新失敗：' + e.message, 'error'); }
};

window.delScenario = async (charId, idx) => {
  try {
    const c = await fetchChar(charId);
    const name = c.scenarios[idx]?.name;
    c.scenarios.splice(idx, 1);
    await updateDoc(doc(db, 'characters', charId), { scenarios: c.scenarios, updatedAt: new Date().toISOString() });
    showToast(`「${name}」を削除しました。`, 'info'); renderDetail(charId);
  } catch (e) { showToast('削除失敗：' + e.message, 'error'); }
};

// ── Delete Character ──
window.confirmDelete = (id) => {
  showModal('⚠️ キャラクター削除', '本当に削除してもよろしいですか？\nこの操作は取り消せません。', '',
    [{ text: 'キャンセル', cls: 'btn-secondary', cb: 'window.closeModal()' },
    { text: '削除する', cls: 'btn-danger', cb: `window.doDelete('${id}')` }]
  );
};
window.doDelete = async (id) => {
  try {
    await deleteFromFirestore(id);
    closeModal(); showToast('削除しました。', 'info'); navigate('my-list');
  } catch (e) { showToast('削除失敗：' + e.message, 'error'); }
};

// ── Copy JSON ──
window.copyJSON = async (id) => {
  try {
    const c = await fetchChar(id);
    const json = JSON.stringify(c, null, 2);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(json);
    } else {
      const ta = document.createElement('textarea');
      ta.value = json; ta.style.cssText = 'position:fixed;opacity:0;';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    }
    showToast('JSONをクリップボードにコピーしました！', 'success');
  } catch (e) { showToast('コピー失敗：' + e.message, 'error'); }
};

// ── Modal ──
function showModal(title, message, extraHtml, buttons) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay'; overlay.id = 'modal-overlay';
  overlay.onclick = e => { if (e.target === overlay) closeModal(); };
  overlay.innerHTML = `
    <div class="modal" style="max-width:500px;width:92%;">
      <h3>${title}</h3>
      ${message ? `<p>${message.replace(/\n/g, '<br>')}</p>` : ''}
      ${extraHtml || ''}
      <div class="modal-actions" style="margin-top:1rem;">
        ${buttons.map(b => `<button class="btn ${b.cls}" onclick="${b.cb}">${b.text}</button>`).join('')}
      </div>
    </div>`;
  document.body.appendChild(overlay);
}
window.closeModal = () => document.getElementById('modal-overlay')?.remove();

// ── Toast ──
function showToast(msg, type = 'info') {
  let box = document.querySelector('.toast-container');
  if (!box) { box = document.createElement('div'); box.className = 'toast-container'; document.body.appendChild(box); }
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<span>${icons[type] || ''}</span><span>${msg}</span>`;
  box.appendChild(t);
  setTimeout(() => { t.style.cssText = 'opacity:0;transform:translateY(10px);transition:all .3s'; setTimeout(() => t.remove(), 300); }, 3500);
}

// ── Utilities ──
window.navigate = navigate;
window.handleLogin = handleLogin;
window.handleRegister = handleRegister;
window.handlePasswordReset = handlePasswordReset;

function esc(s) {
  if (!s) return '';
  const d = document.createElement('div'); d.textContent = String(s); return d.innerHTML;
}
