/* ============================================================
 * 《入戏》主应用
 * 两段穿门(5分流+8专属) / 轻旁白 / 名字 / 照片 / 铸造页 / 报纸卡 / 群像 / 邀请
 * 用户全程只做三件事：穿门 → 输入名字 → 上传照片
 * ============================================================ */
(function () {
  'use strict';

  // 后端转发（前端不放 key）。填上地址即自动切真生成，失败自动降级。
  const BACKEND = { image: '', text: '' };
  const YUANBAO_DEEPLINK = 'tencentyuanbao://chat?from=ruxi';
  const YUANBAO_DOWNLOAD = 'https://yuanbao.tencent.com/';
  const GALLERY_KEY = 'ruxi_gallery';   // 本地群像存储

  const state = {
    phase: 'split',            // split | world
    splitVec: null,
    world: null,
    roleVec: null,
    role: null,
    gateList: [],              // 当前段的门列表
    gateIndex: 0,
    history: [],               // {delta, phase}
    name: '',
    photoDataUrl: null,
    character: null
  };

  const $ = s => document.querySelector(s);
  const screens = {};
  function go(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
    const sc = $('#s-' + name) && $('#s-' + name).querySelector('.result-scroll, .gallery-grid');
    if (sc) sc.scrollTop = 0;
  }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 1800);
  }
  function flash(cb) {
    const f = $('#flash'); f.classList.add('on');
    setTimeout(() => { if (cb) cb(); }, 180);
    setTimeout(() => f.classList.remove('on'), 380);
  }
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  // 旁白：淡入 → 停留 → 淡出
  function speak(text, hold) {
    return new Promise(resolve => {
      const n = $('#narration');
      n.textContent = text; n.classList.add('on');
      setTimeout(() => {
        n.classList.remove('on');
        setTimeout(resolve, 700);
      }, hold || 2000);
    });
  }

  // ============= 落地页 =============
  function initLanding() {
    // 开场旁白逐句
    let i = 0;
    const tick = () => {
      $('#landing-narr').textContent = NARRATION.opening[i] || '';
      $('#landing-narr').style.animation = 'none';
      void $('#landing-narr').offsetWidth;
      $('#landing-narr').style.animation = 'fadeUp 1.2s ease';
      i = (i + 1) % NARRATION.opening.length;
    };
    tick(); setInterval(tick, 3200);

    $('#btn-create').addEventListener('click', () => startSplit());
    $('#btn-invited').addEventListener('click', () => {
      // 被邀请：若 URL 带 world 则直接进该世界专属段，否则照常分流
      startSplit();
      toast('跟着邀请，一起入世');
    });
    $('#landing-codex').addEventListener('click', () => openGallery('landing'));
  }

  // 检查邀请链接里的 world
  function invitedWorld() {
    const m = location.search.match(/[?&]world=([a-z]+)/);
    if (m) return WORLDS.find(w => w.id === m[1]);
    return null;
  }

  // ============= 穿门：两段共用 =============
  function startSplit() {
    state.phase = 'split';
    state.splitVec = Engine.emptyVec(Engine.SPLIT_AXES);
    state.gateList = SPLIT_GATES;
    state.gateIndex = 0; state.history = [];
    $('#gate-stage').textContent = '第一幕 · 分流';
    renderGate();
    go('gates');
  }

  function startWorldGates() {
    state.phase = 'world';
    state.roleVec = {};
    state.gateList = WORLD_GATES[state.world.id].gates;
    state.gateIndex = 0;
    document.documentElement.style.setProperty('--w-accent', state.world.accent);
    document.documentElement.style.setProperty('--w-ink', state.world.ink);
    $('#gate-stage').textContent = '第二幕 · ' + state.world.worldLabel.split(' · ')[1];
    renderGate();
    go('gates');
  }

  function renderGate() {
    const gate = state.gateList[state.gateIndex];
    const total = state.gateList.length;
    $('#gate-label').textContent = (state.gateIndex + 1) + ' / ' + total;
    $('#gate-progress-bar').style.width = (state.gateIndex / total * 100) + '%';
    $('#scene-txt').textContent = gate.scene || gate.narration;

    // 轻旁白：分流段用门的 narration；偶尔插环境旁白
    const gn = $('#gate-narr');
    let narr = gate.narration || '';
    if (gate.scene && gate.narration && gate.scene !== gate.narration) narr = gate.narration;
    else if (!gate.scene) narr = '';
    // 途中偶尔来一句环境旁白
    if (state.gateIndex > 0 && Math.random() < 0.33) {
      narr = NARRATION.midway[Math.floor(Math.random() * NARRATION.midway.length)];
    }
    gn.textContent = narr;
    gn.classList.remove('on'); void gn.offsetWidth; if (narr) gn.classList.add('on');

    $('#back-step').classList.toggle('on', state.gateIndex > 0);
    setupDoor($('#door-left'), gate.left);
    setupDoor($('#door-right'), gate.right);
  }

  function setupDoor(el, side) {
    el.style.setProperty('--g', side.glow);
    el.querySelector('.door-label').textContent = side.label;
    el.querySelector('.door-hint').textContent = side.hint;
    el.classList.remove('lit'); el.style.transform = '';
  }

  function chooseDoor(dir) {
    const gate = state.gateList[state.gateIndex];
    const side = dir === 'left' ? gate.left : gate.right;
    state.history.push({ delta: side.delta, phase: state.phase });
    const vec = state.phase === 'split' ? state.splitVec : state.roleVec;
    Engine.applyDelta(vec, side.delta);

    const litDoor = dir === 'left' ? $('#door-left') : $('#door-right');
    litDoor.classList.add('lit'); litDoor.style.transform = 'scale(1.04)';

    setTimeout(() => {
      flash(() => {
        state.gateIndex++;
        const total = state.gateList.length;
        $('#gate-progress-bar').style.width = (state.gateIndex / total * 100) + '%';
        if (state.gateIndex >= total) {
          if (state.phase === 'split') finishSplit();
          else finishWorldGates();
        } else {
          renderGate();
        }
      });
    }, 240);
  }

  function backStep() {
    if (state.gateIndex <= 0) return;
    state.gateIndex--;
    const last = state.history.pop();
    if (last) {
      const vec = last.phase === 'split' ? state.splitVec : state.roleVec;
      Object.keys(last.delta).forEach(k => { vec[k] -= last.delta[k]; });
    }
    renderGate();
    toast('退回上一道门');
  }

  // 滑动手势
  let drag = null;
  function initGestures() {
    const area = $('#doors-area'), left = $('#door-left'), right = $('#door-right');
    let lastSwipe = 0;
    const markSwipe = () => { lastSwipe = Date.now(); };
    const justSwiped = () => Date.now() - lastSwipe < 350;

    area.addEventListener('pointerdown', e => { const p = pt(e); drag = { x0: p.x, active: true }; });
    area.addEventListener('pointermove', e => {
      if (!drag || !drag.active) return;
      const dx = pt(e).x - drag.x0, t = Math.max(-1, Math.min(1, dx / 90));
      left.classList.toggle('lit', t < -0.25);
      right.classList.toggle('lit', t > 0.25);
      left.style.transform = t < 0 ? `scale(${1 + Math.min(.06, -t * .06)})` : 'scale(.98)';
      right.style.transform = t > 0 ? `scale(${1 + Math.min(.06, t * .06)})` : 'scale(.98)';
      if (Math.abs(dx) > 6 && e.cancelable) e.preventDefault();
    }, { passive: false });
    const up = e => {
      if (!drag || !drag.active) return;
      const dx = pt(e).x - drag.x0; drag.active = false;
      if (dx < -55) { markSwipe(); chooseDoor('left'); }
      else if (dx > 55) { markSwipe(); chooseDoor('right'); }
      else { left.classList.remove('lit'); right.classList.remove('lit'); left.style.transform = ''; right.style.transform = ''; }
      drag = null;
    };
    area.addEventListener('pointerup', up);
    area.addEventListener('pointercancel', up);
    left.addEventListener('click', () => { if (!justSwiped()) chooseDoor('left'); });
    right.addEventListener('click', () => { if (!justSwiped()) chooseDoor('right'); });
    $('#back-step').addEventListener('click', backStep);
  }
  function pt(e) {
    if (e.changedTouches && e.changedTouches[0]) return { x: e.changedTouches[0].clientX };
    if (e.touches && e.touches[0]) return { x: e.touches[0].clientX };
    return { x: e.clientX };
  }

  // ============= 分流完成 → 揭示世界 =============
  function finishSplit() {
    // 被邀请且指定世界则强制进该世界，否则按分流结果
    const invited = invitedWorld();
    state.world = invited || Engine.splitToWorld(state.splitVec);
    document.documentElement.style.setProperty('--w-accent', state.world.accent);
    document.documentElement.style.setProperty('--w-ink', state.world.ink);
    $('#reveal-world').textContent = state.world.name;
    $('#reveal-label').textContent = state.world.worldLabel;
    $('#reveal-lore').textContent = state.world.lore;
    go('reveal');
  }

  // ============= 专属完成 → 名字 → 照片 → 铸造 =============
  function finishWorldGates() {
    state.role = Engine.resolveRole(state.world.id, state.roleVec);
    $('#name-narr').textContent = NARRATION.beforeName;
    go('name');
  }

  // ============= 名字页 =============
  function initName() {
    $('#btn-name-next').addEventListener('click', () => {
      state.name = $('#name-input').value.trim();
      $('#photo-narr').textContent = NARRATION.beforePhoto;
      go('photo');
    });
  }

  // ============= 照片页 =============
  function initPhoto() {
    const input = $('#photo-input'), box = $('#photo-box');
    box.addEventListener('click', () => input.click());
    input.addEventListener('change', e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = ev => { state.photoDataUrl = ev.target.result; box.innerHTML = '<img alt="" src="' + state.photoDataUrl + '"/>'; toast('已读取，仅本地使用'); };
      r.readAsDataURL(f);
    });
    $('#btn-photo-next').addEventListener('click', () => startForge());
    $('#btn-photo-skip').addEventListener('click', () => { state.photoDataUrl = null; startForge(); });
  }

  // ============= 铸造加载页（旁白浮现 + 剪影 + 光点，4-6秒）=============
  async function startForge() {
    go('forge');
    // 剪影用该世界角色立绘
    const fig = Figures.renderFigure(figureKeyOf(state.world, state.role), state.world.accent, state.world.ink);
    $('#forge-silhouette').innerHTML = fig;
    spawnSparks();

    const lines = [
      '正在寻找你的容貌……',
      '正在写下你的来历……',
      '正在赋予你一个名字……'
    ];
    const fragments = forgeFragmentsOf(state.world);
    const box = $('#forge-lines');
    box.innerHTML = lines.map((t, i) => `<div class="fl" data-i="${i}">${t}</div>`).join('');
    const fEls = box.querySelectorAll('.fl');

    // 同步触发真生成（有后端则真，否则降级）
    const genPromise = runGeneration();

    // 旁白依次浮现，每句约 1.5s，配碎片预览
    for (let i = 0; i < lines.length; i++) {
      fEls.forEach(e => e.classList.remove('on'));
      fEls[i].classList.add('on');
      $('#forge-fragment').textContent = fragments[i] || '';
      await sleep(1500);
    }
    // 命运凝聚最后一拍
    $('#forge-fragment').textContent = '……一个身份，正在凝聚';
    await sleep(900);

    await genPromise;     // 确保生成完成（通常早完成）
    flash(() => renderResult());
  }

  function spawnSparks() {
    const box = $('#forge-sparks'); box.innerHTML = '';
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('div'); s.className = 'spark';
      const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 50;
      s.style.left = (100 + Math.cos(a) * r) + 'px';
      s.style.top = (120 + Math.sin(a) * r) + 'px';
      s.style.animation = `sparkIn ${1.2 + Math.random()}s ease ${Math.random() * 2}s forwards`;
      box.appendChild(s);
    }
    if (!document.getElementById('spark-kf')) {
      const st = document.createElement('style'); st.id = 'spark-kf';
      st.textContent = '@keyframes sparkIn{0%{opacity:0;transform:scale(.4)}40%{opacity:1}100%{opacity:0;transform:translate(calc(100px - 50%),calc(120px - 50%)) scale(.2)}}';
      document.head.appendChild(st);
    }
  }
  function forgeFragmentsOf(world) {
    const map = {
      court: ['宫墙深处，一道身影', '一段尚未写完的卷宗', '风起于朝堂之间'],
      cyber: ['数据流里，一个信号', '一行未署名的代码', '霓虹照不到的角落'],
      fantasy: ['符文亮起，一道契约', '一缕未散的古老气息', '荒原的风念到了谁'],
      republic: ['留声机转着旧调', '一张泛黄的旧照', '洋场夜色里的剪影']
    };
    return map[world.id] || map.court;
  }
  function figureKeyOf(world, role) {
    // 复用现有 figures：按世界映射到最接近的立绘 key
    const map = {
      court: 'court', cyber: 'cyber', fantasy: 'ranger', republic: 'opera'
    };
    return map[world.id] || 'ranger';
  }

  // ============= 生成（真生成 + 降级）=============
  async function runGeneration() {
    let character = Engine.buildCharacter(state.world, state.role, state.name);
    let figureHtml = null;
    try {
      if (BACKEND.text) {
        const r = await fetchJSON(BACKEND.text, { prompt: Engine.buildTextPrompt(state.world, state.role, state.name) });
        if (r && r.char_name) {
          character = Object.assign({}, character, {
            charName: r.char_name, publicRole: r.public_role || character.publicRole,
            bio: r.bio || character.bio, entranceLine: r.entrance_line || character.entranceLine,
            tags: (r.tags && r.tags.length) ? r.tags : character.tags
          });
        }
      }
      if (BACKEND.image) {
        const ip = Engine.buildImagePrompt(state.world, state.role, !!state.photoDataUrl);
        const body = Object.assign({}, ip, state.photoDataUrl ? { init_image: state.photoDataUrl } : {});
        const r = await fetchJSON(BACKEND.image, body);
        if (r && r.image_url) figureHtml = `<img alt="" src="${r.image_url}"/>`;
      }
    } catch (e) { console.warn('[gen] fallback', e); }

    // 降级立绘：有自拍用自拍做旧，否则原创立绘
    if (!figureHtml) {
      if (state.photoDataUrl) figureHtml = `<img alt="" src="${state.photoDataUrl}"/>`;
      else figureHtml = Figures.renderFigure(figureKeyOf(state.world, state.role), state.world.accent, state.world.ink);
    }
    state.character = character;
    state.character.figureHtml = figureHtml;
  }

  // ============= 结果页：复古报纸卡 =============
  function renderResult() {
    const c = state.character;
    document.documentElement.style.setProperty('--w-accent', c.accent);
    const np = $('#newspaper');
    np.className = 'newspaper paper-' + c.paper;

    $('#np-title').textContent = c.worldName;
    $('#np-sub').textContent = '凭门而生 · 第' + (loadGallery().length + 1) + '号';
    $('#np-headline').textContent = c.charName;
    $('#np-role').textContent = c.publicRole;
    $('#np-photo').innerHTML = c.figureHtml;
    $('#np-bio').textContent = c.bio;
    $('#np-tags').innerHTML = c.tags.map(t => `<span class="np-tag">${t}</span>`).join('');
    $('#np-entrance').textContent = '「' + c.entranceLine + '」';
    $('#np-serial').innerHTML = (c.story || []).map(p => `<p>${p}</p>`).join('');

    saveToGallery(c);
    go('result');
  }

  // ============= 群像（本地演示）=============
  function loadGallery() {
    try { return JSON.parse(localStorage.getItem(GALLERY_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveToGallery(c) {
    const list = loadGallery();
    list.push({
      worldId: c.worldId, worldName: c.worldName, charName: c.charName,
      publicRole: c.publicRole, figureKey: figureKeyOf(state.world, state.role),
      accent: c.accent, ink: c.ink, photo: state.photoDataUrl || null, ts: Date.now()
    });
    try { localStorage.setItem(GALLERY_KEY, JSON.stringify(list.slice(-30))); } catch (e) {}
  }
  function openGallery(from) {
    galleryFrom = from || 'result';
    const list = loadGallery();
    // 默认展示当前世界；无当前世界则展示全部
    const curWorld = state.world;
    const shown = curWorld ? list.filter(x => x.worldId === curWorld.id) : list;
    $('#gallery-world').textContent = curWorld ? curWorld.name : '所有世界';
    $('#gallery-count').textContent = shown.length + ' 人';
    const grid = $('#gallery-grid');
    if (!shown.length) {
      grid.innerHTML = '<div class="g-empty">这个世界还没有人登场。<br>穿门生成你的角色，或邀请好友加入。</div>';
    } else {
      grid.innerHTML = shown.map(x => {
        const fig = x.photo ? `<img alt="" src="${x.photo}"/>` : Figures.renderFigure(x.figureKey, x.accent, x.ink);
        return `<div class="g-cell"><div class="g-fig">${fig}</div><div class="g-name">${x.charName}</div><div class="g-role">${x.publicRole}</div></div>`;
      }).join('');
    }
    go('gallery');
  }
  let galleryFrom = 'result';

  // ============= 邀请 =============
  function doInvite() {
    const wid = state.world ? state.world.id : '';
    const url = location.origin + location.pathname + (wid ? ('?world=' + wid) : '');
    const text = `我在《入戏》创建了【${state.world ? state.world.name : '一个世界'}】，来当这个世界里的一个角色吧：`;
    if (navigator.share) {
      navigator.share({ title: '入戏', text, url }).catch(() => {});
    } else {
      (navigator.clipboard ? navigator.clipboard.writeText(text + ' ' + url) : Promise.reject())
        .then(() => toast('邀请链接已复制')).catch(() => toast(url));
    }
  }

  // ============= 截图 / 拉App / 重玩 =============
  async function savePoster() {
    toast('正在生成号外…');
    try {
      const canvas = await html2canvas($('#newspaper'), { backgroundColor: null, scale: 2, useCORS: true, logging: false });
      canvas.toBlob(b => {
        if (!b) { toast('请长按图片保存'); return; }
        const u = URL.createObjectURL(b), a = document.createElement('a');
        a.href = u; a.download = `入戏_${state.character.charName}.png`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 1000);
        toast('已保存，去晒你的角色');
      }, 'image/png');
    } catch (e) { toast('截图失败，可长按保存'); }
  }
  function goYuanbao() {
    toast('正在唤起元宝…');
    const t0 = Date.now();
    const timer = setTimeout(() => { if (Date.now() - t0 < 2000) location.href = YUANBAO_DOWNLOAD; }, 1500);
    try { location.href = YUANBAO_DEEPLINK; } catch (e) { clearTimeout(timer); location.href = YUANBAO_DOWNLOAD; }
    window.addEventListener('pagehide', () => clearTimeout(timer), { once: true });
  }
  function replay() {
    state.phase = 'split'; state.splitVec = null; state.world = null;
    state.roleVec = null; state.role = null; state.name = ''; state.photoDataUrl = null;
    state.character = null; state.gateIndex = 0; state.history = [];
    $('#photo-box').innerHTML = '<div class="photo-ico">＋</div><div class="photo-hint">轻点上传一张自拍</div>';
    $('#name-input').value = '';
    go('landing');
  }

  async function fetchJSON(url, body) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error('http ' + res.status);
    return res.json();
  }

  // ============= 绑定 =============
  function bindAll() {
    $('#btn-enter-world').addEventListener('click', startWorldGates);
    $('#btn-save').addEventListener('click', savePoster);
    $('#btn-invite').addEventListener('click', doInvite);
    $('#btn-yuanbao').addEventListener('click', goYuanbao);
    $('#btn-gallery').addEventListener('click', () => openGallery('result'));
    $('#replay-link').addEventListener('click', replay);
    $('#gallery-back').addEventListener('click', () => go(galleryFrom));
    $('#gallery-invite').addEventListener('click', doInvite);
  }

  // ============= init =============
  function init() {
    ['landing', 'gates', 'reveal', 'name', 'photo', 'forge', 'result', 'gallery'].forEach(n => {
      screens[n] = document.getElementById('s-' + n);
    });
    initLanding(); initGestures(); initName(); initPhoto(); bindAll();
    // 被邀请链接进入：提示
    if (invitedWorld()) {
      $('#btn-create').textContent = '加入【' + invitedWorld().name + '】';
    }
    go('landing');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
