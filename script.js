
    // --- Estado del juego ---
    const boardEl = document.getElementById('board');
    const statusEl = document.getElementById('status');
    const scoreXEl = document.getElementById('scoreX').querySelector('span');
    const scoreOEl = document.getElementById('scoreO').querySelector('span');
    const scoreDEl = document.getElementById('scoreD').querySelector('span');
    const modeSel = document.getElementById('mode');
    const btnNew = document.getElementById('new');
    const btnReset = document.getElementById('reset');
    const btnSwap = document.getElementById('swap');

    const LINES = [
      [0,1,2],[3,4,5],[6,7,8], // filas
      [0,3,6],[1,4,7],[2,5,8], // columnas
      [0,4,8],[2,4,6]          // diagonales
    ];

    let cells = Array(9).fill(null); // 'X' | 'O' | null
    let current = 'X';
    let scores = { X: 0, O: 0, D: 0 };
    let playerIs = { human: 'X', cpu: 'O' }; // por defecto humano = X
    let gameOver = false;

    // --- UI: crear celdas ---
    function drawBoard() {
      boardEl.innerHTML = '';
      for (let i = 0; i < 9; i++) {
        const b = document.createElement('button');
        b.className = 'cell';
        b.setAttribute('role', 'gridcell');
        b.setAttribute('aria-label', `Celda ${i+1}`);
        b.dataset.index = i;
        b.addEventListener('click', onCellClick);
        boardEl.appendChild(b);
      }
      updateUI();
    }

    function updateUI() {
      [...boardEl.children].forEach((btn, i) => {
        btn.textContent = cells[i] || '';
        btn.disabled = !!cells[i] || gameOver;
        btn.classList.toggle('disabled', btn.disabled);
      });
      const w = getWinner(cells);
      if (w) {
        statusEl.innerHTML = `Ha ganado <strong>${w.player}</strong>`;
        w.line.forEach(idx => boardEl.children[idx].classList.add('win'));
      } else if (isFull(cells)) {
        statusEl.innerHTML = `Es <strong>empate</strong>`;
      } else {
        statusEl.innerHTML = `Turno de <strong>${current}</strong>${modeSel.value==='cpu' ? ` (${current===playerIs.human ? 'Tú' : 'CPU'})` : ''}`;
      }
      scoreXEl.textContent = scores.X;
      scoreOEl.textContent = scores.O;
      scoreDEl.textContent = scores.D;
    }

    // --- Lógica del juego ---
    function onCellClick(e) {
      const i = +e.currentTarget.dataset.index;
      if (gameOver || cells[i]) return;
      playAt(i);
      maybeCpu();
    }

    function playAt(i) {
      cells[i] = current;
      const w = getWinner(cells);
      if (w) {
        gameOver = true;
        scores[w.player]++;
      } else if (isFull(cells)) {
        gameOver = true;
        scores.D++;
      } else {
        current = current === 'X' ? 'O' : 'X';
      }
      updateUI();
    }

    function isFull(b) { return b.every(Boolean); }

    function getWinner(b) {
      for (const line of LINES) {
        const [a, c, d] = line;
        if (b[a] && b[a] === b[c] && b[a] === b[d]) {
          return { player: b[a], line };
        }
      }
      return null;
    }

    // --- IA: minimax con poda simple ---
    function bestMoveFor(player) {
      // Si hay movimiento ganador inmediato o bloqueo, hazlo primero (optimización)
      const empty = idxsEmpty(cells);
      for (const i of empty) {
        if (wouldWin(cells, i, player)) return i;
      }
      const opp = player === 'X' ? 'O' : 'X';
      for (const i of empty) {
        if (wouldWin(cells, i, opp)) return i; // bloquear
      }
      // Minimax
      let bestScore = -Infinity; let move = empty[0] ?? 0;
      for (const i of empty) {
        cells[i] = player;
        const score = minimax(cells, false, player, opp, -Infinity, Infinity);
        cells[i] = null;
        if (score > bestScore) { bestScore = score; move = i; }
      }
      return move;
    }

    function minimax(b, isMax, me, opp, alpha, beta) {
      const w = getWinner(b);
      if (w) return w.player === me ? 10 : -10;
      if (isFull(b)) return 0;
      const player = isMax ? me : opp;
      let best = isMax ? -Infinity : Infinity;
      for (const i of idxsEmpty(b)) {
        b[i] = player;
        const score = minimax(b, !isMax, me, opp, alpha, beta);
        b[i] = null;
        if (isMax) {
          best = Math.max(best, score);
          alpha = Math.max(alpha, best);
        } else {
          best = Math.min(best, score);
          beta = Math.min(beta, best);
        }
        if (beta <= alpha) break; // poda alfa-beta
      }
      return best;
    }

    function idxsEmpty(b){ return b.map((v,i)=>v?null:i).filter(v=>v!==null); }
    function wouldWin(b, i, p){ b[i]=p; const ok=getWinner(b); b[i]=null; return !!ok; }

    function maybeCpu(){
      if (modeSel.value !== 'cpu' || gameOver) return;
      if (current !== playerIs.cpu) return;
      // pequeña pausa para sensación natural
      setTimeout(()=>{
        const i = bestMoveFor(playerIs.cpu);
        if (cells[i] || gameOver) return; // seguridad
        playAt(i);
        // Si sigue la CPU (raro), recursivo
        if (!gameOver && current === playerIs.cpu) maybeCpu();
      }, 180);
    }

    // --- Controles ---
    btnNew.addEventListener('click', newGame);
    btnReset.addEventListener('click', ()=>{ scores = {X:0,O:0,D:0}; newGame(); });
    btnSwap.addEventListener('click', ()=>{
      // Cambiar asignación humano/cpu sólo si modo CPU
      if (modeSel.value === 'cpu') {
        [playerIs.human, playerIs.cpu] = [playerIs.cpu, playerIs.human];
      } else {
        // En PvP sólo cambia quién empieza como X/O
        current = current === 'X' ? 'O' : 'X';
      }
      newGame();
    });

    modeSel.addEventListener('change', ()=>{
      // Al cambiar a CPU, por defecto humano = X
      if (modeSel.value === 'cpu') { playerIs = { human: 'X', cpu: 'O' }; }
      newGame();
    });

    function newGame(){
      cells = Array(9).fill(null);
      // El que es X comienza
      current = 'X';
      gameOver = false;
      updateUI();
      maybeCpu();
    }

    // Atajos de teclado
    window.addEventListener('keydown', (e)=>{
      const k = e.key.toLowerCase();
      if (k === 'n') { e.preventDefault(); newGame(); }
      if (k === 'r') { e.preventDefault(); scores = {X:0,O:0,D:0}; newGame(); }
      if (/^[1-9]$/.test(k)) {
        const i = parseInt(k,10) - 1;
        const btn = boardEl.children[i];
        if (btn && !btn.disabled) btn.click();
      }
    });

    // Inicializar
    drawBoard();