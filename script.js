const btnPlay = document.getElementById("btnPlay");
const btnInstruction = document.getElementById("btnInstruction");
const btnClose = document.getElementById("btnClose");
const usernameInput = document.getElementById("usernameInput");
const levelInput = document.getElementById("levelInput");
const selectGun = document.querySelectorAll("input[name='gun']");
const selectTarget = document.querySelectorAll("input[name='target']");
const btnContinue = document.getElementById("btnContinue");
const btnHome = document.querySelectorAll("#btnHome, #btnHomeLB");
const btnMatchHistory = document.getElementById("btnMatchHistory");
const btnSaveScore = document.getElementById("btnSaveScore");
const btnRestart = document.querySelectorAll("#btnRestart, #btnRestartOver");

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
function createTimer(options = {}) {
  let elapsedTime = options.MAX_TIMER,
    element = options.ELEMENT,
    timerInterval = null;
  function updateDisplay() {
    gameState.timer = elapsedTime;
    const formattedTime = formatTime(elapsedTime);
    element.textContent = formattedTime;
  }
  function startTimer() {
    if (timerInterval === null) {
      timerInterval = setInterval(() => {
        elapsedTime--;
        updateDisplay();
        if (elapsedTime <= 0) {
          clearInterval(timerInterval);
          timerInterval = null;
          elapsedTime = 0;
          updateDisplay();
          options.onCompleted?.();
        }
      }, 1000);
    }
  }
  return {
    start: startTimer,
    reduced: (seconds) => {
      elapsedTime -= seconds;
      if (elapsedTime <= 0) {
        elapsedTime = 0;
        stop();
        updateDisplay();
        options.onCompleted?.();
      } else {
        updateDisplay();
      }
    },
    stop: () => {
      clearInterval(timerInterval);
      timerInterval = null;
    },
    resume: () => {
      if (timerInterval === null) startTimer();
    },
    reset: () => {
      clearInterval(timerInterval);
      timerInterval = null;
      elapsedTime = options.MAX_TIMER;
      updateDisplay();
    },
  };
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
    showScreen("matchHistoryPopup", "flex");
    const tableBody = document.getElementById("leaderboardData");
    tableBody.innerHTML = "";
    document.getElementById("titleLB").innerText = "There's no match history";
    return;
  } else {
    showScreen("matchHistoryPopup", "flex");
    const tableBody = document.getElementById("leaderboardData");
    tableBody.innerHTML = "";
    history.forEach((player, index) => {
      const row = document.createElement("tr");
      row.innerHTML = `
      <td>#${index + 1}</td>
      <td>${player.username}</td>
      <td>${player.score}</td>
      `;
      tableBody.appendChild(row);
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
usernameInput.oninput = (e) => {
  btnPlay.disabled = usernameInput.value.trim() === "";
  const username = e.target.value.trim();
  gameState["username"] = username;
};
levelInput.onchange = (e) => {
  const target = e.target.value;
  gameState["level"] = target;
};
selectGun.forEach((gun) => {
  gun.onchange = (e) => {
    const { checked, value } = e.target;
    if (checked) {
      gameState["gun"] = value;
    }
  };
});
selectTarget.forEach((target) => {
  target.onchange = (e) => {
    const { checked, value } = e.target;
    if (checked) {
      gameState["target"] = value;
    }
  };
});
btnPlay.addEventListener("click", function () {
  if (usernameInput.value.trim() === "") {
    alert("Enter your name first!");
    return;
  }
  btnPlay.disabled = true;
  loadCountdown(loadGame);
});

function loadCountdown(callback) {
  showScreen("countPopup", "flex");
  countdown = 3;
  clearInterval(countInterval);
  const countDisplay = document.getElementById("count");
  countDisplay.innerText = countdown;
  countInterval = setInterval(() => {
    countdown--;
    countDisplay.innerText = countdown;
    if (countdown === 0) {
      clearInterval(countInterval);
      closeScreen("countPopup");
      if (callback) callback();
    }
  }, 1000);
}
function loadGame() {
  showScreen("gameScreen", "flex");
  closeScreen("homeScreen");
  closeScreen("countPopup");
  initGameplay();
}

function initGameplay() {
  const playerName = document.getElementById("nameHUD"),
    playerScore = document.getElementById("scoreHUD"),
    playerTime = document.getElementById("timeHUD"),
    timerLevel =
      gameState["level"] === "easy"
        ? 30
        : gameState["level"] === "medium"
          ? 20
          : 15,
    timer = createTimer({
      MAX_TIMER: timerLevel,
      ELEMENT: playerTime,
      onCompleted: () => {
        showScreen("gameOverPopup", "flex");
        overGame();
      },
    });
  gameState["score"] = 0;
  gameState["status"] = "isPlaying";
  playerName.textContent = gameState["username"];
  playerScore.textContent = "0";

  const canvas = document.getElementById("gamePlay"),
    ctx = canvas.getContext("2d"),
    canvasW = canvas.width,
    canvasH = canvas.height;
  let targetImage = new Image(),
    gunImage = new Image();

  function fetchImage() {
    targetImage.src = `/assets/${gameState["target"]}.png`;
    gunImage.src = `/assets/${gameState["gun"]}.png`;
  }
  fetchImage();
  gameState.mouseX = canvasW / 2;
  gameState.mouseY = canvasH / 2;
  const targets = [],
    targetW = 100,
    targetH = 100,
    gap = 20,
    gunH = 200,
    gunW = 300;

  function drawTarget() {
    targets.forEach((target) => {
      if (target.scale < 1) target.scale += 0.07;
      if (target.scale > 1) target.scale = 1;
      const curW = targetW * target.scale;
      const curH = targetH * target.scale;
      ctx.drawImage(
        targetImage,
        target.x + (targetW - curW) / 2,
        target.y + (targetH - curH) / 2,
        curW,
        curH,
      );
    });
  }
  function drawGun() {
    if (gameState.gunAnimY > 0) gameState.gunAnimY -= 5;
    const targetGunX = gameState.mouseX - gunW / 2;
    ctx.drawImage(
      gunImage,
      targetGunX,
      canvasH - gunH + gameState.gunAnimY,
      gunW,
      gunH,
    );
  }
  function drawPointer() {
    ctx.beginPath();
    ctx.arc(gameState.mouseX, gameState.mouseY, 8, 0, Math.PI * 2);
    ctx.strokeStyle = "red";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.closePath();
  }
  let targetInterval = null;
  function spawnTarget() {
    const attempts = 30;
    for (let i = 0; i < attempts; i++) {
      const x = Math.random() * (canvasW - targetW - gap * 2) + gap,
        y = Math.random() * (canvasH - targetH - gunH - gap * 2) + gap;

      let collisionScore = 0;
      targets.forEach((target) => {
        const isCollision =
          x < target.x + targetW + gap &&
          x + targetW + gap > target.x &&
          y < target.y + targetH + gap &&
          y + targetH + gap > target.y;
        if (!isCollision) collisionScore++;
      });
      if (collisionScore === targets.length) {
        targets.push({
          x: x,
          y: y,
          width: targetW,
          height: targetH,
          scale: 0,
          hit: false,
        });
        return;
      }
    }
  }
  function firstSpawnTarget() {
    targets.length = 0;
    for (let i = 0; i < 3; i++) spawnTarget();
  }
  firstSpawnTarget();
  function startSpawnTarget() {
    if (targetInterval === null)
      targetInterval = setInterval(spawnTarget, 3000);
  }
  function stopSpawnTarget() {
    clearInterval(targetInterval);
    targetInterval = null;
  }
  let animationFrameId = null;
  function render() {
    ctx.clearRect(0, 0, canvasW, canvasH);
    drawTarget();
    drawGun();
    drawPointer();
    playerScore.textContent = gameState["score"];
    animationFrameId = requestAnimationFrame(render);
  }
  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    gameState.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    gameState.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  };
  canvas.onclick = () => {
    if (gameState.status !== "isPlaying") return;
    let hitAny = false;
    for (let i = targets.length - 1; i >= 0; i--) {
      const target = targets[i];
      const checkHit =
        gameState.mouseX >= target.x &&
        gameState.mouseX <= target.x + target.width &&
        gameState.mouseY >= target.y &&
        gameState.mouseY <= target.y + target.height;
      if (checkHit) {
        targets.splice(i, 1);
        gameState.score++;
        hitAny = true;
        break;
      }
    }
    if (!hitAny) {
      timer.reduced(5);
    }
  };
  function startGame() {
    render();
    startSpawnTarget();
    timer.start();
  }
  function overGame() {
    gameState.status = "gameOver";
    cancelAnimationFrame(animationFrameId);
    stopSpawnTarget();
    timer.stop();
  }
  function pauseGame() {
    gameState.status = "paused";
    stopSpawnTarget();
    timer.stop();
  }
  startGame();
  btnRestart.forEach((btn) => {
    btn.onclick = () => {
      closeScreen("pausePopup");
      closeScreen("gameOverPopup");
      overGame();
      timer.reset();
      gameState.score = 0;
      gameState.status = "countdown";
      loadCountdown(() => {
        loadGame();
      });
    };
  });
  btnContinue.onclick = () => {
    closeScreen("pausePopup");
    loadCountdown(() => {
      gameState.status = "isPlaying";
      render();
      timer.resume();
      startSpawnTarget();
    });
  };
  btnHome.forEach((btn) => {
    btn.onclick = () => {
      overGame();
      closeScreen("gameOverPopup");
      closeScreen("pausePopup");
      closeScreen("gameScreen");
      closeScreen("matchHistoryPopup");
      gameState.status = "welcome";
      btnPlay.disabled = usernameInput.value.trim() === "";
      showScreen("homeScreen", "flex");
    };
  });
  btnMatchHistory.onclick = () => {
    showScreen("matchHistoryPopup", "flex");
    readData();
  };
  btnSaveScore.onclick = () => {
    saveScore();
  };
  document.onkeydown = (e) => {
    if (e.key === "Escape") {
      if (gameState.status === "isPlaying") {
        showScreen("pausePopup", "flex");
        pauseGame();
      } else if (gameState.status === "paused") {
        btnContinue.click();
      }
    }
    if (e.key === " " || e.key === "Spacebar") {
      if (gameState.status === "isPlaying") {
        e.preventDefault();
        gameState.gun = gameState.gun === "gun1" ? "gun2" : "gun1";
        gameState.gunAnimY = 60;
        fetchImage();
      }
    }
  };
}

const selectSortBy = document.getElementById("lbSort"),
  leaders = document.getElementById("leaderboard");
function updateLeaderboards() {
  const storedData = JSON.parse(localStorage.getItem("shooter_history"));
  if (storedData) {
    const sortBy = selectSortBy.value;
    if (sortBy === "score") {
      storedData.sort((a, b) => b.score - a.score);
    } else if (sortBy === "latest") {
      storedData.sort((a, b) => b.date - a.date);
    }
    leaders.innerHTML = "";
    storedData.forEach((data) => {
      const detail = document.createElement("div");
      detail.className = "detail";
      detail.innerHTML = `           
                    <div class="info">
                      <strong>Name : <span>${data.username}</span></strong>
                      <i>Score : <span>${data.score}</span></i>
                    </div>
                    <button id="${data.username}" class="infobtn"><i>Detail</i></button>
                    <hr>`;
      leaders.append(detail);
    });
  }
}
updateLeaderboards();
selectSortBy.onchange = updateLeaderboards;
