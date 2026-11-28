const btnPlay = document.getElementById("btnPlay");
const btnInstruction = document.getElementById("btnInstruction");
const btnClose = document.getElementById("btnClose");
const usernameInput = document.getElementById("usernameInput");
const levelInput = document.getElementById("levelInput");

const gameState = {
  username: "",
  level: "easy", //easy, medium, hard
  gun: "gun1",
  target: "target1",
  score: 0,
  timer: 0,
  status: "welcome",
  mouseX: 400,
  mouseY: 300,
  gunAnimY: 0,
};
let countdown;
let countInterval;
let timerInterval;

function formatTime(secondsTotal) {
  const minutes = Math.floor(secondsTotal / 60);
  const seconds = Math.floor(secondsTotal % 60);
  const displayMinutes = minutes.toString().padStart(2, "0");
  const displaySeconds = seconds.toString().padStart(2, "0");
  return `${displayMinutes}:${displaySeconds}`;
}
function saveScore() {
  const history = JSON.parse(localStorage.getItem("shooter_history")) || [];
  history.push({
    username: gameState.username,
    time: formatTime(gameState.timer),
    score: gameState.score,
    date: Date.now(),
  });
  localStorage.setItem("shooter_history", JSON.stringify(history));
  window.alert("Score saved");
  updateLeaderboards();
}
function readData() {
  const history = JSON.parse(localStorage.getItem("shooter_history")) || [];
  if (history.length === 0) {
    showScreen("matchHistoryPopup");
    const title = document.getElementById("titleLB");
    title.innerText = "There's no match history";
  } else {
    showScreen("matchHistoryPopup");
    const tableBody = document.getElementById("leaderboardData");
    tableBody.innerHTML = "";
    history.forEach((player, index) => {
      const row = document.createElement("tr");
      row.innerHTML = `
      <td>#${index + 1}</td>
      <td>${player.username}</td>
      <td>${player.player}</td>
      `;
    });
  }
}

function showScreen(id, display) {
  const target = document.getElementById(id);
  target.style.display = display;
}
function closeScreen(id) {
  const target = document.getElementById(id);
  target.style.display = "none";
}

btnInstruction.addEventListener("click", function () {
  showScreen("instructionScreen", "block");
});
btnClose.addEventListener("click", function () {
  closeScreen("instructionScreen");
});
btnPlay.disabled = true;
usernameInput.addEventListener("input", function () {
  btnPlay.disabled = usernameInput.value.trim() === "";
});
btnPlay.addEventListener("click", function () {
  if (usernameInput.value.trim() === "") {
    alert("Enter your name first!");
    return;
  }
  gameState.username = usernameInput.value.trim();
  gameState.level = levelInput.value;
  btnPlay.disabled = true;
  loadCountdown();
});

function loadCountdown() {
  showScreen("countPopup", "flex");
  countdown = 3;
  clearInterval(countInterval);
  countInterval = setInterval(() => {
    countdown--;
    const countDisplay = document.getElementById("count");
    countDisplay.innerText = countdown;
    if (countdown === 0) {
      clearInterval(countInterval);
      loadGame();
    }
  }, 1000);
}
function loadGame() {
  showScreen("gameScreen", "flex");
  closeScreen("homeScreen");
  closeScreen("countPopup");
}
