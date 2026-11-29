/* ============================================================================
 * Vice Kombat — PeerJS / WebRTC P2P Networking (window.VK.Net)
 * SPEC 6.1–6.4 & Section 11
 * ============================================================================ */
(function () {
    'use strict';

    window.VK = window.VK || {};

    const PEER_OPTS = {
        debug: 1,
        config: {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        }
    };

    const MAX_OPEN_SLOTS = 5;
    const OPEN_CONNECT_TIMEOUT_MS = 3500;
    const PRIV_CONNECT_TIMEOUT_MS = 6000;
    const PING_INTERVAL_MS = 2000;
    const WATCHDOG_TIMEOUT_MS = 6000;
    const VALID_REACTIONS = { gg: true, wow: true, rematch: true };
    const VALID_POST_MATCH_ACTIONS = { rematch: true, reselect: true };

    let peer = null;
    let conn = null;
    let role = null; // 'host' | 'guest' | null
    let connected = false;
    let pingMs = 0;
    let lastRxTime = 0;
    let pingTimer = null;
    let watchdogTimer = null;
    let connectTimer = null;
    let retryTimer = null;
    let sessionToken = 0;
    let callbacks = {};
    let intentionalClose = false;

    function isValidFighterId(id) {
        if (typeof id !== 'string') return false;
        const cfg = window.VK.Config;
        if (cfg && Array.isArray(cfg.FIGHTERS)) {
            return cfg.FIGHTERS.some(function (f) { return f.id === id; });
        }
        return ['kairo', 'vex', 'pyro', 'zen', 'glacius', 'brok'].indexOf(id) !== -1;
    }

    function isValidArenaId(id) {
        if (typeof id !== 'string') return false;
        if (id === 'random') return true;
        const cfg = window.VK.Config;
        if (cfg && Array.isArray(cfg.ARENAS)) {
            return cfg.ARENAS.some(function (a) { return a.id === id; });
        }
        return ['temple', 'volcano', 'neon_ring'].indexOf(id) !== -1;
    }

    function isValidOpenSlug(slug) {
        if (typeof slug !== 'string') return false;
        const cfg = window.VK.Config;
        if (cfg && Array.isArray(cfg.OPEN_ROOMS)) {
            return cfg.OPEN_ROOMS.some(function (r) { return r.slug === slug || r.id === slug; });
        }
        return ['kame', 'meteoro', 'relampago', 'galaxia'].indexOf(slug) !== -1;
    }

    function clearTimers() {
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
        if (watchdogTimer) { clearInterval(watchdogTimer); watchdogTimer = null; }
        if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    }

    function destroyPeerAndConn() {
        clearTimers();
        if (conn) {
            try { conn.close(); } catch (e) {}
            conn = null;
        }
        if (peer) {
            try { peer.destroy(); } catch (e) {}
            peer = null;
        }
        connected = false;
        role = null;
        pingMs = 0;
    }

    function emitStatus(text) {
        if (callbacks && typeof callbacks.onStatus === 'function') {
            try { callbacks.onStatus(text); } catch (e) {}
        }
    }

    function emitError(text) {
        if (callbacks && typeof callbacks.onError === 'function') {
            try { callbacks.onError(text); } catch (e) {}
        }
    }

    function emitDisconnect(reason, text) {
        if (callbacks && typeof callbacks.onDisconnect === 'function') {
            try { callbacks.onDisconnect(reason, text); } catch (e) {}
        }
    }

    function checkPeerAvailable() {
        if (typeof window.Peer === 'undefined') {
            emitError('Modo Online indisponível sem internet ou PeerJS. Experimenta jogar a Torre de Campeões, Luta Rápida vs. CPU ou 2 Jogadores no Mesmo PC!');
            return false;
        }
        return true;
    }

    function startHeartbeat(myToken) {
        lastRxTime = Date.now();
        if (pingTimer) clearInterval(pingTimer);
        if (watchdogTimer) clearInterval(watchdogTimer);

        pingTimer = setInterval(function () {
            if (myToken !== sessionToken || !connected || !conn || !conn.open) return;
            try {
                conn.send({ type: 'PING', ts: Date.now() });
            } catch (e) {}
        }, PING_INTERVAL_MS);

        watchdogTimer = setInterval(function () {
            if (myToken !== sessionToken || !connected) return;
            if (Date.now() - lastRxTime > WATCHDOG_TIMEOUT_MS) {
                const cb = callbacks;
                destroyPeerAndConn();
                if (cb && typeof cb.onDisconnect === 'function') {
                    try { cb.onDisconnect('timeout', '📡 A ligação com o teu amigo desligou-se!'); } catch (e) {}
                }
            }
        }, 1000);
    }

    function sanitizeIncomingMessage(raw) {
        let msg = raw;
        if (typeof raw === 'string') {
            msg = JSON.parse(raw);
        }
        if (typeof msg !== 'object' || msg === null || typeof msg.type !== 'string') {
            return null;
        }

        switch (msg.type) {
            case 'WELCOME':
            case 'ROOM_BUSY':
            case 'LEAVE_ROOM':
            case 'GOTO_SELECT':
                return msg;

            case 'PING':
            case 'PONG':
                if (!Number.isFinite(msg.ts)) return null;
                return { type: msg.type, ts: msg.ts };

            case 'REACTION':
                if (typeof msg.key !== 'string' || !VALID_REACTIONS[msg.key]) return null;
                return { type: 'REACTION', key: msg.key };

            case 'POST_MATCH_CMD':
                if (typeof msg.action !== 'string' || !VALID_POST_MATCH_ACTIONS[msg.action]) return null;
                return { type: 'POST_MATCH_CMD', action: msg.action };

            case 'SELECT_UPDATE': {
                const out = { type: 'SELECT_UPDATE' };
                if (msg.fighterId !== undefined) {
                    if (!isValidFighterId(msg.fighterId)) return null;
                    out.fighterId = msg.fighterId;
                }
                if (msg.ready !== undefined) {
                    out.ready = !!msg.ready;
                }
                if (msg.arenaId !== undefined) {
                    if (!isValidArenaId(msg.arenaId)) return null;
                    out.arenaId = msg.arenaId;
                }
                return out;
            }

            case 'START_MATCH':
                if (!isValidFighterId(msg.p1FighterId) || !isValidFighterId(msg.p2FighterId)) return null;
                if (!isValidArenaId(msg.arenaId)) return null;
                return {
                    type: 'START_MATCH',
                    p1FighterId: msg.p1FighterId,
                    p2FighterId: msg.p2FighterId,
                    arenaId: msg.arenaId
                };

            case 'GUEST_INPUT': {
                const nums = ['moveX', 'dashDir', 'seqJump', 'seqPunch', 'seqKick', 'seqKiTap', 'seqDash', 'seqSuper'];
                for (let i = 0; i < nums.length; i++) {
                    const k = nums[i];
                    if (msg[k] !== undefined && !Number.isFinite(msg[k])) return null;
                }
                return {
                    type: 'GUEST_INPUT',
                    moveX: Math.max(-1, Math.min(1, Number(msg.moveX) || 0)),
                    crouch: !!msg.crouch,
                    guard: !!msg.guard,
                    chargeHold: !!msg.chargeHold,
                    dashDir: msg.dashDir === -1 ? -1 : 1,
                    seqJump: Math.max(0, Math.floor(Number(msg.seqJump) || 0)),
                    seqPunch: Math.max(0, Math.floor(Number(msg.seqPunch) || 0)),
                    seqKick: Math.max(0, Math.floor(Number(msg.seqKick) || 0)),
                    seqKiTap: Math.max(0, Math.floor(Number(msg.seqKiTap) || 0)),
                    seqDash: Math.max(0, Math.floor(Number(msg.seqDash) || 0)),
                    seqSuper: Math.max(0, Math.floor(Number(msg.seqSuper) || 0))
                };
            }

            case 'HOST_STATE':
                if (!Number.isFinite(msg.tick) || typeof msg.p1 !== 'object' || typeof msg.p2 !== 'object') return null;
                return msg;

            default:
                return null;
        }
    }

    function handleData(raw, myToken) {
        if (myToken !== sessionToken) return;
        let msg = null;
        try {
            msg = sanitizeIncomingMessage(raw);
        } catch (e) {
            return;
        }
        if (!msg) return;

        lastRxTime = Date.now();

        if (msg.type === 'PING') {
            send({ type: 'PONG', ts: msg.ts });
            return;
        }
        if (msg.type === 'PONG') {
            pingMs = Math.max(1, Math.min(999, Date.now() - msg.ts));
            if (callbacks && typeof callbacks.onPing === 'function') {
                try { callbacks.onPing(pingMs); } catch (e) {}
            }
            return;
        }
        if (msg.type === 'LEAVE_ROOM') {
            const cb = callbacks;
            intentionalClose = true;
            destroyPeerAndConn();
            if (cb && typeof cb.onDisconnect === 'function') {
                try { cb.onDisconnect('leave', '👋 O teu amigo saiu da sala.'); } catch (e) {}
            }
            return;
        }

        if (callbacks && typeof callbacks.onMessage === 'function') {
            try { callbacks.onMessage(msg); } catch (e) {}
        }
    }

    function wireActiveConnection(activeConn, myToken) {
        activeConn.on('data', function (data) {
            handleData(data, myToken);
        });

        activeConn.on('close', function () {
            if (myToken !== sessionToken) return;
            const wasConnected = connected;
            const wasIntentional = intentionalClose;
            const cb = callbacks;
            destroyPeerAndConn();
            if (wasConnected && !wasIntentional && cb && typeof cb.onDisconnect === 'function') {
                try { cb.onDisconnect('close', '📡 A ligação com o teu amigo desligou-se!'); } catch (e) {}
            }
        });

        activeConn.on('error', function () {
            if (myToken !== sessionToken) return;
            const wasConnected = connected;
            const wasIntentional = intentionalClose;
            const cb = callbacks;
            destroyPeerAndConn();
            if (wasConnected && !wasIntentional && cb && typeof cb.onDisconnect === 'function') {
                try { cb.onDisconnect('error', '📡 A ligação com o teu amigo desligou-se!'); } catch (e) {}
            }
        });
    }

    function rejectBusyConnection(extraConn) {
        const sendBusy = function () {
            try { extraConn.send({ type: 'ROOM_BUSY' }); } catch (e) {}
            setTimeout(function () {
                try { extraConn.close(); } catch (e) {}
            }, 150);
        };
        if (extraConn.open) {
            sendBusy();
        } else {
            extraConn.on('open', sendBusy);
        }
    }

    function joinOpenRoom(roomSlug, cbs) {
        disconnect();
        callbacks = cbs || {};
        intentionalClose = false;

        if (!checkPeerAvailable()) return;
        if (!isValidOpenSlug(roomSlug)) {
            emitError('Sala aberta inválida.');
            return;
        }

        const myToken = ++sessionToken;
        let slot = 1;
        let retriedCurrentSlot = false;

        function trySlot() {
            if (myToken !== sessionToken) return;
            if (slot > MAX_OPEN_SLOTS) {
                destroyPeerAndConn();
                emitError('Esta sala está cheia de momento! Escolhe outra Sala Aberta ou cria uma Sala Privada de 4 dígitos.');
                return;
            }

            const hostPeerId = 'vk-v1-open-' + roomSlug + '-' + slot;
            emitStatus('🔍 A procurar adversário na arena ' + slot + '...');

            let hostPeer;
            try {
                hostPeer = new window.Peer(hostPeerId, PEER_OPTS);
            } catch (e) {
                emitError('Erro ao iniciar ligação online. Verifica a internet ou joga os modos locais!');
                return;
            }
            peer = hostPeer;

            let handedOffToGuest = false;

            hostPeer.on('open', function () {
                if (myToken !== sessionToken) {
                    try { hostPeer.destroy(); } catch (e) {}
                    return;
                }
                role = 'host';
                emitStatus('⏳ À espera de um adversário na Sala...');
                if (callbacks && typeof callbacks.onHosting === 'function') {
                    try { callbacks.onHosting({ roomSlug: roomSlug, slot: slot, code: null }); } catch (e) {}
                }
            });

            hostPeer.on('connection', function (incoming) {
                if (myToken !== sessionToken) {
                    rejectBusyConnection(incoming);
                    return;
                }
                if (conn) {
                    rejectBusyConnection(incoming);
                    return;
                }
                conn = incoming;
                const onOpenHostConn = function () {
                    if (myToken !== sessionToken) return;
                    connected = true;
                    try {
                        conn.send({ type: 'WELCOME', roomSlug: roomSlug, slot: slot });
                    } catch (e) {}
                    wireActiveConnection(conn, myToken);
                    startHeartbeat(myToken);
                    if (callbacks && typeof callbacks.onConnected === 'function') {
                        try { callbacks.onConnected({ role: 'host', roomSlug: roomSlug, slot: slot, code: null }); } catch (e) {}
                    }
                };
                if (conn.open) {
                    onOpenHostConn();
                } else {
                    conn.on('open', onOpenHostConn);
                }
            });

            hostPeer.on('error', function (err) {
                if (myToken !== sessionToken || handedOffToGuest) return;
                const errType = err && err.type ? err.type : '';

                if (errType === 'unavailable-id') {
                    handedOffToGuest = true;
                    try { hostPeer.destroy(); } catch (e) {}
                    if (peer === hostPeer) peer = null;
                    connectAsGuestToOpenSlot(hostPeerId);
                } else if (errType === 'network' || errType === 'server-error' || errType === 'socket-error' || errType === 'socket-closed' || errType === 'browser-incompatible') {
                    destroyPeerAndConn();
                    emitError('Sem ligação ao servidor Online. Verifica a internet ou experimenta a Torre de Campeões, CPU ou 2 Jogadores!');
                }
            });
        }

        function connectAsGuestToOpenSlot(hostPeerId) {
            if (myToken !== sessionToken) return;
            emitStatus('⚡ Adversário encontrado! A ligar...');

            let guestPeer;
            try {
                guestPeer = new window.Peer(undefined, PEER_OPTS);
            } catch (e) {
                emitError('Erro ao iniciar ligação online.');
                return;
            }
            peer = guestPeer;
            let settled = false;

            function cleanupGuestPeer() {
                if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
                try { guestPeer.destroy(); } catch (e) {}
                if (peer === guestPeer) peer = null;
                conn = null;
            }

            function advanceNextSlot() {
                if (settled || myToken !== sessionToken) return;
                settled = true;
                cleanupGuestPeer();
                retriedCurrentSlot = false;
                slot += 1;
                trySlot();
            }

            function retrySameSlotOrAdvance() {
                if (settled || myToken !== sessionToken) return;
                settled = true;
                cleanupGuestPeer();
                if (!retriedCurrentSlot) {
                    retriedCurrentSlot = true;
                    const delay = 350 + Math.floor(Math.random() * 351);
                    emitStatus('🔄 A sincronizar entrada na sala...');
                    retryTimer = setTimeout(function () {
                        retryTimer = null;
                        trySlot();
                    }, delay);
                } else {
                    retriedCurrentSlot = false;
                    slot += 1;
                    trySlot();
                }
            }

            guestPeer.on('open', function () {
                if (myToken !== sessionToken || settled) return;
                let outConn;
                try {
                    outConn = guestPeer.connect(hostPeerId, { reliable: true });
                } catch (e) {
                    advanceNextSlot();
                    return;
                }
                conn = outConn;

                connectTimer = setTimeout(function () {
                    advanceNextSlot();
                }, OPEN_CONNECT_TIMEOUT_MS);

                outConn.on('data', function (raw) {
                    if (myToken !== sessionToken) return;
                    if (!settled) {
                        let msg = null;
                        try { msg = sanitizeIncomingMessage(raw); } catch (e) { return; }
                        if (!msg) return;
                        if (msg.type === 'ROOM_BUSY') {
                            advanceNextSlot();
                            return;
                        }
                        if (msg.type === 'WELCOME') {
                            settled = true;
                            if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
                            role = 'guest';
                            connected = true;
                            wireActiveConnection(outConn, myToken);
                            startHeartbeat(myToken);
                            if (callbacks && typeof callbacks.onConnected === 'function') {
                                try { callbacks.onConnected({ role: 'guest', roomSlug: roomSlug, slot: slot, code: null }); } catch (e) {}
                            }
                            return;
                        }
                    } else {
                        // Already wired by wireActiveConnection
                    }
                });

                outConn.on('error', function () {
                    if (!settled) advanceNextSlot();
                });

                outConn.on('close', function () {
                    if (!settled) advanceNextSlot();
                });
            });

            guestPeer.on('error', function (err) {
                if (myToken !== sessionToken || settled) return;
                const errType = err && err.type ? err.type : '';
                if (errType === 'peer-unavailable') {
                    retrySameSlotOrAdvance();
                } else if (errType === 'network' || errType === 'server-error' || errType === 'socket-error' || errType === 'socket-closed') {
                    settled = true;
                    destroyPeerAndConn();
                    emitError('Sem ligação ao servidor Online. Verifica a internet ou joga os modos locais!');
                } else {
                    advanceNextSlot();
                }
            });
        }

        trySlot();
    }

    function createPrivateRoom(cbs) {
        disconnect();
        callbacks = cbs || {};
        intentionalClose = false;

        if (!checkPeerAvailable()) return;

        const myToken = ++sessionToken;
        let attempts = 0;

        function attemptCreate() {
            if (myToken !== sessionToken) return;
            attempts += 1;
            if (attempts > 5) {
                destroyPeerAndConn();
                emitError('Não foi possível criar uma sala privada agora. Tenta novamente!');
                return;
            }

            const code = String(Math.floor(1000 + Math.random() * 9000));
            const hostPeerId = 'vk-v1-priv-' + code;
            emitStatus('🔐 A criar sala privada...');

            let hostPeer;
            try {
                hostPeer = new window.Peer(hostPeerId, PEER_OPTS);
            } catch (e) {
                emitError('Erro ao iniciar ligação online.');
                return;
            }
            peer = hostPeer;

            hostPeer.on('open', function () {
                if (myToken !== sessionToken) {
                    try { hostPeer.destroy(); } catch (e) {}
                    return;
                }
                role = 'host';
                emitStatus('⏳ Partilha o código com o teu amigo!');
                if (callbacks && typeof callbacks.onHosting === 'function') {
                    try { callbacks.onHosting({ code: code, roomSlug: null, slot: 1 }); } catch (e) {}
                }
            });

            hostPeer.on('connection', function (incoming) {
                if (myToken !== sessionToken || conn) {
                    rejectBusyConnection(incoming);
                    return;
                }
                conn = incoming;
                const onOpenHostConn = function () {
                    if (myToken !== sessionToken) return;
                    connected = true;
                    try { conn.send({ type: 'WELCOME', code: code }); } catch (e) {}
                    wireActiveConnection(conn, myToken);
                    startHeartbeat(myToken);
                    if (callbacks && typeof callbacks.onConnected === 'function') {
                        try { callbacks.onConnected({ role: 'host', code: code, roomSlug: null, slot: 1 }); } catch (e) {}
                    }
                };
                if (conn.open) {
                    onOpenHostConn();
                } else {
                    conn.on('open', onOpenHostConn);
                }
            });

            hostPeer.on('error', function (err) {
                if (myToken !== sessionToken) return;
                const errType = err && err.type ? err.type : '';
                if (errType === 'unavailable-id') {
                    try { hostPeer.destroy(); } catch (e) {}
                    if (peer === hostPeer) peer = null;
                    attemptCreate();
                } else if (errType === 'network' || errType === 'server-error' || errType === 'socket-error' || errType === 'socket-closed') {
                    destroyPeerAndConn();
                    emitError('Sem ligação ao servidor Online. Verifica a internet ou joga os modos locais!');
                }
            });
        }

        attemptCreate();
    }

    function joinPrivateRoom(code4, cbs) {
        disconnect();
        callbacks = cbs || {};
        intentionalClose = false;

        if (!checkPeerAvailable()) return;

        const cleanCode = String(code4 || '').replace(/\D/g, '');
        if (!/^\d{4}$/.test(cleanCode)) {
            emitError('Introduz um código válido de 4 dígitos!');
            return;
        }

        const myToken = ++sessionToken;
        const targetId = 'vk-v1-priv-' + cleanCode;
        emitStatus('🔑 A entrar na sala ' + cleanCode + '...');

        let guestPeer;
        try {
            guestPeer = new window.Peer(undefined, PEER_OPTS);
        } catch (e) {
            emitError('Erro ao iniciar ligação online.');
            return;
        }
        peer = guestPeer;
        let settled = false;

        function failJoin(msg) {
            if (settled || myToken !== sessionToken) return;
            settled = true;
            destroyPeerAndConn();
            emitError(msg);
        }

        guestPeer.on('open', function () {
            if (myToken !== sessionToken || settled) return;
            let outConn;
            try {
                outConn = guestPeer.connect(targetId, { reliable: true });
            } catch (e) {
                failJoin('Não foi possível ligar à sala ' + cleanCode + '.');
                return;
            }
            conn = outConn;

            connectTimer = setTimeout(function () {
                failJoin('Tempo esgotado! Confirma o código de 4 dígitos com o teu amigo.');
            }, PRIV_CONNECT_TIMEOUT_MS);

            outConn.on('data', function (raw) {
                if (myToken !== sessionToken || settled) return;
                let msg = null;
                try { msg = sanitizeIncomingMessage(raw); } catch (e) { return; }
                if (!msg) return;

                if (msg.type === 'ROOM_BUSY') {
                    failJoin('Esta sala privada já tem 2 jogadores!');
                    return;
                }
                if (msg.type === 'WELCOME') {
                    settled = true;
                    if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
                    role = 'guest';
                    connected = true;
                    wireActiveConnection(outConn, myToken);
                    startHeartbeat(myToken);
                    if (callbacks && typeof callbacks.onConnected === 'function') {
                        try { callbacks.onConnected({ role: 'guest', code: cleanCode, roomSlug: null, slot: 1 }); } catch (e) {}
                    }
                }
            });

            outConn.on('error', function () {
                if (!settled) failJoin('Não foi possível ligar à sala ' + cleanCode + '.');
            });

            outConn.on('close', function () {
                if (!settled) failJoin('A sala foi fechada antes de concluir a ligação.');
            });
        });

        guestPeer.on('error', function (err) {
            if (myToken !== sessionToken || settled) return;
            const errType = err && err.type ? err.type : '';
            if (errType === 'peer-unavailable') {
                failJoin('Sala ' + cleanCode + ' não encontrada! Verifica o código com o teu amigo.');
            } else {
                failJoin('Sem ligação ao servidor Online. Verifica a internet ou joga os modos locais!');
            }
        });
    }

    function send(msg) {
        if (!connected || !conn || !conn.open) return false;
        try {
            conn.send(msg);
            return true;
        } catch (e) {
            return false;
        }
    }

    function leaveRoom() {
        intentionalClose = true;
        if (connected && conn && conn.open) {
            try { conn.send({ type: 'LEAVE_ROOM' }); } catch (e) {}
        }
        sessionToken += 1;
        setTimeout(function () {
            destroyPeerAndConn();
        }, 60);
        // Immediately mark disconnected for caller
        connected = false;
        role = null;
        clearTimers();
    }

    function disconnect() {
        intentionalClose = true;
        sessionToken += 1;
        destroyPeerAndConn();
    }

    function getRole() {
        return role;
    }

    function getPingMs() {
        return pingMs;
    }

    function isConnected() {
        return connected;
    }

    window.VK.Net = {
        joinOpenRoom: joinOpenRoom,
        createPrivateRoom: createPrivateRoom,
        joinPrivateRoom: joinPrivateRoom,
        send: send,
        leaveRoom: leaveRoom,
        disconnect: disconnect,
        getRole: getRole,
        getPingMs: getPingMs,
        isConnected: isConnected
    };
})();
