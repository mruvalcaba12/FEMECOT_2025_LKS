/*
 * Juego Match‑3 con temática médica
 * Este script inicializa el tablero, gestiona las interacciones del jugador,
 * detecta coincidencias, actualiza puntuaciones y mantiene un registro de
 * ganadores por partida y diarios utilizando localStorage.
 */

document.addEventListener('DOMContentLoaded', () => {
  const boardSize = 8;
  const icons = ['💊', '🧬', '🦠', '❤️', '🩺', '🧪'];
  let board = [];
  let selectedCell = null;
  let score = 0;
  let timeLeft = 45; // segundos para la partida
  let timerInterval = null;
  let playerName = '';
  let sessionScores = []; // Array de { name, score }

  // Recuperar o inicializar la clasificación diaria
  const dateKey = new Date().toISOString().split('T')[0];
  let dailyScores = {};
  const storedDate = localStorage.getItem('leaderboardDate');
  if (storedDate !== dateKey) {
    // Nuevo día: reiniciar clasificación diaria
    dailyScores = {};
    localStorage.setItem('leaderboardDate', dateKey);
    localStorage.setItem('dailyScores', JSON.stringify(dailyScores));
  } else {
    const stored = localStorage.getItem('dailyScores');
    if (stored) {
      try {
        dailyScores = JSON.parse(stored);
      } catch (e) {
        dailyScores = {};
      }
    }
  }

  // Referencias del DOM
  const boardEl = document.getElementById('game-board');
  const scoreEl = document.getElementById('score');
  const timeEl = document.getElementById('time');
  const startModal = document.getElementById('start-modal');
  const playerNameInput = document.getElementById('player-name');
  const startBtn = document.getElementById('start-btn');
  const gameOverModal = document.getElementById('game-over');
  const finalScoreEl = document.getElementById('final-score');
  const newGameBtn = document.getElementById('new-game-btn');
  const sessionList = document.getElementById('session-list');
  const dailyList = document.getElementById('daily-list');

  // Inicializar el tablero y dibujar
  function initBoard() {
    board = [];
    for (let row = 0; row < boardSize; row++) {
      board[row] = [];
      for (let col = 0; col < boardSize; col++) {
        let icon = randomIcon();
        board[row][col] = icon;
      }
    }
    // Asegurarse de que no haya coincidencias iniciales
    removeInitialMatches();
    drawBoard();
  }

  function randomIcon() {
    return icons[Math.floor(Math.random() * icons.length)];
  }

  // Elimina las coincidencias iniciales para que el juego empiece sin matches
  function removeInitialMatches() {
    let matches = findMatches();
    while (matches.length > 0) {
      // Para cada coincidencia inicial, reemplazar por otro icono
      matches.forEach(({ row, col }) => {
        let newIcon;
        do {
          newIcon = randomIcon();
        } while (newIcon === board[row][col]);
        board[row][col] = newIcon;
      });
      matches = findMatches();
    }
  }

  // Dibuja el tablero basándose en el arreglo 'board'
  function drawBoard() {
    boardEl.innerHTML = '';
    for (let row = 0; row < boardSize; row++) {
      for (let col = 0; col < boardSize; col++) {
        const cellEl = document.createElement('div');
        cellEl.classList.add('cell');
        cellEl.dataset.row = row;
        cellEl.dataset.col = col;
        cellEl.textContent = board[row][col] || '';
        cellEl.addEventListener('click', handleCellClick);
        boardEl.appendChild(cellEl);
      }
    }
    updateScoreDisplay();
  }

  // Gestiona el clic en una celda
  function handleCellClick(e) {
    if (gameOverModal.classList.contains('visible')) return;
    const cellEl = e.currentTarget;
    const row = parseInt(cellEl.dataset.row);
    const col = parseInt(cellEl.dataset.col);

    // Si no hay selección previa
    if (!selectedCell) {
      selectedCell = { row, col };
      cellEl.classList.add('selected');
      return;
    }

    // Si se hace clic en la misma celda, anular selección
    if (selectedCell.row === row && selectedCell.col === col) {
      cellEl.classList.remove('selected');
      selectedCell = null;
      return;
    }

    const prevEl = getCellElement(selectedCell.row, selectedCell.col);

    // Comprobar adyacencia
    if (isAdjacent(selectedCell, { row, col })) {
      // Intercambiar en el array
      swapCells(selectedCell, { row, col });
      // Verificar coincidencias
      const matches = findMatches();
      if (matches.length > 0) {
        // Procesar matches, cascadas y dibujar
        processMatches(matches);
      } else {
        // Si no hay coincidencias, revertir intercambio
        swapCells(selectedCell, { row, col });
      }
    }

    // Quitar selección anterior
    if (prevEl) prevEl.classList.remove('selected');
    selectedCell = null;
  }

  function getCellElement(row, col) {
    return boardEl.querySelector(`div.cell[data-row="${row}"][data-col="${col}"]`);
  }

  // Comprueba si dos celdas son adyacentes
  function isAdjacent(a, b) {
    const dx = Math.abs(a.row - b.row);
    const dy = Math.abs(a.col - b.col);
    return (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
  }

  // Intercambia dos posiciones en el array del tablero
  function swapCells(a, b) {
    const temp = board[a.row][a.col];
    board[a.row][a.col] = board[b.row][b.col];
    board[b.row][b.col] = temp;
    // actualizar DOM inmediatamente para que el jugador vea el intercambio
    drawBoard();
  }

  // Busca coincidencias horizontales y verticales de tres o más
  function findMatches() {
    const matches = [];
    // Horizontal
    for (let row = 0; row < boardSize; row++) {
      let streak = 1;
      for (let col = 1; col <= boardSize; col++) {
        const current = board[row][col];
        const previous = board[row][col - 1];
        if (col < boardSize && current === previous) {
          streak++;
        } else {
          if (streak >= 3) {
            for (let k = col - streak; k < col; k++) {
              matches.push({ row, col: k });
            }
          }
          streak = 1;
        }
      }
    }
    // Vertical
    for (let col = 0; col < boardSize; col++) {
      let streak = 1;
      for (let row = 1; row <= boardSize; row++) {
        const current = board[row] ? board[row][col] : undefined;
        const previous = board[row - 1][col];
        if (row < boardSize && current === previous) {
          streak++;
        } else {
          if (streak >= 3) {
            for (let k = row - streak; k < row; k++) {
              matches.push({ row: k, col });
            }
          }
          streak = 1;
        }
      }
    }
    // Eliminar duplicados
    const unique = [];
    const seen = {};
    matches.forEach((pos) => {
      const key = `${pos.row},${pos.col}`;
      if (!seen[key]) {
        unique.push(pos);
        seen[key] = true;
      }
    });
    return unique;
  }

  // Procesa las coincidencias: elimina, colapsa y busca cascadas
  function processMatches(matches) {
    if (matches.length === 0) return;
    // Incrementar puntuación
    score += matches.length * 10;
    updateScoreDisplay();
    // Eliminar piezas
    matches.forEach(({ row, col }) => {
      board[row][col] = null;
    });
    // Colapsar y rellenar
    collapseBoard();
    // Dibujar tablero actualizado
    drawBoard();
    // Buscar nuevas coincidencias (cascada)
    const newMatches = findMatches();
    if (newMatches.length > 0) {
      processMatches(newMatches);
    }
  }

  // Deja caer las piezas hacia abajo y rellena espacios con nuevos iconos
  function collapseBoard() {
    for (let col = 0; col < boardSize; col++) {
      let destRow = boardSize - 1;
      for (let row = boardSize - 1; row >= 0; row--) {
        if (board[row][col] != null) {
          board[destRow][col] = board[row][col];
          if (destRow !== row) {
            board[row][col] = null;
          }
          destRow--;
        }
      }
      // Rellenar con nuevos iconos
      for (let fillRow = destRow; fillRow >= 0; fillRow--) {
        board[fillRow][col] = randomIcon();
      }
    }
  }

  // Actualizar texto de puntuación y movimientos
  function updateScoreDisplay() {
    scoreEl.textContent = score;
    timeEl.textContent = timeLeft;
  }

  // Terminar la partida y registrar resultados
  function endGame() {
    // Evitar que el jugador siga interactuando y detener el temporizador
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    gameOverModal.classList.add('visible');
    finalScoreEl.textContent = score;
    // Registrar puntuación en la clasificación de la sesión
    sessionScores.push({ name: playerName, score });
    // Conservar sólo las mejores 10 por sesión
    sessionScores.sort((a, b) => b.score - a.score);
    if (sessionScores.length > 10) sessionScores = sessionScores.slice(0, 10);
    // Registrar puntuación en la clasificación diaria (una sola partida por día)
    // Si ya existe una puntuación para este jugador hoy, no la sobrescribes
    if (!dailyScores[playerName]) {
      dailyScores[playerName] = score;
      localStorage.setItem('dailyScores', JSON.stringify(dailyScores));
    }
    // Actualizar listas
    refreshLeaderboards();
  }

  // Rellenar las listas de clasificación en el DOM
  function refreshLeaderboards() {
    // Lista de sesión
    sessionList.innerHTML = '';
    sessionScores.forEach((entry, index) => {
      const li = document.createElement('li');
      li.textContent = `${index + 1}. ${entry.name}: ${entry.score}`;
      sessionList.appendChild(li);
    });
    // Lista diaria
    dailyList.innerHTML = '';
    // Convertir objeto a array de [nombre, puntuación]
    const dailyArr = Object.entries(dailyScores);
    dailyArr.sort((a, b) => b[1] - a[1]);
    dailyArr.slice(0, 10).forEach(([name, total], index) => {
      const li = document.createElement('li');
      li.textContent = `${index + 1}. ${name}: ${total}`;
      dailyList.appendChild(li);
    });
  }

  // Reiniciar variables y tablero para una nueva partida
  function resetGame() {
    score = 0;
    timeLeft = 45;
    selectedCell = null;
    initBoard();
    updateScoreDisplay();
    // Iniciar el temporizador de 45 segundos
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      timeLeft--;
      updateScoreDisplay();
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        endGame();
      }
    }, 1000);
  }

  // Evento al pulsar el botón de comenzar
startBtn.addEventListener('click', () => {
    const name = playerNameInput.value.trim();
    if (name === '') {
      alert('Introduce un nombre válido');
      return;
    }
    // Comprobar si el jugador ya ha jugado hoy
    if (dailyScores[name]) {
      alert(
        `Hola, ${name}. Ya has jugado hoy. Por favor vuelve mañana para jugar de nuevo.`
      );
      return;
    }
    playerName = name;
    startModal.classList.remove('visible');
    resetGame();
  });

  // Evento para jugar de nuevo tras finalizar
  newGameBtn.addEventListener('click', () => {
    gameOverModal.classList.remove('visible');
    resetGame();
  });

  // Mostrar modal de inicio al cargar
  startModal.classList.add('visible');
  refreshLeaderboards();
});