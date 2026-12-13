let columns = 4;                    // the board is columns x columns
let squareCount = columns * columns; // 16 when columns is 4
const LIGHT_ON_MS = 500;   // how long each square stays lit
const LIGHT_GAP_MS = 250;  // pause between squares
const FLASH_MS = 300;      // how long the correct/incorrect flash lasts
const NEXT_ROUND_MS = 800; // pause before the next pattern plays
const STARTING_LIVES = 3;
const SPEED_UP_MULTIPLIER = 20;
const SIZE_NAMES = { 3: "Easy", 4: "Medium", 5: "Hard" };

const gridEl = document.getElementById("grid");
const startBtn = document.getElementById("start-btn");
const roundEl = document.getElementById("round");
const livesEl = document.getElementById("lives");
const gameOverEl = document.getElementById("game-over");
const finalScoreEl = document.getElementById("final-score");
const playAgainBtn = document.getElementById("play-again-btn");
const sizePicker = document.getElementById("size-picker");
const sizeButtons = document.querySelectorAll(".size-btn");

let squares = [];
let sequence = [];
let isPlaying = false;
let sequenceLength = 3; // length of the pattern in round 1
let round = 0;
let lives = 0;
let playerIndex = 0;       // how far into the pattern the player is
let awaitingInput = false; // true when it's the player's turn
let currentLightOnMS = LIGHT_ON_MS;
let currentLightGapMS = LIGHT_GAP_MS;

function buildGrid() {
  gridEl.innerHTML = "";                         // remove any old squares
  squares = [];                                  // forget the old square list
  gridEl.style.setProperty("--columns", columns); // tell the CSS how many columns
  for (let i = 0; i < squareCount; i++) {
    const square = document.createElement("button");
    square.type = "button";
    square.className = "square";
    square.dataset.index = i;
    square.setAttribute("aria-label", "Square " + (i + 1));
    square.addEventListener("click", onSquareClick);
    gridEl.appendChild(square);
    squares.push(square);
  }
}

function setBoardSize(newColumns) {
  columns = newColumns;
  squareCount = columns * columns;
  buildGrid();
}

function selectSize(button) {
  if (isPlaying || awaitingInput) return; // no changing size mid-run

  sizeButtons.forEach(b => b.setAttribute("aria-pressed", b === button));
  setBoardSize(Number(button.dataset.columns));
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function flash(index, className) {
  const square = squares[index];
  square.classList.add(className);
  setTimeout(() => square.classList.remove(className), FLASH_MS);
}

function updateRound() {
  roundEl.textContent = "Round " + round;
}

function updateLives() {
  livesEl.textContent = "Lives " + lives;
}

function endGame() {
  awaitingInput = false;
  finalScoreEl.textContent = "You reached round " + round + " on " + SIZE_NAMES[columns] + " (" + columns + "x" + columns + ").";
  gridEl.classList.add("locked");
  startBtn.hidden = true;
  gameOverEl.hidden = false;
  sizePicker.classList.remove("away");
  playAgainBtn.focus();
}

function onSquareClick(event) {
  // Clicks are ignored while the pattern plays or before a game starts.
  if (isPlaying || !awaitingInput) return;

  const index = Number(event.currentTarget.dataset.index);

  if (index !== sequence[playerIndex]) {
    flash(index, "incorrect");
    awaitingInput = false;
    lives--;
    updateLives();

    if (lives === 0) {
      endGame();
    } else {
      // Lost a life: replay the same pattern.
      playSequence(NEXT_ROUND_MS);
    }
    return;
  }

  flash(index, "correct");
  playerIndex++;

  if (playerIndex === sequence.length) {
    // Round complete: add one new square to the end and play again.
    awaitingInput = false;
    round++;
    updateRound();
    sequence.push(Math.floor(Math.random() * squareCount));
    playSequence(NEXT_ROUND_MS);
  }
}

async function playSequence(leadInMs = 400) {
  isPlaying = true;
  awaitingInput = false;
  gridEl.classList.add("locked");
  startBtn.disabled = true;
  currentLightOnMS = -Math.log(round+1)*SPEED_UP_MULTIPLIER + LIGHT_ON_MS;
  currentLightGapMS = -Math.log(round+1)*SPEED_UP_MULTIPLIER + LIGHT_GAP_MS;
  await wait(leadInMs);

  for (const index of sequence) {
    squares[index].classList.add("lit");
    await wait(currentLightOnMS);
    squares[index].classList.remove("lit");
    await wait(currentLightGapMS);
  }

  isPlaying = false;
  startBtn.disabled = false;
  playerIndex = 0;
  awaitingInput = true;
  gridEl.classList.remove("locked");
}

function startGame() {
  if (isPlaying) return;
  sequence = Array(sequenceLength).fill(0);
  for (let i = 0; i < sequenceLength; i++) {
    sequence[i] = Math.floor(Math.random() * squareCount);
  }
  round = 1;
  lives = STARTING_LIVES;
  updateRound();
  updateLives();
  gameOverEl.hidden = true;
  sizePicker.classList.add("away");
  startBtn.hidden = false;
  playSequence();
}

buildGrid();
startBtn.addEventListener("click", startGame);
playAgainBtn.addEventListener("click", startGame);
sizeButtons.forEach(b => b.addEventListener("click", () => selectSize(b)));
