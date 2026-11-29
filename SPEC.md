# SPEC.md — Vice Kombat

Especificação funcional e técnica autossuficiente para o desenvolvimento do jogo **Vice Kombat**, integrado no catálogo **Estúdio de Jogos do Vicente — Arcade 3D**.

---

## 1. Visão Geral, Contexto e Adequação à Idade

- **Repositório:** `vice_games` (site estático HTML/JS alojado em GitHub Pages, zero *build step*).
- **Idioma obrigatório:** **Português de Portugal (PT-PT)** em toda a interface, menus, botões, legendas de controlos, mensagens de ligação online, anúncios de ronda e catálogo (ex.: *ecrã*, *telemóvel*, *rato*, *sala*, *ronda*, *pontapé*, *defesa*, *desforra*, *a aguardar adversário*).
- **Público-alvo:** Crianças de **8 anos**. O jogo funde a estrutura clássica e a emoção de **Mortal Kombat** (combates à melhor de 3 rondas, **Torre de Campeões**, poder de congelar e momento final **"FINALIZA-O!"**) com guerreiros 3D de cabelos espetados, auras flamejantes, transformações e poderes de energia ao estilo **Dragon Ball** — com suporte para **Multiplayer Online 1v1 em computadores e telemóveis diferentes**.
- **Regras invioláveis de adequação à idade e segurança online:**
  1. **Zero sangue, zero mutilações, zero violência gráfica ou macabra:** todos os impactos usam faíscas elétricas, ondas de choque luminosas, partículas néon e vibração de câmara (*screen-shake*).
  2. **Momento "FINALIZA-O!" 100% estilo Anime / Cartoon:** sem morte nem violência realista; o golpe final lança um super ataque luminoso cinematográfico que projeta o rival para o céu até brilhar como uma estrela distante (`"🌟 SUPER K.O. ÉPICO!"`), aparecendo depois sentado/tonto com estrelinhas a rodar sobre a cabeça no ecrã `MATCH_OVER`.
  3. **Zero chat de texto, zero chat de voz e zero nomes livres (nicknames ou nomes de sala digitados):** elimina por completo qualquer risco de palavrões, *bullying* ou contacto impróprio no modo online. Os jogadores são identificados exclusivamente como **`JOGADOR 1`** e **`JOGADOR 2`** e pelo nome oficial do lutador escolhido.
  4. **Comunicação online restrita a 3 reações pré-definidas:** no fim da partida existem apenas 3 botões fixos seguros (`"🔥 Boa luta!"`, `"⚡ Que poder!"`, `"🥊 Desforra!"`), validados por *whitelist* estrita.
  5. **Zero frustração punitiva:** *input buffer* de `140 ms`, possibilidade de repetir qualquer degrau da Torre sem perder progresso e desforra online rápida sem sair da sala (1 clique por jogador).

---

## 2. Arquitetura Técnica e Estrutura de Ficheiros

### 2.1 Restrições Técnicas
- **Sem *build step*** (sem Webpack, Vite, npm ou TypeScript).
- **Compatibilidade dupla:**
  - Os modos locais (**Torre de Campeões**, **Luta Rápida vs. CPU** e **2 Jogadores no Mesmo PC**) devem funcionar a 100% tanto em HTTPS (GitHub Pages) como abertos localmente via `file://`.
  - O modo **Online 1v1 (PeerJS / WebRTC)** funciona em HTTPS (GitHub Pages) e `http://localhost`; se aberto sem internet ou se o servidor de sinalização PeerJS estiver inacessível, deve capturar o erro de forma limpa e mostrar aviso amigável em PT-PT sugerindo os modos locais.
  - **Obrigatório:** usar scripts clássicos (`<script src="js/..."></script>`) partilhando o namespace global `window.VK = window.VK || {}`. **NÃO usar** `<script type="module">` (bloqueado por CORS em `file://`).
- **Dependências CDN obrigatórias:**
  - `Tailwind CSS`: `https://cdn.tailwindcss.com`
  - `Google Fonts`: `Chakra Petch` (pesos `600;700`, títulos arcade/HUD) e `Outfit` (pesos `400;600;700;800`, texto legível)
  - `Three.js r128`: `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`
  - `PeerJS 1.5.4`: `https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js`
- **Zero assets externos obrigatórios:** modelos 3D esculpidos proceduralmente em Three.js, texturas faciais/superfícies geradas via `THREE.CanvasTexture` e toda a música/efeitos sonoros sintetizados via **Web Audio API** (`audio.js`).

### 2.2 Estrutura de Ficheiros e Ordem de Carregamento

```text
/ (raiz do repositório)
├── index.html                        # Catálogo principal (ATUALIZAR filtro + cartão Vice Kombat)
├── SPEC.md                           # Esta especificação
└── jogos/
    └── vice_kombat/
        ├── index.html                # Estrutura DOM: Canvas 3D, Menus, Salas Online, Torre, Seleção, HUD e Controlos Táteis
        └── js/
            ├── config.js             # window.VK.Config
            ├── audio.js              # window.VK.Audio
            ├── fighters.js           # window.VK.Fighters
            ├── arenas.js             # window.VK.Arenas
            ├── net.js                # window.VK.Net
            ├── ai.js                 # window.VK.AI
            └── game.js               # window.VK.Game (bootstrap + loop principal)
```

**Ordem exata de `<script>` no final de `jogos/vice_kombat/index.html`:**
1. `three.min.js`
2. `peerjs.min.js`
3. `js/config.js`
4. `js/audio.js`
5. `js/fighters.js`
6. `js/arenas.js`
7. `js/net.js`
8. `js/ai.js`
9. `js/game.js`

### 2.3 Contrato Interno entre Módulos (`window.VK`)

1. **`VK.Config`**:
   - `FIGHTERS`: array/mapa com as definições completas dos 6 lutadores (`id`, `name`, `title`, `scale`, `walkSpeed`, `palette`, `altPalette`, `hairStyle`, `special`, `finisher`).
   - `ARENAS`: definições das 3 arenas (`temple`, `volcano`, `neon_ring`).
   - `TOWER_ARENAS`: array fixo de 5 arenas para os 5 degraus da Torre (`['neon_ring', 'temple', 'volcano', 'temple', 'volcano']`).
   - `OPEN_ROOMS`: as 4 salas abertas de 1 clique (`kame`, `meteoro`, `relampago`, `galaxia`).
   - `COMBAT`: constantes numéricas de gravidade, hurtboxes, velocidades, `inputBufferMs: 140`, timings, alcances, danos, *hitstun*, *blockstun*, *wakeUpInvuln*, e ganhos de Ki.
   - `REACTIONS`: mapa fechado `{ gg: '🔥 Boa luta!', wow: '⚡ Que poder!', rematch: '🥊 Desforra!' }`.
2. **`VK.Audio`**:
   - `unlock()`: cria ou retoma `AudioContext` com segurança dentro de `try/catch` na primeira interação do utilizador.
   - `setMuted(bool)`, `isMuted()`, `setMusicMode(mode)` (`'menu' | 'battle' | 'victory' | 'none'`).
   - `playSfx(type)`: `'uiClick'`, `'uiConfirm'`, `'punch'`, `'heavyHit'`, `'block'`, `'jump'`, `'doubleJump'`, `'dash'`, `'kiBlast'`, `'transform'`, `'beam'`, `'teleport'`, `'electric'`, `'freeze'`, `'iceShatter'`, `'ko'`, `'finishHim'`, `'finisherExplosion'`, `'victory'`.
   - `setChargeSound(slot, active, kiNorm)`: liga/desliga e atualiza em tempo real o som contínuo ascendente de carregamento de aura de Ki para `'p1'` ou `'p2'`, modulando a frequência proporcionalmente a `kiNorm` (`0.0..1.0`).
3. **`VK.Fighters`**:
   - `createFighterMesh(fighterId, useAltPalette)`: constrói e devolve `{ root, parts, auraGroup, icePrisonMesh, dizzyStarsGroup, setTransformed(bool), setFrozen(bool), setDizzy(bool), updateVisuals(state, dt, time) }`.
   - Gere poses e interpolação suave das 25 animações procedurais (`idle`, `walk`, `jump`, `doubleJump`, `crouch`, `dash`, `guard`, `charge`, `punch1`, `punch2`, `punch3`, `lowPunch`, `airPunch`, `kick`, `lowKick`, `airKick`, `kiShot`, `superCast`, `hit`, `knockdown`, `frozen`, `dizzy`, `victory`, `defeatedSit`, `finisherPose`, `launchedStar`).
4. **`VK.Arenas`**:
   - `buildArena(scene, arenaId)`: limpa a arena anterior, configura luzes/céu/nevoeiro e constrói o cenário 3D selecionado (`'temple' | 'volcano' | 'neon_ring'`).
   - `updateArena(dt, time, intensity)`: anima nuvens, lava/relâmpagos ou holofotes/público nas bancadas.
   - Sistema de efeitos visuais 3D (`VFX`): `spawnHitSparks(x, y, color, isHeavy)`, `spawnShockwave(x, y, color, radius)`, `spawnDashTrail(x, y, color, facing)`, `spawnTeleportFlash(x, y, color)`, `spawnBeam(originX, originY, facing, color, coreColor, height, duration)`, `spawnStarTwinkle(x, y, color)`, `updateVfx(dt)` e renderização dos projéteis ativos.
5. **`VK.Net`**:
   - `joinOpenRoom(roomSlug, callbacks)`: executa o algoritmo de auto-matchmaking P2P de 1 clique.
   - `createPrivateRoom(callbacks)`: gera código numérico de 4 dígitos e aguarda ligação.
   - `joinPrivateRoom(code4, callbacks)`: liga como Jogador 2 ao código de 4 dígitos.
   - `send(msg)`, `leaveRoom()` (envia `{ type: 'LEAVE_ROOM' }` antes de fechar), `disconnect()`, `getRole()` (`'host' | 'guest' | null`), `getPingMs()`, `isConnected()`.
6. **`VK.AI`**:
   - `createController(difficulty)` (`'easy' | 'medium' | 'hard'`): devolve controlador com `computeInput(self, opponent, projectiles, combatState, dt)` produzindo exatamente a mesma estrutura de input de um jogador humano.
   - `buildTowerLadder(playerFighterId)`: gera os 5 adversários ordenados da **Torre de Campeões** (com arena e dificuldade associadas a cada degrau).
7. **`VK.Game`**:
   - Gere máquina de estados de ecrãs, `localStorage`, cena Three.js, câmara dinâmica 2.5D, motor determinístico de combate, sincronização online Host/Guest, HUD, controlos PC (1J e 2J) e controlos táteis em diamante.

### 2.4 Integração no Catálogo (`index.html` da raiz)
1. **Barra de Filtros (`#filter-bar` em `index.html`):**
   - Adicionar um 4.º botão de filtro com `data-filter="combate"` e texto `"Combate"`, usando exatamente as mesmas classes e comportamento de alternância dos filtros `"Todos"`, `"Aventura"` e `"Desporto"`.
2. **Array `JOGOS` em `index.html`:**
   - Inserir imediatamente antes do objeto `"Próximo Grande Jogo 3D"` (`emBreve: true`):
     - `titulo`: `"Vice Kombat"`
     - `categoria`: `"combate"`
     - `categoriaLabel`: `"Combate 3D • Online 1v1"`
     - `arquivo`: `"jogos/vice_kombat/index.html"`
     - `emoji`: `"🥊"`
     - `gradiente`: `"from-red-600 via-orange-500 to-indigo-900"`
     - `corBotao`: `"bg-orange-400 hover:bg-orange-300 text-slate-950 shadow-orange-500/25"`
     - `corBordaHover`: `"hover:border-orange-400/60"`
     - `descricao`: `"Entra na arena 3D com 6 guerreiros estilo Dragon Ball! Carrega a tua aura para te transformares, lança Super Poderes épicos, sobe na Torre de Campeões ou desafia amigos online no PC e telemóvel!"`
     - `controlosPC`: `"WASD / Setas mover e saltar • J Soco • K Pontapé • U Energia Ki • L Defesa/Dash • Espaço Super"`
     - `controlosMobile`: `"Joystick à esquerda • Diamante de 4 botões (Soco, Pontapé, Ki, Defesa) + Botão SUPER"`
     - `emBreve`: `false`
3. **Navegação de regresso:** dentro de `jogos/vice_kombat/index.html`, incluir botão **"🏠 Catálogo"** no Menu Principal e no Menu de Pausa apontando para `../../index.html`.

---

## 3. Elenco de 6 Lutadores 3D e Transformação (`config.js` & `fighters.js`)

### 3.1 Regras Globais, Proporções 3D e Animações
- **Desbloqueio total imediato:** todos os **6 lutadores** estão desbloqueados desde o início em todos os modos (garantindo paridade total no Online).
- **Proporções 3D de Referência (escala base `1.00`, altura total `2.15 u` da sola dos pés ao topo do crânio, excluindo espigões de cabelo):**
  - `hips` em `y = 1.04 u` (raiz de movimento vertical/inclinação do tronco).
  - Pernas (`thighL/R` comprimento `0.42 u`, `shinL/R` comprimento `0.42 u`, `footL/R` altura `0.20 u`, largura `0.18 u`, comprimento `0.34 u`).
  - Tronco (`torso`: largura `0.54 u`, altura `0.55 u`, profundidade `0.30 u` com faixa/cinto de 2 fitas traseiras animadas).
  - Braços (`upperArmL/R` `0.32 u`, `forearmL/R` `0.30 u`, `fistL/R` esfera `r = 0.10 u` com bracelete/luva).
  - Cabeça (`head`: esfera/elipsoide `r = 0.21 u` centrada em `y = 1.94 u`) com rosto anime em `THREE.CanvasTexture` (`128×128px`: sobrancelhas angulares determinadas, olhos expressivos, nariz/boca simples; quando transformado, íris pintadas/emissivas na cor da aura).
  - **Cabelo Espetado (`hairGroup`):** `9` a `14` cones (`ConeGeometry` achatada/inclinada) com alturas entre `0.26 u` e `0.52 u`, dispostos radialmente acima/atrás da cabeça conforme o `hairStyle` de cada lutador (`spiky_open`, `spiky_tall`, `spiky_wild_back`, `spiky_sharp`, `spiky_crystal`, `spiky_titan`).
  - **Acessorios específicos:** ombreiras de armadura (`vex`), colete aberto (`pyro`), cachecol ciano (`zen`), máscara facial + ombreiras de cristal (`glacius`), colar dourado + tronco `1.22×` mais largo (`brok`).
- **Curvas de Animação Procedural (`updateVisuals`):** todas as rotações das articulações interpolam suavemente (`lerp` com fator `1 - Math.exp(-18 * dt)`) para a pose-alvo do estado atual (`idle` com respiração senoidal, `walk` ciclo de pernas/braços a `9 rad/s`, `crouch` `hips.y = 0.62`, `punch1/2/3` extensão alternada de braço + rotação de tronco, `kick/lowKick/airKick` extensão de perna a `80°–115°`, `guard` braços cruzados à frente do rosto, `charge` punhos cerrados junto às ancas + corpo a vibrar, `knockdown` corpo deitado em `y = 0.22`, `defeatedSit` sentado no chão em `y = 0.36` com pernas esticadas para a frente, tronco ligeiramente caído e 3 estrelinhas douradas a orbitar a cabeça).
- **Regra de Lutadores Repetidos (*Mirror Match*):**
  - Se `p1.fighterId === p2.fighterId`, o **Jogador 2** equipa automaticamente `altPalette` no traje/armadura, mantendo o estilo de cabelo da personagem.

### 3.2 Transformação Automática "Super Guerreiro" (`Ki === 100`)
- Sempre que o Ki de um lutador sobe de `< 100` para **`100.0`**:
  1. `isTransformed` passa imediatamente a `true`.
  2. Dispara onda de choque circular 3D na cor transformada + SFX `'transform'` + micro-vibração de câmara.
  3. O material do cabelo muda para `hairTransformedHex` com `emissive` forte (`emissiveIntensity = 0.65`), os olhos brilham e acende-se a **Aura Flamejante 3D** contínua à volta do corpo.
  4. Enquanto `isTransformed === true`, o lutador recebe **`+10%` de velocidade de movimento** e **`+10%` de dano nos golpes físicos e Esferas de Ki** (arredondado com `Math.round()`).
  5. Ao executar o **Super Poder** (que consome os `100` de Ki), o lutador mantém o visual transformado até ao fim da animação do Super Poder e regressa depois à forma base (`isTransformed = false`).

### 3.3 Tabela Detalhada dos 6 Lutadores e Mecânica Exata dos 6 Super Poderes

| ID | Nome & Título | Escala | Vel. Base | Cabelo Base → Transformado (100% Ki) | Traje Principal (`palette`) | Traje Alternativo P2 (`altPalette`) | Super Poder (`100` Ki) — Especificação Mecânica Exata |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- | :--- |
| `kairo` | **Kairo**<br>*Guerreiro Solar* | `1.00` | `6.8 u/s` | `spiky_open`:<br>`#111827` → **`#facc15`**<br>Aura: `#fde047` | Quimono `#1d4ed8`, interior/faixa `#f97316`, botas `#1e3a8a` | Quimono `#dc2626`, interior `#0f172a`, faixa `#38bdf8` | **Canhão Solar Kame:** Carrega `0.28s` junto à cintura; dispara feixe horizontal contínuo durante `0.55s` (`alcance 24 u`, centro `y = 1.15 u`, caixa vertical `y ∈ [0.60, 1.70]` — **dá para saltar por cima!**). Aplica **4 ticks de `7` dano** espaçados de `0.12s` (**`28` dano total**; se defendido: `2` dano × 4 = `8`). |
| `vex` | **Vex**<br>*Príncipe Cósmico* | `0.98` | `7.1 u/s` | `spiky_tall`:<br>`#1e3a8a` → **`#22d3ee`**<br>Aura: `#38bdf8` | Armadura `#f8fafc`, ombreiras `#eab308`, fato `#1e293b` | Armadura `#1e1b4b`, ombreiras `#c084fc`, fato `#0f172a` | **Tempestade Galáctica:** Eleva-se a `y = 2.6 u` em `0.22s` e permanece suspenso `0.60s` (com *super armor* durante o disparo) lançando **6 esferas `#a855f7`** com intervalo de `0.08s` (`vel = 16 u/s`, raio `0.38 u`, ângulos descendentes entre `-25°` e `-55°` dirigidos ao rival). **`5` dano por esfera** (total até **`30` dano**). Após `0.60s`, cai com gravidade normal. |
| `pyro` | **Pyro**<br>*Punho Vulcânico* | `1.02` | `7.0 u/s` | `spiky_wild_back`:<br>`#7f1d1d` → **`#ff4500`**<br>Aura: `#fb923c` | Colete `#18181b` + `#f59e0b`, calças `#b91c1c`, punhos `#f97316` | Colete `#f8fafc` + `#ef4444`, calças `#312e81`, punhos `#facc15` | **Impacto Meteoro:** Desaparece `0.14s` (invulnerável) e reaparece em `targetX = clamp(opp.x - opp.facing * 1.4, -10.8, 10.8)` (se `|targetX - opp.x| < 1.0` junto ao canto, reaparece no lado livre `clamp(opp.x + opp.facing * 1.4, -10.8, 10.8)` e vira-se para o rival). Executa gancho explosivo (`active 0.16s`, alcance `2.2 u`, **`29` dano**, lança o rival com `vx = facing * 6.5 u/s, vy = 11.5 u/s` em *knockdown*). |
| `zen` | **Zen**<br>*Mestre Relâmpago* | `1.00` | `7.2 u/s` | `spiky_sharp`:<br>`#94a3b8` → **`#ffffff`**<br>Aura: `#22d3ee` | Traje `#0f172a`, linhas/cachecol `#06b6d4` | Traje `#3b0764`, linhas/cachecol `#34d399` | **Duplo Disco Trovão:** Dispara **2 discos rotativos elétricos com intervalo de `0.18s`** (`vel = 21 u/s`, raio `0.50 u`, alcance máximo `24 u` até `|x| > 13`): 1.º disco baixo a `y = 0.85 u` e 2.º disco alto a `y = 1.85 u` (este passa por cima de quem agachar). **`14` dano cada** (total **`28` dano**). |
| `glacius` | **Glacius**<br>*Ninja Zero Absoluto* | `1.01` | `6.7 u/s` | `spiky_crystal`:<br>`#0369a1` → **`#67e8f9`**<br>Aura: `#38bdf8` | Túnica `#0284c7`/`#0f172a`, máscara azul, cristais gelo | Túnica `#4338ca`/`#090d16`, máscara `#e0f2fe`, cristais `#a5b4fc` | **Zero Absoluto:** Onda criogénica (`vel = 18 u/s`, raio `0.55 u`, centro `y = 1.05 u`, alcance `14 u`) que **anula/destrói Esferas de Ki normais** no caminho. Inflige **`16` dano** e, se não for defendida, **congela o rival durante `1.8s`** num prisma 3D de gelo (se atingido no ar `y > 0`, cai normalmente com gravidade já dentro do bloco de gelo até `y = 0`). |
| `brok` | **Brok**<br>*Titã Esmeralda* | `1.14` | `6.1 u/s` | `spiky_titan`:<br>`#0f172a` → **`#4ade80`**<br>Aura: `#22c55e` | Tronco largo, colar `#fbbf24`, calças `#f1f5f9`, faixa `#9333ea` | Colar `#38bdf8`, calças `#1e293b`, faixa `#ef4444` | **Colisão Omega:** Envolve-se em esfera verde (`raio 1.5 u`, centro `y = 1.15 u`) e avança a `15 u/s` até `0.65s`, **destruindo Esferas de Ki normais** (contra outro Super Poder ocorre *trade* normal). **Ao atingir o adversário, a investida termina de imediato** detonando em onda sísmica (**`30` dano**, `vx = facing * 8.5 u/s, vy = 7.5 u/s`, *knockdown*). |

---

## 4. Motor de Combate 2.5D, Golpes e "FINALIZA-O!" (`game.js`)

### 4.1 Espaço da Arena, Hurtboxes e Câmara Dinâmica
- **Plano de combate 2.5D:** `Z = 0`, `X ∈ [-11.5, +11.5]`, `groundY = 0`.
- **Posições iniciais em cada ronda:** Jogador 1 em `X = -4.5` (`facing = +1`), Jogador 2 em `X = +4.5` (`facing = -1`).
- **Geometria exata de Hurtboxes (plano XY, centrada em `fighter.x`, base em `fighter.y`):**
  - **Em pé:** largura `1.05 * scale` (`±0.525 * scale`), altura `2.15 * scale` (`[y, y + 2.15 * scale]`).
  - **Agachado (`crouch`):** largura `1.10 * scale`, altura `1.25 * scale` (`[y, y + 1.25 * scale]`).
- **Pushbox (colisão corpo-a-corpo):** raio horizontal `0.62 u`; os corpos não se atravessam no chão (exceto durante teletransporte de `Pyro` ou quando um lutador salta por cima com `|p1.y - p2.y| > 1.35 u`).
- **Viragem automática:** sempre que `y === 0` e o lutador não está em frames ativos de ataque, `facing = (opponent.x >= self.x) ? 1 : -1`.
- **Câmara 2.5D Inteligente:**
  - `targetX = clamp((p1.x + p2.x) * 0.5, -6.5, 6.5)`, `targetY = 2.1 + Math.max(p1.y, p2.y) * 0.28`.
  - `targetZ = clamp(8.2 + Math.abs(p1.x - p2.x) * 0.42, 8.6, 13.8)`; se `camera.aspect < 1.3`, multiplicar `targetZ` por `1.22` para nunca cortar um lutador em ecrãs estreitos ou verticais.

### 4.2 Movimento Híbrido, Input Buffer e Prioridade de Controlos
- **Gravidade:** `g = -32 u/s²`.
- **Input Buffer (`140 ms`):** qualquer ação discreta (`Soco`, `Pontapé`, `Saltar/Duplo Salto`, `Dash`, `Esfera de Ki`, `Super/Finalizar`) premida nos últimos `0.14s` antes do fim de um *recovery*, *hitstun* ou *blockstun* é guardada com timestamp e executada automaticamente no 1.º frame livre.
- **Salto + Duplo Salto:**
  - 1.º salto (`y === 0`): `vy = 12.8 u/s`, `jumpsUsed = 1`.
  - 2.º salto (`y > 0` e `jumpsUsed === 1`): `vy = 11.2 u/s`, `jumpsUsed = 2`, anel de ar sob os pés + SFX `'doubleJump'`. Ao tocar no chão, `jumpsUsed = 0`.
- **Impulso / Dash de Energia e Regra de Precedência com Defesa Baixa:**
  - **Prioridade explícita:** se `crouch === true` (`↓`/`S` ou joystick `joyY > 0.45`) enquanto `🛡️ Defesa/Dash` é premido, executa sempre **Defesa Baixa** (nunca Dash!).
  - Apenas quando `crouch === false` e há direção lateral (`|moveX| > 0.22`) ao premir `🛡️ Defesa/Dash` (ou duplo toque `←←`/`→→` em `<= 0.24s`), dispara o **Dash**: `vx = dir * 16.5 u/s` durante `0.20s` (`cooldown = 0.55s`), rasto luminoso e invulnerabilidade a Esferas de Ki normais nos primeiros `0.12s`.

### 4.3 Tabela Exata de Golpes, Frame Timings, Hitstun, Blockstun e Ki
- **HP:** inteiro `0..100` (arredondar qualquer multiplicador com `Math.round()`, mín. `1` em ataques normais/bloqueados fora de Morte Súbita).
- **Ki:** `float` `0.0..100.0` (exibido na barra com `Math.floor(ki)`). Ronda 1 começa com `Ki = 25`; rondas seguintes começam com `Math.max(25, Math.round(previousKi * 0.5))`.
- **Comeback Ki:** ao sofrer `damageApplied` de HP, o defensor ganha `damageApplied * 0.5` de Ki.

| Ação | Comando | Startup / Active / Recovery | Alcance / Geometria | Dano Base | Hitstun / Blockstun | Ki | Regras Especiais |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Soco 1 (Jab)** | `👊` (em pé, 1.º) | `0.07s / 0.10s / 0.14s` | `1.75 u` (`y + 1.35`) | `6` | `0.24s` / `0.16s` | `+8` | Encadeia garantidamente para `Soco 2` se premido até `0.42s`. |
| **Soco 2 (Cruzado)** | `👊` (em pé, 2.º) | `0.08s / 0.11s / 0.16s` | `1.85 u` (`y + 1.35`) | `7` | `0.26s` / `0.18s` | `+9` | Encadeia garantidamente para `Soco 3` se premido até `0.42s`. |
| **Soco 3 (Gancho)** | `👊` (em pé, 3.º) | `0.10s / 0.12s / 0.24s` | `2.00 u` (`y + 1.40`) | `10` | `0.34s` / `0.22s` | `+12` | *Knockback* `4.8 u/s` com faísca forte. |
| **Soco Baixo** | `↓ + 👊` (agachado) | `0.06s / 0.09s / 0.12s` | `1.65 u` (`y + 0.75`) | `5` | `0.20s` / `0.14s` | `+6` | Golpe rápido agachado (`lowHit: false`, sem combo 3x). |
| **Soco Aéreo** | `👊` (no ar `y > 0`) | `0.07s / 0.16s / 0.12s` | `1.80 u` (`y + 1.10`) | `8` | `0.26s` / `0.16s` | `+8` | Mantém a trajetória de salto sem mergulho. |
| **Pontapé Circular** | `🦵` (em pé) | `0.12s / 0.14s / 0.24s` | `2.35 u` (`y + 1.20`) | `12` | `0.36s` / `0.24s` | `+12` | Forte alcance horizontal (`knockback = 6.2 u/s`). |
| **Rasteira** | `↓ + 🦵` (agachado) | `0.11s / 0.14s / 0.26s` | `2.45 u` (`y + 0.35`) | `10` | *Knockdown* `0.45s` / `0.22s` | `+10` | `lowHit: true`: só bloqueável com Defesa Baixa (`↓ + 🛡️`). Após *knockdown*, o alvo levanta-se com **`0.35s` de invulnerabilidade de wake-up**. |
| **Pontapé Voador** | `🦵` (no ar `y > 0`) | `0.08s / 0.22s / 0.14s` | `2.10 u` (`y + 0.85`) | `11` | `0.32s` / `0.20s` | `+10` | Mergulho diagonal (`vx = facing * 9.5, vy = -4.5`). |
| **Esfera de Ki** | `✨` (toque `< 0.22s`) | `0.12s` disp. / `0.18s` rec. | Projétil `15 u/s`, `y = 1.15 u`, `r = 0.38 u` | `9` | `0.24s` / `0.16s` | **`-20`** | Atinge em pé e agachado (salta-se por cima ou defende-se). Colisão entre 2 Esferas opostas anula ambas numa explosão! |
| **Carregar Aura** | `✨` (segurar `>= 0.22s`) | Contínuo (cancela em `0s`) | — | — | — | **`+34 / s`** | Apenas no chão; acende aura + partículas + `setChargeSound(slot, true, ki/100)`. |
| **Defesa** | `🛡️` (sem Dash) | Instantâneo | Frontal | — | — | `+4` ao bloquear | Reduz **80% do dano** (`Math.max(1, Math.round(d * 0.2))`, exceto na Morte Súbita onde reduz a **`0`**), anula *knockdown* e impede congelamento. |
| **Super Poder** | `⚡` (`Ki === 100`) | *Super Flash* `0.32s` + exec. | Ver Secção 3.3 | `16–30` | `0.45s` (ou *knockdown* `0.55s` + `0.35s` wake-up) / `0.26s` | **`-100`** | `Glacius`: `16` dano + congela `1.8s`; restantes 5 lutadores: `28–30` dano total. |

- **Regra anti-loop de Congelamento (`Glacius`):** dura `1.8s`. O 1.º golpe recebido enquanto congelado causa `Math.round(dano * 1.25)`, **estilhaça imediatamente o bloco de gelo** (`SFX 'iceShatter'`), liberta o alvo e aplica imunidade a novo congelamento por `4.0s`.

### 4.4 Estrutura de Rondas, Morte Súbita e "FINALIZA-O!"
- **Formato:** Melhor de 3 rondas (**2 vitórias** vencem o combate). Relógio: **`60` segundos** por ronda.
- **Início de ronda (`1.6s`):** anúncio `"RONDA 1"` / `"RONDA 2"` / `"RONDA FINAL"` (`0.9s`) → `"LUTAR!"` (`0.7s`).
- **Fim por Tempo (`timer === 0`):** vence quem tiver maior `HP`.
  - Se `p1.hp === p2.hp` e ainda não estiver `1–1`: ambos ganham `+1` ronda.
  - Se `p1.hp === p2.hp` já em **`1–1`**: entra em **Morte Súbita (`15s`)**:
    1. Reposiciona ambos em `X = ±4.5`, define **`p1.hp = 1` e `p2.hp = 1`** (mantém Ki atual) e mostra banner `"⚡ MORTE SÚBITA! Próximo golpe limpo decide!"`.
    2. Durante a Morte Súbita, **golpes bloqueados causam `0` de dano** (apenas um golpe não defendido vence!).
    3. Quando um jogador acerta o golpe decisivo (e sendo vencedor humano), **dispara normalmente o momento `"FINALIZA-O!"`**. Se os `15s` esgotarem sem golpe decisivo, vence `J1` por desempate técnico (K.O. normal).
- **Momento "FINALIZA-O!" (na ronda que dá a 2.ª vitória a um jogador humano):**
  - **Nota sobre a IA (CPU):** quando o **CPU** vence a ronda decisiva contra o jogador humano, **NÃO** abre a janela `"FINALIZA-O!"` (termina em K.O. amigável direto para evitar frustração a crianças de 8 anos).
  - Quando um **jogador humano** (em Solo, 2J Local ou Online) reduz o adversário a `HP <= 0` na ronda decisiva:
    1. O derrotado fica em `HP = 1` no estado **`DIZZY`** em pé (`y = 0`) com **3 estrelinhas douradas 3D** a rodar sobre a cabeça durante **`4.5` segundos**.
    2. Surge o letreiro gigante flamejante **`⚡ FINALIZA-O! ⚡`** (`SFX 'finishHim'`), e o botão **`💥 FINALIZAR!`** fica imediatamente ativo para o vencedor (independentemente do seu Ki atual).
    3. **Como ativar:** o vencedor prime o seu botão/tecla de **Super Poder / Finalizar** definido na **Tabela 8.2** (ou o botão tátil **`💥 FINALIZAR!`**).
    4. **Execução à distância:** funciona de **qualquer posição na arena** — se `|winner.x - loser.x| > 3.2 u`, o vencedor executa primeiro um teletransporte/dash cinematográfico automático (`0.25s`) até `2.6 u` do rival antes de disparar o golpe final!
    5. **Sequência `FINISHER` (`2.6s`):** câmara aproxima-se, o vencedor liberta uma versão gigante da sua energia assinatura (`SFX 'finisherExplosion'`), e o derrotado voa num arco alto até ao céu (`vx = -facing * 14, vy = 22`) desaparecendo num brilho de estrela de 4 pontas com o letreiro **`🌟 SUPER K.O. ÉPICO! 🌟`**.
    6. **Fallback sem bloqueio:** se o vencedor der um golpe normal durante `DIZZY` ou se os `4.5s` esgotarem, o derrotado cai no tapete (`"🏆 VITÓRIA!"`) e transita para `MATCH_OVER`.

---

## 5. As 3 Arenas 3D (`arenas.js`)

1. **`temple` — Templo Celeste:** plataforma circular (`raio 15 u`, espessura `1.2 u`) de mármore branco/dourado (`y = 0`), 6 pilares greco-orientais em arco atrás (`Z = -6.5`), nuvens volumétricas a deslizar em `y ∈ [-4, -1]`, céu gradiente `#1e1b4b → #f59e0b` e 4 esferas luminosas douradas a flutuar lentamente.
2. **`volcano` — Planeta Vulcão:** plataforma basáltica escura (`#1c1917`) com fissuras emissivas `#ea580c`, plano de lava ondulante em `y = -2.8`, rochas vulcânicas e cristais laranja em `Z = -8`, céu `#1a0b2e` com clarões periódicos de relâmpago (a cada `5–9s`).
3. **`neon_ring` — Torneio Néon:** ringue oficial (`26 × 10 u`) com tatami escuro polido e linhas emissivas `#22d3ee`/`#ec4899`, 4 postes de canto com feixes de holofote móveis, pórtico traseiro luminoso `"VICE KOMBAT"` e 24 silhuetas estilizadas nas bancadas (`Z = -7.5`) que saltam com amplitude duplicada durante combos e transformações.

---

## 6. Multiplayer Online P2P — PeerJS / WebRTC (`net.js`)

### 6.1 Inicialização PeerJS
- Usa o **servidor cloud público oficial do PeerJS (`0.peerjs.com`) por omissão** (não especificar `host`/`port` custom), configurando servidores STUN públicos:
  ```js
  const peerOpts = {
    debug: 1,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    }
  };
  ```

### 6.2 Modo 1 — Arenas Abertas de 1 Clique (Auto-Matchmaking com Concorrência Segura)
As 4 salas fixas no menu Online: `kame` (**🔵 Sala Kame**), `meteoro` (**🔴 Sala Meteoro**), `relampago` (**⚡ Sala Relâmpago**), `galaxia` (**🟣 Sala Galáxia**).

**Algoritmo exato ao clicar numa Sala Aberta (`slug`):**
1. Começar em `slot = 1` (`MAX_SLOTS = 5`), `retriedCurrentSlot = false`. ID de anfitrião: `hostPeerId = 'vk-v1-open-' + slug + '-' + slot`.
2. Registar `peer = new Peer(hostPeerId, peerOpts)`:
   - **Caso A (`'open'` — ID livre):** assume papel **`host` (J1)** e aguarda ligação. Na 1.ª `conn`, responde `{ type: 'WELCOME', roomSlug: slug, slot }` e rejeita qualquer ligação adicional com `{ type: 'ROOM_BUSY' }` antes de a fechar.
   - **Caso B (erro `'unavailable-id'` — já existe Host neste `slot`):** destrói a instância falha, cria `peer = new Peer(undefined, peerOpts)` e liga `peer.connect(hostPeerId, { reliable: true })` com `timeout = 3500ms`:
     - Se receber `{ type: 'WELCOME' }`: ligado como **`guest` (J2)**!
     - **Mitigação de corrida (2 amigos clicam no mesmo instante):** se falhar imediatamente com `'peer-unavailable'` e `!retriedCurrentSlot`, marcar `retriedCurrentSlot = true` e tentar novamente o mesmo `slot` após um atraso aleatório entre **`350ms` e `700ms`**.
     - Se receber `{ type: 'ROOM_BUSY' }`, expirar o timeout de `3500ms`, ou falhar após o retry: resetar `retriedCurrentSlot = false`, incrementar `slot++` (até `5`) e repetir passo 2. Se todos os 5 slots estiverem ocupados, mostrar aviso em PT-PT sugerindo outra sala ou Código Privado.

### 6.3 Modo 2 — Sala Privada por Código de 4 Dígitos
- **Criar Sala Privada (`Host`):** gera código `1000..9999` e regista `new Peer('vk-v1-priv-' + code, peerOpts)` (se `'unavailable-id'`, gera novo código, máx. 5 tentativas). Exibe os 4 dígitos gigantes + botão **"📋 Copiar Código"**.
- **Entrar com Código (`Guest`):** exibe **Teclado Numérico integrado no ecrã** (`0–9`, `⌫`, `✔ Entrar`) sem depender do teclado do sistema. Liga a `'vk-v1-priv-' + code` com timeout `6000ms`.

### 6.4 Protocolo JSON Completo, Deduplicação de Eventos e Desforra
Todas as mensagens são validadas em `try/catch` (`typeof msg === 'object' && msg !== null`):
1. **`PING` / `PONG`** (a cada `2.0s`): calcula `pingMs` e atualiza o badge (`🟢 <80ms`, `🟡 80–160ms`, `🔴 >160ms`).
2. **`SELECT_UPDATE`:** `{ type: 'SELECT_UPDATE', fighterId, ready, arenaId }` (`arenaId` aplicado apenas se vindo do `host`). Quando `p1Ready && p2Ready`, o Host envia `{ type: 'START_MATCH', p1FighterId, p2FighterId, arenaId }`.
3. **`GUEST_INPUT` (enviado pelo Guest a até `60 Hz` ou em qualquer mudança de input):**
   ```json
   {
     "type": "GUEST_INPUT",
     "moveX": -1,
     "crouch": false,
     "guard": false,
     "chargeHold": false,
     "dashDir": 1,
     "seqJump": 4,
     "seqPunch": 12,
     "seqKick": 3,
     "seqKiTap": 2,
     "seqDash": 1,
     "seqSuper": 0
   }
   ```
   *(Os 6 contadores monotónicos `seqJump`, `seqPunch`, `seqKick`, `seqKiTap`, `seqDash` [acompanhado de `dashDir: -1 | 1`] e `seqSuper` garantem que nenhum toque rápido se perde na rede).*
4. **`HOST_STATE` (enviado pelo Host a `30 Hz` / `33ms` + imediatamente em eventos críticos):**
   ```json
   {
     "type": "HOST_STATE",
     "tick": 420,
     "phase": "FIGHTING",
     "phaseTimer": 0,
     "round": 1,
     "roundTimer": 52.4,
     "suddenDeath": false,
     "p1Wins": 0,
     "p2Wins": 1,
     "sessionWins": { "p1": 2, "p2": 1 },
     "p1": {
       "x": -3.2, "y": 0, "vx": 0, "vy": 0, "facing": 1,
       "hp": 74, "ki": 100, "anim": "punch2", "animT": 0.09,
       "isTransformed": true, "isFrozen": false, "isDizzy": false,
       "isCharging": false, "isGuarding": false, "wakeUpInvuln": 0
     },
     "p2": { "...": "mesmo schema de p1" },
     "projectiles": [
       { "id": 17, "owner": "p1", "kind": "ki_orb", "x": 0.4, "y": 1.15, "vx": 15, "vy": 0, "radius": 0.38, "color": "#facc15" }
     ],
     "events": [
       { "eventId": 91, "kind": "hit", "slot": "p2", "x": 2.1, "y": 1.2, "color": "#facc15", "heavy": true }
     ]
   }
   ```
   - **Tipos de `events[].kind` suportados para paridade audiovisual total no Guest:** `'hit'`, `'block'`, `'jump'`, `'doubleJump'`, `'dash'`, `'transform'`, `'superFlash'`, `'beam'`, `'teleport'`, `'freeze'`, `'iceShatter'`, `'dizzy'`, `'finisher'`, `'ko'`, `'roundAnnounce'`.
   - **Deduplicação no Guest:** o Host mantém `nextEventId++` e inclui cada evento nos últimos `3` pacotes `HOST_STATE` (redundância contra atrasos); o Guest guarda `lastProcessedEventId` e executa apenas eventos com `ev.eventId > lastProcessedEventId`.
   - **Interpolação no Guest:** aplica `lerp(..., 0.48)` em `x, y` dos lutadores e projéteis entre snapshots para correr a `60 FPS` suaves.
5. **`REACTION`:** `{ type: 'REACTION', key }` — aceite **exclusivamente** se `key ∈ ['gg', 'wow', 'rematch']`.
6. **`POST_MATCH_CMD` (Desforra em 1 clique por jogador & Trocar Lutador sem desligar):**
   - Schema: `{ type: 'POST_MATCH_CMD', action: 'rematch' | 'reselect' }`.
   - **`rematch`:** cada jogador clica 1 vez em **`🥊 Desforra`**. O primeiro a clicar vê *"⏳ À espera do amigo..."* e o outro vê *"⚡ O teu amigo quer desforra!"*; assim que ambos tiverem clicado, o Host envia automaticamente `START_MATCH` imediato com os mesmos lutadores (sem sair da sala).
   - **`reselect`:** se ambos clicarem em **`🔄 Trocar Lutador`** (ou se um pedir e o outro aceitar com 1 clique no botão destacado), o Host envia `{ type: 'GOTO_SELECT' }` mantendo a ligação e o `sessionWins` intactos.
7. **`LEAVE_ROOM`:** `{ type: 'LEAVE_ROOM' }` — enviado quando um jogador clica em **"🚪 Sair da Sala"** na Pausa ou no fim do combate, para o outro receber imediatamente o aviso sem esperar 6s pelo watchdog.

---

## 7. Modos Solo, IA Detalhada (`ai.js`) e Local

### 7.1 Torre de Campeões (`ARCADE_TOWER` — 1 Jogador)
- **5 Degraus** construídos por `AI.buildTowerLadder(playerFighterId)` com os restantes 5 lutadores:
  - Degrau 1 (`neon_ring`, `'easy'`), Degrau 2 (`temple`, `'easy'`), Degrau 3 (`volcano`, `'medium'`), Degrau 4 (`temple`, `'medium'`), Degrau 5 — **Grande Campeão** (`volcano`, `'hard'`, sempre `brok`, ou `kairo` se o jogador escolheu `brok`).
- **Anti-frustração:** perder num degrau oferece **"🔄 Tentar Este Degrau de Novo"** mantendo o degrau atual.
- **Vitória no Degrau 5:** celebração **"🏆 GRANDE CAMPEÃO DO VICE KOMBAT!"**, confettis dourados e guarda `towerChampions[playerFighterId] = true` em `localStorage` (mostrando selo `🏆` no cartão desse lutador).

### 7.2 Luta Rápida vs. CPU (`QUICK_CPU`) & 2 Jogadores no Mesmo PC (`LOCAL_2P`)
- **`QUICK_CPU`:** escolha livre de Lutador, Rival (ou `🎲 Aleatório`), Arena (ou `🎲 Aleatória`) e Dificuldade (`Iniciado`, `Guerreiro Z`, `Lenda`).
- **`LOCAL_2P`:** seleção de `J1`, `J2` e Arena no mesmo ecrã + combate com teclado dividido + Placar da Sessão e Desforra Rápida.

### 7.3 Lógica de Decisão da IA (`ai.js`)
O controlador reavalia a tática a cada `decisionInterval` (`easy: 0.42s`, `medium: 0.24s`, `hard: 0.14s`), com taxas de bloqueio (`15% / 35% / 50%`) e cooldown anti-spam de Esfera de Ki (`2.2s`):
1. **Reação a projéteis:** se existir projétil inimigo a `d < 4.5 u` na sua direção, decide entre Defender (`blockRate`) ou Saltar por cima (`30%` em `medium`/`hard`).
2. **Alvo congelado (`opponent.isFrozen`):** se `d <= 2.3 u` desfere imediatamente `Pontapé` ou `Combo Soco`; caso contrário, avança com `Dash` ou corrida para aproveitar o bónus `+25%`.
3. **Uso de Super Poder (`self.ki >= 100`):** quando `d <= 8.5 u` (ou `d <= 12 u` para `kairo`/`zen`/`glacius`) e o rival não está a saltar no ponto máximo, dispara o Super Poder com probabilidade `65%` (`easy`), `85%` (`medium`/`hard`).
4. **Longa distância (`d > 7.5 u`):** se `self.ki < 80`, segura `Carregar Aura` durante `0.65s` (`medium`/`hard`) ou avança; se `ki >= 20` e cooldown de Ki livre, lança 1 Esfera de Ki (`35%`) ou aproxima-se com `Dash`.
5. **Curta distância (`d <= 2.35 u`):** se o rival está em ataque ativo, tenta Defender (`blockRate`); caso contrário escolhe entre `Combo Soco` (`45%`), `Pontapé` (`25%`), `Rasteira` (`15%` em `medium`/`hard`) ou `Saltar/Recuar` (`15%`).
6. **Média distância (`2.35 < d <= 7.5 u`):** avança em direção ao rival, intercalando `Dash` (`20%` em `medium`/`hard`) ou `Pontapé Voador` (`15%`).

---

## 8. Fluxo de Ecrãs, HUD e Controlos (PC & Mobile)

### 8.1 Máquina de Estados de Ecrãs
1. **`MENU`:** fundo 3D animado com 2 lutadores em pose de combate + badge superior **`🏆 Vitórias: X`** (lido de `localStorage.totalWins`) + botões: **🌐 Multiplayer Online (PC / Telemóvel)**, **🏆 Torre de Campeões (1 Jogador)**, **🤖 Luta Rápida vs. CPU**, **👥 2 Jogadores (Mesmo PC)**, **🏠 Catálogo** e botão **🔊/🔇 Som**.
2. **`ONLINE_LOBBY`:** painéis de **Arenas Abertas (1 Clique)** (4 cartões coloridos) e **Sala Privada (4 Números)** (Criar Código + Entrar com Teclado Numérico integrado).
3. **`CHARACTER_SELECT`:** grelha dos **6 lutadores** (com selo `🏆` para campeões da Torre), seletor de **Arena** (`Templo Celeste`, `Planeta Vulcão`, `Torneio Néon`, `Aleatória`) e **Dificuldade** (`QUICK_CPU`). No Online, cursores `J1` (azul) e `J2` (vermelho) sincronizados ao vivo.
4. **`TOWER_LADDER`:** escada visual dos 5 degraus com destaque no degrau atual e botão **"⚔️ Entrar na Arena!"**.
5. **`PLAYING`:** HUD arcade superior (Barras de Vida com rasto de dano, marcadores de rondas `● ○`, Barras de Ki com brilho dourado a `100%`, Relógio `60`, badge de Ping no Online, botões `Som` e `Pausa`).
6. **`PAUSED`:**
   - **Modos Offline:** congela física e relógio (`Continuar`, `Reiniciar Combate`, `Trocar Lutador`, toggle `📱 Controlos Táteis`, `🏠 Catálogo`).
   - **Modo Online:** sobreposição sem congelar o relógio da partida; **bloqueia os inputs de combate do jogador local** (envia estado neutro enquanto o overlay está aberto) e oferece `▶ Voltar à Luta`, `🔊 Som`, `📱 Controlos Táteis` e `🚪 Sair da Sala` (que envia `LEAVE_ROOM` antes de encerrar).
7. **`MATCH_OVER` / `TOWER_VICTORY`:** cena 3D de resumo com o **vencedor em pose `victory`** (`X = -1.8`) e o **derrotado sentado no chão ao lado em pose `defeatedSit`** (`X = +2.2`) com as 3 estrelinhas douradas a girar sobre a cabeça! Mostra Placar da Sessão, 3 botões de reação segura (Online) e botões **🥊 Desforra**, **🔄 Trocar Lutador**, **⬆️ Próximo Degrau** (Torre) ou **🏠 Menu Principal**.

### 8.2 Tabela de Controlos PC (Teclado)

| Ação | 1 Jogador / Torre / Online (PC próprio) | 2J Local — Jogador 1 | 2J Local — Jogador 2 |
| :--- | :--- | :--- | :--- |
| **Mover Esquerda / Direita** | `A` / `D` ou `←` / `→` | `A` / `D` | `←` / `→` |
| **Saltar / Duplo Salto** | `W` ou `↑` | `W` | `↑` |
| **Agachar (Rasteira / Defesa Baixa)** | `S` ou `↓` | `S` | `↓` |
| **👊 Soco (Combo 3x / Baixo / Aéreo)** | `J` ou `Z` | `F` | `K` ou `Numpad 1` |
| **🦵 Pontapé (Forte / Rasteira / Voador)** | `K` ou `X` | `G` | `L` ou `Numpad 2` |
| **✨ Energia Ki** *(Toque = Bola / Segurar = Aura)* | `U` ou `C` | `R` | `I` ou `Numpad 4` |
| **🛡️ Defesa / Dash** *(Parado/↓ = Def / + Lado = Dash)* | `L` ou `Shift` | `H` | `O` ou `Numpad 3` |
| **⚡ Super Poder / 💥 Finalizar!** | `Espaço` ou `I` ou `V` | `T` | `P` ou `Enter` ou `Numpad 0` |
| **Pausa** | `Esc` | `Esc` | `Esc` |

- **Legenda discreta de teclado no fundo do ecrã (oculta quando controlos táteis estão ativos):**
  - Em **1J / Torre / Online:** 1 linha compacta com as teclas principais (`A/D Mover • W Saltar • J Soco • K Pontapé • U Ki • L Defesa/Dash • Espaço Super`).
  - Em **`LOCAL_2P`:** barra dividida em 2 blocos no fundo do ecrã — esquerda azul (`J1: WASD • F Soco • G Pontapé • R Ki • H Def/Dash • T Super`) e direita vermelha (`J2: Setas • K Soco • L Pontapé • I Ki • O Def/Dash • P Super`).

### 8.3 Controlos Táteis Mobile / Tablet (Diamante de Consola + SUPER Dinâmico)
- **Ativação:** automática quando `'ontouchstart' in window || navigator.maxTouchPoints > 0` (desligada por defeito em `LOCAL_2P`), com toggle manual na Pausa.
- **Orientação:** se `window.innerHeight > window.innerWidth` em dispositivo tátil, mostrar faixa compacta dispensável `"📱 Dica: Roda o telemóvel na horizontal para veres melhor a arena!"`, mantendo todo o HUD jogável em retrato e horizontal.
- **Mão Esquerda:** Joystick virtual (`120×120px`, `touch-action: none`: `|joyX| > 0.22` anda, `joyY > 0.45` agacha, `joyY < -0.48` salta com *re-trigger* ao voltar a `joyY > -0.2`) **+** botão dedicado **`⬆️`** (`46×46px`) acima do joystick para Salto/Duplo Salto infalível.
- **Mão Direita (Diamante de 4 Botões `58×58px`):**
  - Oeste: `👊` **SOCO** (`#f59e0b`)
  - Norte: `✨` **KI** (`#06b6d4` — anel luminoso ao manter premido)
  - Este: `🦵` **PONTAPÉ** (`#f43f5e`)
  - Sul: `🛡️` **DEFESA / DASH** (`#10b981` — se `joyY > 0.45` faz **Defesa Baixa**; senão se `|joyX| > 0.22` faz **Dash**; senão faz **Defesa em Pé**)
- **Botão Dinâmico Gigante (`136×50px`) acima do Diamante:** oculto durante combate normal; surge grande e pulsante quando `self.ki >= 100` (**`⚡ SUPER!`**) ou na janela `"FINALIZA-O!"` (**`💥 FINALIZAR!`**).
- **Multitoque Real (`changedTouches` por `identifier`):** movimento e ações independentes sem conflitos de toque.

---

## 9. Síntese de Áudio (`audio.js`) e Persistência (`localStorage`)

### 9.1 Música e 19 Efeitos Sonoros (Web Audio API)
- **Volumes (`GainNode`):** `masterGain = 0.68`, `musicGain = 0.20`, `sfxGain = 0.48`.
- **Sequenciador Musical Procedural (16 passos):**
  - **`'menu'` (108 BPM, passo `139ms`):** arpejo *synthwave* em Ré menor (`D3, F3, A3, D4, C3, E3, G3, C4, Bb2, D3, F3, Bb3, A2, C#3, E3, A3`, `triangle` gain `0.22`) + baixo suave (`sine` em `D2/C2/Bb1/A1`).
  - **`'battle'` (134 BPM, passo `112ms`):** Mi menor energético — baixo `sawtooth` (lowpass `480Hz`, `E2, E2, E2, G2, E2, E2, D2, B1, C2, C2, C2, D2, B1, B1, D2, E2`), melodia `square` (lowpass `1600Hz`, `E4, G4, B4, E5, D5, B4, A4, G4, C5, B4, A4, G4, F#4, G4, A4, B4`), `kick` nos passos `0, 4, 8, 12`, `snare` (ruído bandpass `1200Hz`) nos passos `4, 12` e `hi-hat` (highpass `7500Hz`) nos passos pares/ímpares rápidos.
  - **`'victory'` (120 BPM, 1 ciclo + loop suave):** fanfarra triunfante em Dó maior (`C4, E4, G4, C5, G4, C5` em `triangle` + acorde de suporte `C3/E3/G3`).
- **Síntese dos 19 SFX + Som Contínuo de Carga:**
  - `uiClick` (`sine` 620→880Hz, `0.05s`), `uiConfirm` (`triangle` 520→1040Hz, `0.12s`), `punch` (ruído lowpass `900Hz` + `sine` 190→70Hz, `0.09s`), `heavyHit` (ruído + `sawtooth` 150→45Hz, `0.16s`), `block` (`square` metálico 920→460Hz, `0.08s`), `jump` (`sine` 240→520Hz, `0.12s`), `doubleJump` (`triangle` 380→840Hz, `0.13s`), `dash` (ruído bandpass 1800→400Hz, `0.14s`), `kiBlast` (`sawtooth` 780→240Hz, `0.15s`), `transform` (ruído crescente + acorde `sawtooth` 220→660Hz, `0.42s`), `beam` (`sawtooth` duplo + ruído bandpass `650Hz`, `0.55s`), `teleport` (`sine` sweep 1600→320→2200Hz, `0.11s`), `electric` (ruído highpass + `square` modulado 880/1320Hz, `0.24s`), `freeze` (`sine` cristalino 1400→2600Hz + ruído highpass `4000Hz`, `0.30s`), `iceShatter` (3 impulsos curtos de ruído highpass `3500Hz` + sinos 1800/2400Hz, `0.22s`), `ko` (`sawtooth` grave 140→38Hz + eco, `0.50s`), `finishHim` (acorde dramático grave `D2+A2+F3` em `sawtooth` filtrado, `0.65s`), `finisherExplosion` (sub-bass 120→28Hz + ruído explosivo + brilho agudo `sine` 1800→2800Hz no final, `0.85s`), `victory` (arpejo rápido `C5-E5-G5-C6`, `0.45s`).
  - **`setChargeSound(slot, active, kiNorm)`:** oscilador `sawtooth` filtrado (`lowpass 550Hz`) com LFO de vibrato a `12Hz`, cuja frequência base sobe continuamente de `110Hz` (`kiNorm = 0`) até `330Hz` (`kiNorm = 1`).

### 9.2 Persistência (`localStorage`)
- **Chave:** `vk_vice_kombat_save_v1`
- **Schema JSON:**
  ```json
  {
    "muted": false,
    "preferredDifficulty": "medium",
    "lastFighterId": "kairo",
    "towerChampions": {},
    "totalWins": 0
  }
  ```
- **Regra de `totalWins`:** incrementa `+1` sempre que o jogador local vence um combate completo em `ARCADE_TOWER`, `QUICK_CPU` ou `ONLINE` (não incrementa em `LOCAL_2P`), e é exibido no Menu Principal (`🏆 Vitórias: X`).

---

## 10. Critérios de Aceitação

1. [ ] **Catálogo Principal:** Filtro `"Combate"` e cartão de **Vice Kombat** (emoji `🥊`) visíveis e funcionais em `index.html`, abrindo `jogos/vice_kombat/index.html`, e botão **"🏠 Catálogo"** regressando a `../../index.html`.
2. [ ] **Estabilidade Técnica:** Zero erros na consola JavaScript ou WebGL no arranque, seleção, combate, fim de partida e transições; modos locais 100% funcionais em `file://` e HTTPS.
3. [ ] **6 Lutadores Estilo *Dragon Ball* + *Mirror Match*:** Todos os 6 lutadores disponíveis de início, com cabelos 3D espetados distintos, 25 animações articuladas (incluindo `defeatedSit`) e traje alternativo automático no Jogador 2 em *mirror match*.
4. [ ] **Transformação Automática aos 100% de Ki:** Ao atingir `100` de Ki (por golpes ou segurando `✨ Ki` para carregar aura com som modulável por `kiNorm`), o cabelo muda para a cor transformada brilhante e acende a Aura 3D até disparar o Super Poder.
5. [ ] **6 Super Poderes Únicos:** Cada lutador executa exatamente a sua mecânica especificada em 3.3 após o *Super Flash* de `0.32s` (`Kairo` 4 ticks saltável, `Vex` 6 esferas aéreas, `Pyro` teletransporte com segurança de canto, `Zen` 2 discos com `0.18s` de intervalo, `Glacius` onda que destrói Ki e congela `1.8s` mesmo no ar, `Brok` esfera que termina no impacto).
6. [ ] **Combate Completo:** *Input buffer* de `140 ms`, combo garantido de 3 socos, variantes de Soco/Pontapé agachado e aéreo, *wake-up* invulnerável de `0.35s`, Morte Súbita (`HP = 1`, bloqueio `0` dano) e momento **"FINALIZA-O!"** (funciona de qualquer distância, sem sangue, exclusivo de vencedores humanos, seguido de derrotado em `defeatedSit` com estrelinhas no `MATCH_OVER`).
7. [ ] **3 Arenas 3D:** `Templo Celeste`, `Planeta Vulcão` e `Torneio Néon` selecionáveis (mais `Aleatória`) e distribuídas nos 5 degraus da Torre segundo `TOWER_ARENAS`.
8. [ ] **Multiplayer Online — Arenas Abertas (1 Clique) e Código Privado (4 Dígitos):** Dois dispositivos independentes ligam-se quer tocando na mesma Sala Aberta (com retry de concorrência e até 5 slots paralelos), quer via Código de 4 dígitos com teclado numérico integrado.
9. [ ] **Fluxo Online Completo e Seguro:** Seleção ao vivo sincronizada, `HOST_STATE` com `events` deduplicados por `eventId` para paridade audiovisual total, zero chat/texto livre, 3 reações por *whitelist*, Pausa online com envio de `LEAVE_ROOM`, Placar da Sessão e **Desforra** / **Trocar Lutador** sem desligar.
10. [ ] **Modos Solo e Local:** **Torre de Campeões** (5 degraus com repetição sem perder progresso e troféu final), **Luta Rápida vs. CPU** (IA com as 6 regras de decisão) e **2 Jogadores no Mesmo PC** (com legenda dupla no fundo e zero conflitos de tecla).
11. [ ] **Controlos PC e Mobile Diamante:** Multitoque fluido com precedência de Defesa Baixa sobre Dash em diagonais baixas, sem sobreposições em `1280×720`, `844×390` e `390×844`.

---

## 11. Edge Cases e Mitigações Obrigatórias

| Edge Case | Mitigação Obrigatória |
| :--- | :--- |
| **Queda de ligação PeerJS ou saída voluntária a meio da luta** | Se voluntária (`LEAVE_ROOM`), avisa de imediato `"👋 O teu amigo saiu da sala."`; se queda abrupta (`conn.close`, `conn.error` ou watchdog > `6.0s`), mostra `"📡 A ligação com o teu amigo desligou-se!"` com botões para voltar às Salas Online ou Menu. |
| **Corrida simultânea / Sala Aberta cheia / ID órfão** | Host ativo responde `{ type: 'ROOM_BUSY' }` a 3.ªs ligações; erro imediato `'peer-unavailable'` faz 1 retry com backoff aleatório `350–700ms` antes de avançar `slot + 1` (até `5`). |
| **Aba em segundo plano durante partida Online** | Em `PLAYING` online, **não** pausar o motor por `visibilitychange`; usar `dt = Math.min(rawDt, 0.05)` e fallback `setInterval` a `30 Hz` no Host enquanto `document.hidden` para manter WebRTC e estado vivos. |
| **Perda de inputs de clique rápido na rede** | Usar os 6 contadores monotónicos `seqJump`, `seqPunch`, `seqKick`, `seqKiTap`, `seqDash` (com `dashDir`) e `seqSuper` no `GUEST_INPUT`, e deduplicar `HOST_STATE.events` no Guest via `eventId > lastProcessedEventId`. |
| **Mensagens malformadas ou adulteradas no `DataChannel`** | `JSON.parse` / handlers em `try/catch`, validação de números (`Number.isFinite`) e rejeição de qualquer `fighterId`, `arenaId`, `action` ou `reaction` fora das listas fechadas em `VK.Config`. |
| **Abertura via `file://` ou sem internet ao abrir Online** | Capturar `typeof Peer === 'undefined'` ou erro de rede do PeerJS e exibir aviso amigável em PT-PT sugerindo abrir pelo link online ou jogar Torre / CPU / 2J Local. |
| **Lutador encurralado em `X = ±11.5` (incluindo teletransporte de `Pyro`)** | `clamp` rígido em `[-11.5, +11.5]`; se o defensor já estiver no canto (`|defender.x| >= 11.4`), transferir o *pushback* para o atacante; `Pyro` verifica espaço livre e reaparece no lado oposto se necessário. |
| **Congelamento infinito com `Glacius`** | Limite de `1.8s` + quebra imediata no 1.º golpe + imunidade de `4.0s` + bloqueio frontal impede 100% do congelamento. |
| **Diagonal para baixo + Defesa no joystick mobile** | Regra de prioridade explícita: `crouch === true` (`joyY > 0.45`) ativa sempre **Defesa Baixa** e nunca dispara Dash acidental. |
| **Autoplay de Áudio bloqueado & perda de foco da janela** | Desbloquear `AudioContext` em `pointerdown`/`touchstart`/`keydown` dentro de `try/catch`; `window.onblur` limpa todas as teclas premidas e desliga `setChargeSound` para evitar som ou movimento preso. |
| **`localStorage` indisponível (navegação privada restrita)** | Leitura/escrita em `try/catch` com fallback em memória sobre o objeto default. |
