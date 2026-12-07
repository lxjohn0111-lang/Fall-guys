// DOM UI: loading, HUD, intro cards, countdown, banners, transitions, results, lobby, wardrobe, daily, settings, pause, touch
import { G } from '../core/globals.js';
import { SKINS, SKIN_MAP, RARITY, skinPrice, LEVEL_REWARDS } from '../char/skins.js';
import { xpForLevel } from '../core/save.js';
import { Thumbs } from './thumbs.js';
import { formatTime, ordinal } from '../core/utils.js';

const $ = (sel, root = document) => root.querySelector(sel);
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const STAR_SVG = `<svg class="star" viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.1.8-5.3 4.8 1.5 7-6.4-3.7-6.4 3.7 1.5-7L1.8 9.2l7.1-.8z" fill="#ffd23f" stroke="#c77a00" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const CROWN_SVG = `<svg class="crownic" viewBox="0 0 30 24"><path d="M2 20 L4 6 L10 12 L15 3 L20 12 L26 6 L28 20 Z" fill="#ffd23f" stroke="#b87a00" stroke-width="2" stroke-linejoin="round"/><circle cx="15" cy="15" r="2.4" fill="#ff4f9a"/></svg>`;
const COIN = '<i class="coin"></i>';

export class UI {
  constructor(root) {
    this.root = root;
    this.thumbs = new Thumbs();
    this.el = {};
    // the loading screen is already in index.html so it shows the instant the page arrives; keep that element
    const preLoading = document.getElementById('loading');
    root.innerHTML = `
      ${preLoading ? '<div id="loading-slot"></div>' : `<div id="loading"><div class="logo"><span>WOBBLE</span><br><span class="l2">ROYALE</span></div>
        <div class="blobs"><i></i><i></i><i></i><i></i></div>
        <div class="bar"><div class="fill"></div></div><div class="tip txt">Jiggling the jellies...</div></div>`}
      <div id="hud" class="hidden">
        <div class="top"></div>
        <div class="counter"></div>
        <div class="pos txt hidden"></div>
        <div class="score txt hidden"></div>
        <div class="spect txt hidden"></div>
        <div class="hint txt"></div>
      </div>
      <div id="intro" class="hidden"></div>
      <div id="countdown"></div>
      <div id="banner" class="hidden"></div>
      <button id="skip" class="btn cyan small hidden">Skip ▶</button>
      <div id="transition" class="hidden"></div>
      <div id="results" class="hidden"></div>
      <div id="lobby" class="hidden"></div>
      <div id="gift" class="txt hidden"><i class="gbox"></i><span class="gt"></span></div>
      <div id="modal"></div>
      <div id="touch" class="hidden">
        <div class="stick hidden"></div><div class="knob hidden"></div>
        <div class="tb jump">JUMP</div><div class="tb dive">DIVE</div><div class="tb grab">GRAB</div><div class="tb pausebtn">II</div>
      </div>
      <div id="toast"></div>
      <div id="giftpop" class="hidden"></div>
      <div id="revive" class="hidden"></div>`;
    if (preLoading) $('#loading-slot', root).replaceWith(preLoading);
    ['loading', 'hud', 'intro', 'countdown', 'banner', 'skip', 'transition', 'results', 'lobby', 'modal', 'touch', 'toast', 'gift', 'giftpop', 'revive'].forEach((id) => { this.el[id] = $('#' + id, root); });
    this._setupTouch();
    this.hintShown = false;
  }

  // ---------- loading ----------
  setLoading(p, tip) {
    $('.fill', this.el.loading).style.width = `${Math.round(p * 100)}%`;
    if (tip) $('.tip', this.el.loading).textContent = tip;
  }
  hideLoading() {
    const l = this.el.loading;
    l.style.opacity = '0';
    setTimeout(() => l.classList.add('hidden'), 500);
  }

  // ---------- HUD ----------
  setHud(visible, st) {
    this.el.hud.classList.toggle('hidden', !visible);
    this.el.touch.classList.toggle('hidden', !visible || !G.isMobile);
    if (visible && st) this.updateHud(st);
    if (visible) this._hint();
  }
  _hint() {
    const el = $('.hint', this.el.hud);
    if (G.isMobile) { el.innerHTML = ''; return; }
    el.innerHTML = `<div><b>WASD</b>Move</div><div><b>SPACE</b>Jump</div><div><b>SHIFT</b>Dive</div><div><b>E / CLICK</b>Grab</div><div><b>MOUSE</b>Camera · <b>R</b>Emote</div>`;
    el.style.opacity = '0.92';
    clearTimeout(this._hintT);
    if (this.hintShown) this._hintT = setTimeout(() => { el.style.transition = 'opacity 1s'; el.style.opacity = '0'; }, 6000);
    this.hintShown = true;
  }
  updateHud(s) {
    const hud = this.el.hud;
    const key = JSON.stringify([s.name, s.type, s.qualified, s.qualifyCount, s.alive, Math.ceil(s.timeLeft), s.position, s.score, s.rank, s.playerOut, s.spectating, s.showTimer, s.extra]);
    if (key === this._hudKey) return;
    this._hudKey = key;
    const typeName = s.final ? 'FINAL' : s.type === 'race' ? 'RACE' : s.type === 'survival' ? 'SURVIVAL' : s.type === 'points' ? 'POINTS' : 'FINAL';
    $('.top', hud).innerHTML = `<div class="pill pink">${typeName}</div><div class="pill">${s.name}</div>`;
    let counter = '';
    if (s.type === 'race') counter += `<div class="pill yellow">QUALIFIED ${s.qualified} / ${s.qualifyCount}</div>`;
    else if (s.type === 'points') counter += `<div class="pill yellow">TOP ${s.qualifyCount} QUALIFY</div>`;
    else if (s.type === 'crown') counter += `<div class="pill yellow">👑 GRAB THE CROWN</div>`;
    else counter += `<div class="pill yellow">ALIVE ${s.alive}${s.final ? '' : ` · NEED ${s.qualifyCount}`}</div>`;
    if (s.showTimer) counter += `<div class="pill">⏱ ${formatTime(s.timeLeft)}</div>`;
    if (s.extra) counter += `<div class="pill pink">${s.extra}</div>`;
    $('.counter', hud).innerHTML = counter;
    this.el.touch.classList.toggle('hidden', !G.isMobile || !!s.playerOut);
    const pos = $('.pos', hud);
    if ((s.type === 'race' || s.type === 'crown') && s.position && !s.playerOut) { pos.classList.remove('hidden'); const o = ordinal(s.position); pos.innerHTML = `${s.position}<small>${o.slice(String(s.position).length)}</small>`; pos.style.color = s.position <= s.qualifyCount ? '#9dffc4' : '#ff9aa8'; }
    else pos.classList.add('hidden');
    const sc = $('.score', hud);
    if (s.type === 'points') { sc.classList.remove('hidden'); sc.innerHTML = `${STAR_SVG}<span>${s.score}</span><span style="font-size:.5em">${s.rank ? ordinal(s.rank) : ''}</span>`; sc.style.color = s.rank && s.rank <= s.qualifyCount ? '#9dffc4' : '#fff'; }
    else sc.classList.add('hidden');
    const sp = $('.spect', hud);
    if (s.spectating) { sp.classList.remove('hidden'); sp.innerHTML = `👀 Spectating <span style="color:#ffd23f">${s.spectating}</span>`; }
    else sp.classList.add('hidden');
  }
  spectating(name) { this._hudKey = null; }

  // ---------- intro / countdown / banners ----------
  roundIntro(def, info) {
    const el = this.el.intro;
    const badge = info.isFinal ? 'final' : def.type;
    const q = info.isFinal ? (def.type === 'crown' ? 'First to grab the crown wins!' : 'Last Wobbler standing wins the crown!')
      : def.type === 'race' ? `${info.qualify} of ${info.players} will qualify` : def.type === 'points' ? `Top ${info.qualify} by stars qualify` : `Survive until only ${info.qualify} remain!`;
    el.innerHTML = `<div class="card txt"><div class="round">${info.isFinal ? '★ FINAL ROUND ★' : `ROUND ${info.round}`}</div>
      <div class="name">${def.name}</div><div class="badge ${badge}">${info.isFinal ? 'FINAL' : def.type.toUpperCase()}</div>
      <div class="desc">${def.desc}</div><div class="q" style="color:#ffd23f">${q}</div></div>
      <div class="skiphint txt">${G.isMobile ? 'Tap to skip' : 'Press any key to skip'}</div>`;
    el.classList.remove('hidden');
    G.audio.play('whoosh');
  }
  hideRoundIntro() { this.el.intro.classList.add('hidden'); }
  countdown(n) {
    this.el.countdown.innerHTML = `<div class="n txt">${n}</div>`;
  }
  go() {
    this.el.countdown.innerHTML = '<div class="n go txt">GO!</div>';
    setTimeout(() => { this.el.countdown.innerHTML = ''; }, 900);
  }
  banner(text, style, sub = '') {
    const b = this.el.banner;
    b.className = style;
    b.innerHTML = `<div class="t txt">${text}</div>${sub ? `<div class="s txt">${sub}</div>` : ''}`;
    clearTimeout(this._bT);
    this._bT = setTimeout(() => b.classList.add('hidden'), 2800);
  }
  // ---------- playtime gifts ----------
  giftChip(next, secs) {
    const el = this.el.gift;
    if (!next) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const label = next.skin ? 'SKIN' : `+${next.coins}`;
    $('.gt', el).textContent = `${formatTime(secs)} · ${label}`;
    el.classList.toggle('soon', secs <= 30);
    el.classList.toggle('skin', !!next.skin);
  }
  giftGranted({ coins, skin, minutes }) {
    const el = this.el.giftpop;
    const sk = skin && SKIN_MAP[skin];
    el.innerHTML = `<div class="gp txt"><div class="gh">🎁 ${minutes} MINUTE GIFT!</div>
      ${sk ? `<div class="gs">New legendary skin: <b>${sk.name}</b></div>` : ''}<div class="gc">+${coins} ${COIN}</div>
      ${sk ? '<div class="gn">Equip it in the Wardrobe</div>' : ''}</div>`;
    el.classList.remove('hidden');
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this._gpT);
    this._gpT = setTimeout(() => el.classList.add('hidden'), sk ? 5200 : 3200);
  }
  giftLine() {
    const R = G.retention;
    const g = R && R.nextGift;
    if (!g) return '';
    const t = formatTime(Math.ceil(R.secondsToNext));
    const what = g.skin ? `<b style="color:#c77dff">${SKIN_MAP[g.skin].name}</b> legendary skin` : `<b>+${g.coins}</b> ${COIN}`;
    return `<div class="giftline">🎁 Keep playing: ${what} in <b>${t}</b></div>`;
  }

  // ---------- second chance ----------
  secondChance(info, onAccept, onDecline) {
    const el = this.el.revive;
    const D = 9;
    el.innerHTML = `<div class="rv txt"><div class="rh">SECOND CHANCE!</div>
      <div class="rs">Jump back in and continue to <b>${info.next.final ? 'the FINAL' : `Round ${info.round}`}</b>: ${info.next.name}</div>
      <div class="rbar"><i></i></div>
      <div class="btns"><button class="btn green go">${info.free ? 'CONTINUE FREE' : '<span class="ad">AD</span>CONTINUE'}</button>
      <button class="btn purple small no">No thanks</button></div></div>`;
    el.classList.remove('hidden');
    this.setHud(false);
    this.showSkip(false);
    this.el.banner.classList.add('hidden');
    const bar = $('.rbar i', el);
    bar.style.transition = 'none'; bar.style.width = '100%';
    requestAnimationFrame(() => { bar.style.transition = `width ${D}s linear`; bar.style.width = '0%'; });
    let done = false;
    const close = () => { done = true; clearTimeout(timer); el.classList.add('hidden'); };
    const timer = setTimeout(() => { if (!done) { close(); onDecline(); } }, D * 1000);
    $('.go', el).onclick = async () => {
      if (done) return;
      G.audio.play('click');
      clearTimeout(timer);
      bar.style.transition = 'none';
      $('.go', el).disabled = true;
      const ok = await onAccept();
      if (ok) { close(); this.toast('You\'re back in! 💪'); }
      else { this.toast('Ad not available right now'); close(); onDecline(); }
    };
    $('.no', el).onclick = () => { if (done) return; G.audio.play('click'); close(); onDecline(); };
  }

  // Shown while the browser has dropped the WebGL context: 'lost' | 'slow' (offer a reload) | false (hide)
  gfxLost(state) {
    let el = this.el.gfxLost;
    if (!state) { if (el) { el.remove(); this.el.gfxLost = null; } return; }
    if (!el) {
      el = h(`<div id="gfxlost"><div class="head txt">Hold on!</div><div class="sub txt">Restoring graphics...</div>
        <div class="blobs"><i></i><i></i><i></i><i></i></div><button class="btn yellow hidden">Reload game</button></div>`);
      $('button', el).onclick = () => { try { G.save.persist(); } catch (e) { /* ignore */ } location.reload(); };
      this.root.appendChild(el);
      this.el.gfxLost = el;
    }
    $('button', el).classList.toggle('hidden', state !== 'slow');
    if (state === 'slow') $('.sub', el).textContent = 'Your browser paused the graphics. Reload to keep playing - your progress is saved.';
  }

  toast(text) {
    const d = document.createElement('div');
    d.className = 'txt'; d.textContent = text;
    this.el.toast.appendChild(d);
    setTimeout(() => d.remove(), 3300);
  }
  showSkip(v, cb, label = 'Skip ▶') {
    const s = this.el.skip;
    s.textContent = label;
    s.classList.toggle('hidden', !v);
    s.onclick = v ? () => { G.audio.play('click'); s.classList.add('hidden'); cb(); } : null;
  }

  // ---------- round transition roulette ----------
  roundTransition(info, done, prepare) {
    const el = this.el.transition;
    const names = info.pool.map((d) => d.name);
    const items = [];
    for (let i = 0; i < 24; i++) items.push(names[i % names.length]);
    items.push(info.next.name);
    const dots = Array.from({ length: info.total }, (_, i) => `<i class="${i < info.round - 1 ? 'done' : i === info.round - 1 ? 'cur' : ''}"></i>`).join('');
    el.innerHTML = `<div class="head txt">${info.next.final ? '★ FINAL ★' : `ROUND ${info.round}`}</div>
      <div class="sub txt">${info.remaining} Wobblers remain</div>
      <div class="reel"><div class="strip">${items.map((n) => `<div class="item txt">${n}</div>`).join('')}</div></div>
      <div class="typ txt"></div><div class="dots">${dots}</div>`;
    el.classList.remove('hidden');
    this.setHud(false);
    this.el.banner.classList.add('hidden');
    this.showSkip(false);
    const strip = $('.strip', el);
    const itemH = $('.reel .item', el).getBoundingClientRect().height || 110;
    const total = items.length - 1;
    let start = performance.now();
    const dur = 2300;
    let lastIdx = -1;
    const anim = (now) => {
      const k = Math.min(1, (now - start) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      const y = e * total * itemH;
      strip.style.transform = `translateY(${-y}px)`;
      const idx = Math.floor(y / itemH);
      if (idx !== lastIdx) { lastIdx = idx; G.audio.play('hover'); }
      if (k < 1) requestAnimationFrame(anim);
      else {
        G.audio.play('reveal');
        $('.typ', el).innerHTML = `${info.next.final ? 'FINAL' : info.next.type.toUpperCase()} · ${info.next.desc}`;
        // keep the overlay up until the next round is fully warmed up
        setTimeout(() => { Promise.resolve(done()).finally(() => el.classList.add('hidden')); }, 1500);
      }
    };
    // let the overlay paint first, then do the heavy level build behind it, then spin the reel
    requestAnimationFrame(() => setTimeout(() => {
      if (prepare) prepare();
      start = performance.now();
      requestAnimationFrame(anim);
    }, 0));
  }

  // ---------- results ----------
  showResults(d, cb) {
    const el = this.el.results;
    const R = d.rewards;
    const title = d.playerWon ? 'VICTORY!' : d.roundReached >= d.totalRounds && R.reachedFinal ? 'SO CLOSE!' : 'ELIMINATED';
    const sub = d.playerWon ? 'You are the Wobble Royale champion! 👑' : `You made it to round ${d.roundReached} of ${d.totalRounds}`;
    const rounds = R.roundNames.map((n, i) => `<span class="${i < R.qualified || (d.playerWon && i === R.roundNames.length - 1) ? 'ok' : 'no'}">${i < R.qualified || (d.playerWon && i === R.roundNames.length - 1) ? '✔' : '✖'} ${n}</span>`).join('');
    const lvNow = G.save.data.level;
    const need = xpForLevel(lvNow);
    el.innerHTML = `<div class="fit"><div class="panel txt">
      <div class="title" style="color:${d.playerWon ? '#ffd23f' : '#fff'}">${title}</div>
      <div style="font-size:22px">${sub}</div>
      <div class="rounds">${rounds}</div>
      <div class="rewardbox">
        <div class="rewardrow"><div>+<span class="rc">0</span> ${COIN}</div><div>+${R.xp} XP</div>${R.crowns ? `<div>+${R.crowns} ${CROWN_SVG}</div>` : ''}</div>
        <div class="xpbar"><div class="f"></div></div>
        <div class="xplabel"><span>LEVEL ${lvNow}</span><span>${G.save.data.xp} / ${need} XP</span></div>
        <div class="unlocks"></div>
        ${this.dailyLine()}${this.giftLine()}
      </div>
      <div class="btns">
        ${R.coins > 0 ? `<button class="btn green dbl"><span class="ad">AD</span>x2 COINS</button>` : ''}
        <button class="btn pink again">PLAY AGAIN <span class="cd"></span></button>
        <button class="btn purple lobbyb">LOBBY</button>
      </div></div></div>`;
    el.classList.remove('hidden');
    this._fitResults();
    this.setHud(false);
    this.hideRoundIntro();
    this.el.countdown.innerHTML = '';
    this.el.banner.classList.add('hidden');
    this.showSkip(false);
    // animate coins & xp
    const rc = $('.rc', el);
    let c = 0;
    const iv = setInterval(() => { c = Math.min(R.coins, c + Math.max(1, Math.ceil(R.coins / 25))); rc.textContent = c; if (c % 3 === 0) G.audio.play('coin', 0.4); if (c >= R.coins) clearInterval(iv); }, 40);
    setTimeout(() => { $('.f', el).style.width = `${Math.round((G.save.data.xp / need) * 100)}%`; }, 300);
    const un = $('.unlocks', el);
    if (d.levelsGained.length) {
      setTimeout(() => { G.audio.play('levelup'); un.innerHTML += `<div class="unlock">⬆ LEVEL UP! You reached level ${d.levelsGained[d.levelsGained.length - 1]}!</div>`; }, 900);
    }
    d.unlocked.forEach((id, i) => setTimeout(() => { un.innerHTML += `<div class="unlock">🎁 New skin unlocked: ${SKIN_MAP[id].name}!</div>`; G.audio.play('crown'); }, 1400 + i * 500));
    if (!d.levelsGained.length) {
      const next = Object.keys(LEVEL_REWARDS).map(Number).find((l) => l > lvNow);
      if (next) un.innerHTML = `<div style="font-size:15px;margin-top:8px;font-weight:700">Reach level ${next} to unlock <span style="color:#ff4f9a">${SKIN_MAP[LEVEL_REWARDS[next]].name}</span>!</div>`;
    }
    // Next show starts by itself after a short countdown (only for players who are actually at the keys)
    const cd = $('.cd', el);
    let left = 12, paused = false;
    clearInterval(this._autoIv);
    const stopAuto = () => { clearInterval(this._autoIv); cd.textContent = ''; };
    if (G.retention && G.retention.active) {
      cd.textContent = `(${left})`;
      this._autoIv = setInterval(() => {
        if (paused || el.classList.contains('hidden')) return;
        left--;
        cd.textContent = `(${left})`;
        if (left <= 0) { stopAuto(); $('.again', el).click(); }
      }, 1000);
    }
    const dbl = $('.dbl', el);
    if (dbl) dbl.onclick = async () => {
      G.audio.play('click');
      dbl.disabled = true;
      paused = true;
      const ok = await cb.onDouble();
      paused = false; left = Math.max(left, 6);
      if (ok) { rc.textContent = R.coins * 2; dbl.textContent = 'DOUBLED!'; G.audio.play('coin'); }
      else { dbl.disabled = false; this.toast('Ad not available right now'); }
    };
    $('.again', el).onclick = () => { stopAuto(); G.audio.play('click'); el.classList.add('hidden'); cb.onPlayAgain(); };
    $('.lobbyb', el).onclick = () => { stopAuto(); G.audio.play('click'); el.classList.add('hidden'); cb.onLobby(); };
  }

  // the daily challenge closest to completion, as a nudge to play one more show
  dailyLine() {
    const d = G.save.data.daily;
    if (!d) return '';
    const done = d.challenges.find((c) => c.progress >= c.goal && !c.claimed);
    if (done) return `<div class="dailyline">✅ Daily challenge done: <b>${done.text}</b>. Claim it in the lobby!</div>`;
    const open = d.challenges.filter((c) => !c.claimed && c.progress < c.goal).sort((a, b) => b.progress / b.goal - a.progress / a.goal)[0];
    if (!open) return '';
    return `<div class="dailyline">📋 Daily: ${open.text} <b>${open.progress}/${open.goal}</b> (+${open.reward} ${COIN})</div>`;
  }
  // Scale the results card so it is always fully visible (no scrolling on any screen)
  _fitResults() {
    const el = this.el.results;
    const fit = $('.fit', el), panel = $('.panel', el);
    if (!fit || !panel) return;
    const apply = () => {
      if (el.classList.contains('hidden')) return;
      fit.style.transform = 'none';
      const ph = panel.offsetHeight, pw = panel.offsetWidth;
      const k = Math.min(1, (window.innerHeight - 16) / ph, (window.innerWidth - 16) / pw);
      fit.style.transform = k < 1 ? `scale(${k})` : 'none';
    };
    apply();
    if (this._resObs) this._resObs.disconnect();
    if (window.ResizeObserver) { this._resObs = new ResizeObserver(apply); this._resObs.observe(panel); }
    if (!this._resResize) { this._resResize = () => this._fitResults(); window.addEventListener('resize', this._resResize); }
    [300, 1000, 1600, 2400].forEach((ms) => setTimeout(apply, ms));
  }
  hideResults() { this.el.results.classList.add('hidden'); if (this._resObs) this._resObs.disconnect(); }

  // ---------- lobby ----------
  showLobby() {
    const el = this.el.lobby;
    const s = G.save.data;
    const need = xpForLevel(s.level);
    const daily = s.daily ? s.daily.challenges : [];
    const claimable = daily.some((c) => c.progress >= c.goal && !c.claimed) || s.login.pending || G.save.spinAvailable();
    const skin = SKIN_MAP[s.skin];
    el.innerHTML = `
      <div class="topbar">
        <div class="lvl txt"><div class="badge">${s.level}</div><div class="xp"><div>LEVEL ${s.level}</div><div class="xpbar"><div class="f" style="width:${(s.xp / need) * 100}%"></div></div></div></div>
        <div class="logo" style="font-size:44px;transform:rotate(-3deg)"><span>WOBBLE</span> <span class="l2" style="font-size:1em">ROYALE</span></div>
        <div class="currency"><div class="cur txt">${COIN}<span>${s.coins}</span></div><div class="cur txt">${CROWN_SVG}<span>${s.crowns}</span></div></div>
      </div>
      <div class="logo mlogo"><span>WOBBLE</span> <span class="l2" style="font-size:1em">ROYALE</span></div>
      <div class="side">
        <button class="btn pink ia wardrobe">👕 Wardrobe</button>
        <button class="btn cyan ia dailyb">🎁 Daily${claimable ? '<span class="dot"></span>' : ''}</button>
        <button class="btn purple ia settingsb">⚙ Settings</button>
      </div>
      <div class="name txt"><div class="n">${skin ? skin.name : ''}</div><div class="s">Wins: ${s.stats.wins} · Shows: ${s.stats.shows} · Best streak: ${s.stats.bestStreak}</div></div>
      <div class="playwrap"><div class="stats txt">40 Wobblers · 4 rounds · 1 crown</div><button class="btn play ia">PLAY ▶</button></div>`;
    el.classList.remove('hidden');
    $('.play', el).onclick = () => { G.audio.play('click'); G.app.play(); };
    $('.wardrobe', el).onclick = () => { G.audio.play('click'); this.openWardrobe(); };
    $('.dailyb', el).onclick = () => { G.audio.play('click'); this.openDaily(); };
    $('.settingsb', el).onclick = () => { G.audio.play('click'); this.openSettings(); };
    el.querySelectorAll('.btn').forEach((b) => b.addEventListener('mouseenter', () => G.audio.play('hover')));
    if (s.login.pending) setTimeout(() => this.openDaily(), 600);
  }
  hideLobby() { this.el.lobby.classList.add('hidden'); this.closeModal(); }
  refreshLobby() { if (!this.el.lobby.classList.contains('hidden')) this.showLobby(); }

  closeModal() { this.el.modal.innerHTML = ''; if (G.lobby) G.lobby.preview(null); }

  modal(html) {
    this.el.modal.innerHTML = `<div class="modal"><div class="panel2" style="position:relative">${html}</div></div>`;
    const m = $('.modal', this.el.modal);
    m.addEventListener('pointerdown', (e) => { if (e.target === m) { G.audio.play('click'); this.closeModal(); } });
    return m;
  }

  // ---------- wardrobe ----------
  openWardrobe() {
    const s = G.save.data;
    const m = this.modal(`<div class="phead"><h2>Wardrobe</h2><div class="cur" style="color:#241a5c;background:#f2ecff">${COIN}<span class="wc">${s.coins}</span> ${CROWN_SVG}<span>${s.crowns}</span></div><button class="btn small purple x">✕</button></div>
      <div class="tabs">${['all', 'owned', 'common', 'rare', 'epic', 'legendary'].map((t) => `<span class="tab ${t === 'all' ? 'on' : ''}" data-t="${t}">${t.toUpperCase()}</span>`).join('')}</div>
      <div class="grid"></div>
      <div class="skindetail"><div class="info"><div class="n"></div><div class="r"></div></div><div class="act"></div></div>`);
    $('.x', m).onclick = () => { G.audio.play('click'); this.closeModal(); };
    let filter = 'all';
    let sel = s.skin;
    const grid = $('.grid', m);
    const render = () => {
      grid.innerHTML = '';
      const list = SKINS.filter((k) => filter === 'all' || (filter === 'owned' ? G.save.owns(k.id) : k.rarity === filter));
      for (const k of list) {
        const owned = G.save.owns(k.id);
        const pr = skinPrice(k);
        const card = h(`<div class="skin ${owned ? '' : 'locked'} ${k.id === sel ? 'sel' : ''} ${k.id === s.skin ? 'eq' : ''}" data-id="${k.id}">
          <img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"><div class="nm">${k.name}</div>
          ${owned ? '<div class="pr" style="color:#1a9e55">OWNED</div>' : `<div class="pr">${pr.crowns ? `${CROWN_SVG.replace('crownic', 'crownic" style="width:16px;height:13px')} ${pr.crowns}` : `${COIN} ${pr.coins}`}</div>`}
          <div class="rar" style="background:${RARITY[k.rarity].color}"></div>${owned ? '' : '<div class="lock">🔒</div>'}</div>`);
        const img = $('img', card);
        this.thumbs.request(k.id, (url) => { img.src = url; });
        card.onclick = () => { sel = k.id; G.audio.play('hover'); G.lobby && G.lobby.preview(k.id); render(); detail(); };
        grid.appendChild(card);
      }
    };
    const detail = () => {
      const k = SKIN_MAP[sel];
      const owned = G.save.owns(k.id);
      $('.info .n', m).textContent = k.name;
      const lvl = Object.entries(LEVEL_REWARDS).find(([, id]) => id === k.id);
      $('.info .r', m).innerHTML = `<span style="color:${RARITY[k.rarity].color};-webkit-text-stroke:0.5px #241a5c">${RARITY[k.rarity].name}</span>${lvl && !owned ? ` · Free at level ${lvl[0]}` : ''}`;
      const act = $('.act', m);
      if (owned) {
        act.innerHTML = k.id === s.skin ? '<button class="btn small" disabled>EQUIPPED</button>' : '<button class="btn small green eqb">EQUIP</button>';
        const b = $('.eqb', act);
        if (b) b.onclick = () => { G.save.setSkin(k.id); G.audio.play('coin'); G.lobby && G.lobby.setSkin(k.id); render(); detail(); this._refreshCurrency(m); };
      } else {
        const pr = skinPrice(k);
        const can = pr.crowns ? s.crowns >= pr.crowns : s.coins >= pr.coins;
        act.innerHTML = `<button class="btn small ${can ? 'pink' : ''} buyb" ${can ? '' : 'disabled'}>BUY ${pr.crowns ? `${pr.crowns} 👑` : `${pr.coins} 🪙`}</button>`;
        $('.buyb', act).onclick = () => {
          if (!can) return;
          if (pr.crowns) s.crowns -= pr.crowns; else s.coins -= pr.coins;
          G.save.unlock(k.id); G.save.setSkin(k.id);
          G.audio.play('levelup');
          G.lobby && G.lobby.setSkin(k.id, true);
          render(); detail(); this._refreshCurrency(m);
          this.toast(`Unlocked ${k.name}!`);
        };
      }
    };
    m.querySelectorAll('.tab').forEach((t) => { t.onclick = () => { m.querySelectorAll('.tab').forEach((x) => x.classList.remove('on')); t.classList.add('on'); filter = t.dataset.t; G.audio.play('click'); render(); }; });
    render(); detail();
  }
  _refreshCurrency(m) { const wc = $('.wc', m); if (wc) wc.textContent = G.save.data.coins; this.refreshLobbyCurrency(); }
  refreshLobbyCurrency() {
    const el = this.el.lobby;
    const cs = el.querySelectorAll('.cur span');
    if (cs.length >= 2) { cs[0].textContent = G.save.data.coins; cs[1].textContent = G.save.data.crowns; }
  }

  // ---------- daily ----------
  openDaily() {
    const s = G.save.data;
    G.save.ensureDaily();
    const ch = s.daily.challenges;
    const m = this.modal(`<div class="phead"><h2>Daily Rewards</h2><button class="btn small purple x">✕</button></div>
      <div class="pbody"><div class="row">
        <div class="col">
          <div class="ch" style="background:linear-gradient(90deg,#fff6c8,#fff)"><div class="t">Login streak: day ${s.login.streak} 🔥<div style="font-size:14px;opacity:.8">Come back every day for bigger gifts!</div></div>
            ${s.login.pending ? `<button class="btn small green lg">CLAIM ${G.save.loginReward()} 🪙</button>` : '<span style="font-weight:700;color:#1a9e55">CLAIMED ✔</span>'}</div>
          <h3 style="margin:8px 0">Challenges</h3>
          ${ch.map((c, i) => `<div class="ch"><div class="t">${c.text}<div class="pb"><i style="width:${(c.progress / c.goal) * 100}%"></i></div><div style="font-size:13px;opacity:.7">${c.progress} / ${c.goal}</div></div>
            ${c.claimed ? '<span style="font-weight:700;color:#1a9e55">✔</span>' : c.progress >= c.goal ? `<button class="btn small pink cl" data-i="${i}">+${c.reward}</button>` : `<span class="rw">${COIN}${c.reward}</span>`}</div>`).join('')}
        </div>
        <div class="col wheelwrap"><h3 style="margin:4px 0">Lucky Wheel</h3><canvas width="520" height="520"></canvas>
          <div class="spinbtns"></div><div class="wr" style="font-weight:700;min-height:24px"></div></div>
      </div></div>`);
    $('.x', m).onclick = () => { G.audio.play('click'); this.closeModal(); this.refreshLobby(); };
    const lg = $('.lg', m);
    if (lg) lg.onclick = () => { const r = G.save.claimLogin(); G.audio.play('coin'); this.toast(`+${r} coins!`); this.openDaily(); };
    m.querySelectorAll('.cl').forEach((b) => { b.onclick = () => { const r = G.save.claimChallenge(+b.dataset.i); if (r) { G.audio.play('levelup'); this.toast(`+${r} coins!`); } this.openDaily(); }; });
    this._wheel(m);
  }

  _wheel(m) {
    const cv = $('canvas', m);
    const ctx = cv.getContext('2d');
    const prizes = [{ t: '50', c: 50 }, { t: '150', c: 150 }, { t: '75', c: 75 }, { t: 'SKIN', skin: true }, { t: '100', c: 100 }, { t: '300', c: 300 }, { t: '60', c: 60 }, { t: '200', c: 200 }];
    const cols = ['#ff5fa2', '#ffd23f', '#3fd0ff', '#9b6bff', '#8be04e', '#ff8a3d', '#5ef2c2', '#ff4d5e'];
    let ang = 0;
    const draw = () => {
      const W = 520, R = 240;
      ctx.clearRect(0, 0, W, W);
      ctx.save(); ctx.translate(W / 2, W / 2); ctx.rotate(ang);
      const n = prizes.length;
      for (let i = 0; i < n; i++) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2); ctx.closePath();
        ctx.fillStyle = cols[i]; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.save(); ctx.rotate(((i + 0.5) / n) * Math.PI * 2); ctx.textAlign = 'right'; ctx.font = '700 40px Fredoka, Arial'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#241a5c'; ctx.lineWidth = 8;
        ctx.strokeText(prizes[i].t, R - 24, 14); ctx.fillText(prizes[i].t, R - 24, 14); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#241a5c'; ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(W / 2 - 22, 6); ctx.lineTo(W / 2 + 22, 6); ctx.lineTo(W / 2, 50); ctx.closePath(); ctx.fillStyle = '#241a5c'; ctx.fill();
    };
    draw();
    const btns = $('.spinbtns', m);
    const free = G.save.spinAvailable();
    btns.innerHTML = free ? '<button class="btn small pink sp">FREE SPIN!</button>' : '<button class="btn small green sp"><span class="ad">AD</span>SPIN AGAIN</button>';
    const spin = () => {
      const idx = Math.floor(Math.random() * prizes.length);
      const n = prizes.length;
      const target = Math.PI * 2 * 6 - ((idx + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
      const start = ang % (Math.PI * 2), t0 = performance.now(), dur = 3200;
      let last = 0;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - k, 4);
        ang = start + (target - start) * e;
        const tick = Math.floor(ang / (Math.PI * 2 / n));
        if (tick !== last) { last = tick; G.audio.play('hover'); }
        draw();
        if (k < 1) requestAnimationFrame(step);
        else {
          const p = prizes[idx];
          const wr = $('.wr', m);
          if (p.skin) {
            const locked = SKINS.filter((k2) => !G.save.owns(k2.id) && (k2.rarity === 'rare' || k2.rarity === 'common'));
            if (locked.length) { const sk = locked[Math.floor(Math.random() * locked.length)]; G.save.unlock(sk.id); wr.textContent = `You won ${sk.name}!`; }
            else { G.save.data.coins += 400; wr.textContent = 'You won 400 coins!'; }
          } else { G.save.data.coins += p.c; wr.textContent = `You won ${p.c} coins!`; }
          G.save.persist();
          G.audio.play('levelup');
          this.refreshLobbyCurrency();
          setTimeout(() => { btns.innerHTML = '<button class="btn small green sp"><span class="ad">AD</span>SPIN AGAIN</button>'; bind(); }, 600);
        }
      };
      requestAnimationFrame(step);
    };
    const bind = () => {
      const b = $('.sp', btns);
      b.onclick = async () => {
        b.disabled = true;
        if (G.save.spinAvailable()) { G.save.useSpin(); spin(); return; }
        const ok = await G.app.rewardedAd();
        if (ok) spin(); else { b.disabled = false; this.toast('Ad not available right now'); }
      };
    };
    bind();
  }

  // ---------- settings ----------
  openSettings(fromPause = false) {
    const st = G.save.data.settings;
    const m = this.modal(`<div class="phead"><h2>Settings</h2><button class="btn small purple x">✕</button></div><div class="pbody">
      <div class="setrow">Music <input type="range" min="0" max="1" step="0.05" value="${st.music}" data-k="music"></div>
      <div class="setrow">Sound FX <input type="range" min="0" max="1" step="0.05" value="${st.sfx}" data-k="sfx"></div>
      <div class="setrow">Camera sensitivity <input type="range" min="0.3" max="2.5" step="0.05" value="${st.sens}" data-k="sens"></div>
      <div class="setrow">Graphics <div class="seg q">${['auto', 'high', 'medium', 'low'].map((q) => `<span data-q="${q}" class="${st.quality === q ? 'on' : ''}">${q.toUpperCase()}</span>`).join('')}</div></div>
      <div class="setrow">Invert camera Y <div class="seg inv"><span data-v="0" class="${!st.invertY ? 'on' : ''}">OFF</span><span data-v="1" class="${st.invertY ? 'on' : ''}">ON</span></div></div>
      <div class="setrow">Screen shake <div class="seg shk"><span data-v="1" class="${st.shake ? 'on' : ''}">ON</span><span data-v="0" class="${!st.shake ? 'on' : ''}">OFF</span></div></div></div>`);
    $('.x', m).onclick = () => { G.audio.play('click'); this.closeModal(); if (fromPause) this.showPause(); };
    m.querySelectorAll('input[type=range]').forEach((r) => {
      r.oninput = () => { st[r.dataset.k] = parseFloat(r.value); G.audio.setVolumes(st.music, st.sfx); };
      r.onchange = () => { G.save.persist(); G.audio.play('click'); };
    });
    m.querySelectorAll('.q span').forEach((sp) => { sp.onclick = () => { st.quality = sp.dataset.q; G.save.persist(); G.app.applyQuality(); this.openSettings(fromPause); }; });
    m.querySelectorAll('.inv span').forEach((sp) => { sp.onclick = () => { st.invertY = sp.dataset.v === '1'; G.save.persist(); this.openSettings(fromPause); }; });
    m.querySelectorAll('.shk span').forEach((sp) => { sp.onclick = () => { st.shake = sp.dataset.v === '1'; G.save.persist(); this.openSettings(fromPause); }; });
  }

  // ---------- pause ----------
  showPause() {
    const m = this.modal(`<h2>Paused</h2>
      <button class="btn pink res">RESUME</button>
      <button class="btn purple set">SETTINGS</button>
      <button class="btn cyan leave">LEAVE SHOW</button>`);
    m.querySelector('.panel2').style.alignItems = 'center';
    m.querySelector('.panel2').style.gap = '14px';
    $('.res', m).onclick = () => { G.audio.play('click'); G.app.resume(); };
    $('.set', m).onclick = () => { G.audio.play('click'); this.openSettings(true); };
    $('.leave', m).onclick = () => { G.audio.play('click'); this.closeModal(); G.app.leaveShow(); };
  }

  // ---------- touch ----------
  _setupTouch() {
    const t = this.el.touch;
    const bind = (cls, name) => {
      const el = $('.' + cls, t);
      const down = (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('on'); G.input.touchButton(name, true); };
      const up = (e) => { e.preventDefault(); el.classList.remove('on'); G.input.touchButton(name, false); };
      el.addEventListener('touchstart', down, { passive: false });
      el.addEventListener('touchend', up, { passive: false });
      el.addEventListener('touchcancel', up, { passive: false });
      el.addEventListener('mousedown', down); el.addEventListener('mouseup', up);
    };
    bind('jump', 'jump'); bind('dive', 'dive'); bind('grab', 'grab');
    $('.pausebtn', t).addEventListener('touchstart', (e) => { e.preventDefault(); G.app.pause(); }, { passive: false });
  }
  updateTouch() {
    if (!G.isMobile || this.el.touch.classList.contains('hidden')) return;
    const st = G.input.getStickVisual();
    const stick = $('.stick', this.el.touch), knob = $('.knob', this.el.touch);
    if (st) {
      stick.classList.remove('hidden'); knob.classList.remove('hidden');
      stick.style.left = st.sx + 'px'; stick.style.top = st.sy + 'px';
      const dx = st.cx - st.sx, dy = st.cy - st.sy, l = Math.hypot(dx, dy), k = l > 55 ? 55 / l : 1;
      knob.style.left = (st.sx + dx * k) + 'px'; knob.style.top = (st.sy + dy * k) + 'px';
    } else { stick.classList.add('hidden'); knob.classList.add('hidden'); }
  }

  frame() {
    this.thumbs.pump(2);
    this.updateTouch();
  }
}
