import { ARENAS, ARENA_MAP } from '../data/arenas.js';

export class OnlineUIController {
  constructor(network, state, callbacks) {
    this.net = network;
    this.state = state;
    this.cb = callbacks; // { onStartOnlineMatch, onStartRankedBot, onToast }
    this.pendingInvite = null;
    this.selectedArena = 'random';
    this._lastRoomArena = 'random';

    this._initArenaSelect();
    this._bindUI();
    this._bindNetwork();
  }

  _initArenaSelect() {
    const sel = document.getElementById('on-arena-select');
    if (sel) {
      sel.innerHTML = `<option value="random">Rastgele Arena</option>` +
        ARENAS.map(a => `<option value="${a.id}">${a.name} (${a.mechanic})</option>`).join('');
      sel.value = this.selectedArena;
      sel.onchange = () => this._selectArena(sel.value);
    }

    const picker = document.getElementById('on-arena-picker');
    if (!picker) return;
    picker.innerHTML = '';

    const rndBtn = document.createElement('button');
    rndBtn.type = 'button';
    rndBtn.className = 'on-arena-chip active';
    rndBtn.dataset.arena = 'random';
    rndBtn.style.setProperty('--chip-accent', '#f4d27d');
    rndBtn.innerHTML = `<strong>🎲 Rastgele</strong><small>10 arenadan biri</small>`;
    rndBtn.onclick = () => this._selectArena('random');
    picker.appendChild(rndBtn);

    for (const a of ARENAS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'on-arena-chip';
      btn.dataset.arena = a.id;
      btn.style.setProperty('--chip-accent', a.palette?.[1] || a.rimColor || '#2ee6d6');
      btn.innerHTML = `<strong>${a.name}</strong><small>${a.mechanic}</small>`;
      btn.onclick = () => this._selectArena(a.id);
      picker.appendChild(btn);
    }
  }

  _selectArena(arenaId) {
    this.selectedArena = arenaId || 'random';
    const sel = document.getElementById('on-arena-select');
    if (sel) sel.value = this.selectedArena;
    document.querySelectorAll('#on-arena-picker .on-arena-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.arena === this.selectedArena);
    });
  }

  _resolveArenaChoice() {
    const val = document.getElementById('on-arena-select')?.value || this.selectedArena || 'random';
    if (val === 'random') {
      return ARENAS[Math.floor(Math.random() * ARENAS.length)].id;
    }
    return val;
  }

  _bindUI() {
    document.getElementById('on-quick-match').onclick = () => {
      const arena = document.getElementById('on-arena-select').value;
      if (!this.net.connected) {
        this.cb.onToast?.('Sunucu bağlantısı yok — Sıralamalı AI maçını deneyebilirsin.');
        return;
      }
      this.net.send({ type: 'quick_match', arena });
      this._setRoomStatus('Rakip aranıyor...');
    };

    document.getElementById('on-create-room').onclick = () => {
      const chosen = this._resolveArenaChoice();
      this._lastRoomArena = chosen;
      if (!this.net.connected) {
        const aName = ARENA_MAP[chosen]?.name || chosen;
        this.cb.onToast?.(`Çevrimiçi sunucu bağlı değil. (${aName})`);
        return;
      }
      this.net.send({ type: 'room_create', arena: chosen });
    };

    document.getElementById('on-join-room').onclick = () => {
      const code = document.getElementById('on-room-code').value.trim().toUpperCase();
      if (!code || !this.net.connected) return;
      this.net.send({ type: 'room_join', code });
    };

    document.getElementById('on-ranked-bot').onclick = () => {
      const chosen = this._resolveArenaChoice();
      document.getElementById('online-ui').classList.add('hidden');
      this.cb.onStartRankedBot?.(chosen);
    };

    const sendChat = () => {
      const inp = document.getElementById('on-chat-input');
      const text = inp.value.trim();
      if (!text) return;
      inp.value = '';
      if (this.net.connected) {
        this.net.send({ type: 'chat', text });
      } else {
        this._appendChat(this.state.playerName, text);
      }
    };
    document.getElementById('on-chat-send').onclick = sendChat;
    document.getElementById('on-chat-input').onkeydown = e => {
      if (e.key === 'Enter') sendChat();
    };

    document.getElementById('invite-accept').onclick = () => {
      if (this.pendingInvite) {
        this.net.send({ type: 'duel_accept', inviteId: this.pendingInvite.inviteId });
        this.pendingInvite = null;
      }
      document.getElementById('invite-popup').classList.add('hidden');
    };
    document.getElementById('invite-decline').onclick = () => {
      this.pendingInvite = null;
      document.getElementById('invite-popup').classList.add('hidden');
    };
  }

  _bindNetwork() {
    this.net.on('status', ({ connected }) => {
      const s1 = document.getElementById('on-status');
      const s2 = document.getElementById('menu-ws-status');
      for (const el of [s1, s2]) {
        if (!el) continue;
        el.className = 'status-pill ' + (connected ? 'online' : 'offline');
        el.textContent = connected ? 'Çevrimiçi: Bağlı' : 'Çevrimiçi: Kapalı';
      }
      if (connected) {
        this.net.send({
          type: 'join_lobby',
          name: this.state.playerName,
          avatar: this.state.avatar,
          topac: this.state.loadouts[this.state.activeLoadout],
          rank: this.state.elo || 1000,
        });
      }
    });

    this.net.on('lobby_state', msg => {
      this._renderPlayers(msg.players || []);
      this._renderLeaderboard(msg.leaderboard || []);
    });
    this.net.on('welcome', msg => {
      document.getElementById('on-count').textContent = `${msg.onlineCount || 1} Oyuncu`;
      this._renderLeaderboard(msg.leaderboard || []);
    });
    this.net.on('player_joined', msg => {
      document.getElementById('on-count').textContent = `${msg.onlineCount || 1} Oyuncu`;
    });
    this.net.on('player_left', msg => {
      document.getElementById('on-count').textContent = `${msg.onlineCount || 1} Oyuncu`;
    });
    this.net.on('chat', msg => this._appendChat(msg.name, msg.text));
    this.net.on('room_created', msg => {
      const arenaId = msg.arena || this._lastRoomArena;
      const arenaName = ARENA_MAP[arenaId]?.name || arenaId;
      this._setRoomStatus(`Oda Kuruldu! Kod: <b>${msg.code}</b> • Arena: <b>${arenaName}</b> — Arkadaşını bekle...`);
    });
    this.net.on('room_error', msg => this.cb.onToast?.(msg.message));
    this.net.on('leaderboard_data', msg => this._renderLeaderboard(msg.leaderboard || []));
    this.net.on('duel_invite', msg => {
      this.pendingInvite = msg;
      document.getElementById('invite-text').textContent = `${msg.fromName} seni düelloya davet ediyor!`;
      document.getElementById('invite-popup').classList.remove('hidden');
    });
    this.net.on('match_start', msg => {
      document.getElementById('online-ui').classList.add('hidden');
      this._setRoomStatus('');
      this.cb.onStartOnlineMatch?.(msg);
    });
  }

  _setRoomStatus(html) {
    const box = document.getElementById('on-room-status');
    if (!html) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    box.innerHTML = html;
  }

  _renderPlayers(list) {
    const el = document.getElementById('on-player-list');
    document.getElementById('on-count').textContent = `${list.length} Oyuncu`;
    el.innerHTML = '';
    for (const p of list) {
      const isMe = p.id === this.net.selfId;
      const row = document.createElement('div');
      row.className = 'on-p-row';
      row.innerHTML = `<span>${p.name}${isMe ? ' (Sen)' : ''}</span>${isMe ? '' : '<button class="btn-ghost mini">Düello</button>'}`;
      if (!isMe) {
        row.querySelector('button').onclick = () => {
          const arena = document.getElementById('on-arena-select').value;
          this.net.send({ type: 'duel_invite', toId: p.id, arena: arena === 'random' ? 'forest' : arena });
          this.cb.onToast?.(`${p.name} oyuncusuna davet gönderildi.`);
        };
      }
      el.appendChild(row);
    }
  }

  _renderLeaderboard(list) {
    const el = document.getElementById('on-leaderboard');
    el.innerHTML = list.slice(0, 12).map((e, i) => `
      <div class="lb-row">
        <span><b>#${i + 1}</b> ${e.name}</span>
        <span style="color:#f4d27d">${e.elo} ELO</span>
      </div>
    `).join('');
  }

  _appendChat(name, text) {
    const log = document.getElementById('on-chat-log');
    const div = document.createElement('div');
    div.className = 'chat-msg';
    div.innerHTML = `<b>${name}:</b> ${text.replace(/</g, '&lt;')}`;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }
}
