
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const TILE = 32;
const COLS = 30;
const ROWS = 20;

const inventoryElement = document.getElementById("inventory");
const nearbyElement = document.getElementById("nearby");
const messageElement = document.getElementById("message");

const furniture = {
  sofa: { name: "Sofa", emoji: "🛋️", w: 2, h: 1 },
  bed: { name: "Bed", emoji: "🛏️", w: 2, h: 2 },
  table: { name: "Table", emoji: "🪑", w: 2, h: 1 },
  chair: { name: "Chair", emoji: "🪑", w: 1, h: 1 },
  plant: { name: "Plant", emoji: "🪴", w: 1, h: 1 },
  lamp: { name: "Lamp", emoji: "💡", w: 1, h: 1 },
  bookshelf: { name: "Bookshelf", emoji: "📚", w: 2, h: 1 }
};

const originalPickups = [
  { id: 1, type: "sofa", x: 7, y: 6 },
  { id: 2, type: "bed", x: 20, y: 5 },
  { id: 3, type: "table", x: 9, y: 12 },
  { id: 4, type: "chair", x: 12, y: 12 },
  { id: 5, type: "plant", x: 22, y: 13 },
  { id: 6, type: "lamp", x: 17, y: 10 },
  { id: 7, type: "bookshelf", x: 5, y: 14 }
];

let player = { x: 15.5, y: 15 };
let pickups = structuredClone(originalPickups);
let placed = [];
let inventory = {};
let selected = null;
let rotation = 0;
let keys = {};
let lastTime = 0;
let messageTimeout;

function showMessage(message) {
  messageElement.textContent = message;
  messageElement.classList.add("show");
  clearTimeout(messageTimeout);
  messageTimeout = setTimeout(() => {
    messageElement.classList.remove("show");
  }, 1800);
}

function insideHouse(x, y) {
  return x >= 4 && x <= 25 && y >= 3 && y <= 16;
}

function isWall(x, y) {
  if (x < 3 || x > 26 || y < 2 || y > 17) return true;

  if (y === 2 || x === 3 || x === 26) return true;

  if (y === 17 && x !== 14 && x !== 15) return true;

  return false;
}

function getDimensions(type, turn = rotation) {
  const item = furniture[type];
  if (!item) return { w: 1, h: 1 };

  return turn % 2 === 0
    ? { w: item.w, h: item.h }
    : { w: item.h, h: item.w };
}

function overlapsPlaced(x, y, w, h) {
  return placed.some(item => {
    const d = getDimensions(item.type, item.rotation);
    return (
      x < item.x + d.w &&
      x + w > item.x &&
      y < item.y + d.h &&
      y + h > item.y
    );
  });
}

function canPlace(x, y, type) {
  const d = getDimensions(type);

  for (let row = y; row < y + d.h; row++) {
    for (let col = x; col < x + d.w; col++) {
      if (!insideHouse(col, row) || isWall(col, row)) return false;
    }
  }

  if (overlapsPlaced(x, y, d.w, d.h)) return false;

  return true;
}

function collidesWithFurniture(x, y) {
  const px = x - 0.25;
  const py = y - 0.25;
  const pw = 0.5;
  const ph = 0.5;

  return placed.some(item => {
    const d = getDimensions(item.type, item.rotation);
    return (
      px < item.x + d.w &&
      px + pw > item.x &&
      py < item.y + d.h &&
      py + ph > item.y
    );
  });
}

function canWalk(x, y) {
  const points = [
    [x - 0.2, y - 0.2],
    [x + 0.2, y - 0.2],
    [x - 0.2, y + 0.2],
    [x + 0.2, y + 0.2]
  ];

  for (const [px, py] of points) {
    const tx = Math.floor(px);
    const ty = Math.floor(py);

    if (isWall(tx, ty)) return false;

    if (insideHouse(tx, ty) && collidesWithFurniture(px, py)) {
      return false;
    }
  }

  return true;
}

function nearestPickup() {
  let nearest = null;
  let bestDistance = Infinity;

  for (const item of pickups) {
    const distance = Math.hypot(
      player.x - (item.x + 0.5),
      player.y - (item.y + 0.5)
    );

    if (distance < bestDistance) {
      nearest = item;
      bestDistance = distance;
    }
  }

  return bestDistance <= 1.5 ? nearest : null;
}

function collectItem() {
  const item = nearestPickup();

  if (!item) {
    showMessage("No furniture nearby. Explore the house!");
    return;
  }

  inventory[item.type] = (inventory[item.type] || 0) + 1;
  pickups = pickups.filter(p => p.id !== item.id);

  if (!selected) selected = item.type;

  renderInventory();
  updateProgress();
  showMessage(`${furniture[item.type].name} collected!`);
  saveGame();
}

function placeItem(tileX, tileY) {
  if (!selected || !inventory[selected]) {
    showMessage("Select furniture from your inventory first.");
    return;
  }

  if (!canPlace(tileX, tileY, selected)) {
    showMessage("You can't place furniture there.");
    return;
  }

  const d = getDimensions(selected);

  if (
    player.x >= tileX && player.x <= tileX + d.w &&
    player.y >= tileY && player.y <= tileY + d.h
  ) {
    showMessage("Move away before placing furniture.");
    return;
  }

  placed.push({
    type: selected,
    x: tileX,
    y: tileY,
    rotation
  });

  inventory[selected]--;

  if (inventory[selected] <= 0) {
    delete inventory[selected];
    selected = Object.keys(inventory)[0] || null;
  }

  renderInventory();
  updateProgress();
  showMessage(`${furniture[placed[placed.length - 1].type].name} placed!`);
  saveGame();
}

function renderInventory() {
  inventoryElement.innerHTML = "";

  const types = Object.keys(furniture).filter(
    type => inventory[type] > 0
  );

  if (types.length === 0) {
    inventoryElement.innerHTML =
      '<p class="muted">Your inventory is empty. Find furniture boxes!</p>';
    return;
  }

  for (const type of types) {
    const item = furniture[type];
    const button = document.createElement("button");

    button.className =
      "inventory-item" + (selected === type ? " selected" : "");

    button.innerHTML = `
      <span class="emoji">${item.emoji}</span>
      ${item.name}
      <small>Quantity: ${inventory[type]}</small>
    `;

    button.addEventListener("click", () => {
      selected = type;
      rotation = 0;
      renderInventory();
      showMessage(`${item.name} selected. Click the floor to place it.`);
    });

    inventoryElement.appendChild(button);
  }
}

function updateNearby() {
  const item = nearestPickup();

  if (!item) {
    nearbyElement.textContent = "No furniture nearby. Explore the house.";
    return;
  }

  nearbyElement.innerHTML = `
    <strong>${furniture[item.type].emoji} ${furniture[item.type].name}</strong>
    <p>Press E to collect this furniture.</p>
  `;
}

function updateProgress() {
  const total = originalPickups.length;
  const collected = total - pickups.length;
  const placedCount = placed.length;
  const percent = Math.round((placedCount / total) * 100);

  document.getElementById("progressBar").style.width =
    `${Math.min(percent, 100)}%`;

  document.getElementById("progressText").textContent =
    `${placedCount} furniture items placed • ${collected}/${total} collected`;
}

function drawGround() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#548b45" : "#4c813f";
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }
}

function drawHouse() {
  // House floor
  for (let y = 3; y <= 16; y++) {
    for (let x = 4; x <= 25; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#d6bd8d" : "#cdb382";
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
  }

  // Outer walls
  ctx.fillStyle = "#70452e";
  ctx.fillRect(3 * TILE, 2 * TILE, 24 * TILE, TILE);
  ctx.fillRect(3 * TILE, 2 * TILE, TILE, 16 * TILE);
  ctx.fillRect(26 * TILE, 2 * TILE, TILE, 16 * TILE);

  // Bottom wall, leaving a doorway
  ctx.fillRect(3 * TILE, 17 * TILE, 11 * TILE, TILE);
  ctx.fillRect(16 * TILE, 17 * TILE, 11 * TILE, TILE);

  // Wall highlights
  ctx.fillStyle = "#986341";
  ctx.fillRect(3 * TILE, 2 * TILE, 24 * TILE, 5);
  ctx.fillRect(3 * TILE, 2 * TILE, 5, 16 * TILE);
  ctx.fillRect(26 * TILE, 2 * TILE, 5, 16 * TILE);

  // Door
  ctx.fillStyle = "#8b572e";
  ctx.fillRect(14 * TILE, 17 * TILE, 2 * TILE, TILE);
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.arc(15.6 * TILE, 17.5 * TILE, 3, 0, Math.PI * 2);
  ctx.fill();

  // Window details
  ctx.fillStyle = "#93d5e8";
  ctx.fillRect(8 * TILE, 2 * TILE + 7, 3 * TILE, 13);
  ctx.fillRect(20 * TILE, 2 * TILE + 7, 3 * TILE, 13);
  ctx.strokeStyle = "#e0f2fe";
  ctx.lineWidth = 3;
  ctx.strokeRect(8 * TILE, 2 * TILE + 7, 3 * TILE, 13);
  ctx.strokeRect(20 * TILE, 2 * TILE + 7, 3 * TILE, 13);
}

function drawPickups() {
  for (const item of pickups) {
    const x = item.x * TILE;
    const y = item.y * TILE;

    ctx.fillStyle = "#9a642f";
    ctx.fillRect(x + 4, y + 5, 24, 23);

    ctx.fillStyle = "#d99b4c";
    ctx.fillRect(x + 4, y + 5, 24, 5);

    ctx.fillStyle = "#fef3c7";
    ctx.font = "17px Arial";
    ctx.textAlign = "center";
    ctx.fillText("?", x + 16, y + 22);

    ctx.fillStyle = "#ffffff";
    ctx.font = "10px Arial";
    ctx.fillText("E", x + 16, y + 2);
  }
}

function drawPlacedFurniture() {
  for (const item of placed) {
    const d = getDimensions(item.type, item.rotation);
    const x = item.x * TILE;
    const y = item.y * TILE;
    const width = d.w * TILE;
    const height = d.h * TILE;

    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(x + 3, y + 5, width - 4, height - 4);

    ctx.fillStyle = "#ffffff";
    ctx.font = `${Math.min(width, height) * 0.65}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      furniture[item.type].emoji,
      x + width / 2,
      y + height / 2
    );
  }
}

function drawPlayer() {
  const x = player.x * TILE;
  const y = player.y * TILE;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Character
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(x - 9, y - 10, 18, 21);

  ctx.fillStyle = "#f3c9a2";
  ctx.fillRect(x - 7, y - 19, 14, 12);

  ctx.fillStyle = "#38251d";
  ctx.fillRect(x - 8, y - 21, 16, 5);

  ctx.fillStyle = "#111827";
  ctx.fillRect(x - 4, y - 14, 2, 2);
  ctx.fillRect(x + 3, y - 14, 2, 2);
}

function drawPlacementPreview() {
  if (!selected || !inventory[selected]) return;

  const d = getDimensions(selected);
  const mouse = canvasMouse;

  if (!mouse) return;

  const x = mouse.x * TILE;
  const y = mouse.y * TILE;
  const valid = canPlace(mouse.x, mouse.y, selected);

  ctx.fillStyle = valid
    ? "rgba(34,197,94,0.35)"
    : "rgba(239,68,68,0.35)";

  ctx.fillRect(x, y, d.w * TILE, d.h * TILE);
  ctx.strokeStyle = valid ? "#22c55e" : "#ef4444";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, d.w * TILE, d.h * TILE);
}

let canvasMouse = null;

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawGround();
  drawHouse();
  drawPickups();
  drawPlacedFurniture();
  drawPlacementPreview();
  drawPlayer();
}

function update(delta) {
  let dx = 0;
  let dy = 0;

  if (keys.w || keys.ArrowUp) dy--;
  if (keys.s || keys.ArrowDown) dy++;
  if (keys.a || keys.ArrowLeft) dx--;
  if (keys.d || keys.ArrowRight) dx++;

  if (dx && dy) {
    dx *= 0.7071;
    dy *= 0.7071;
  }

  const speed = 4.5;
  const nextX = player.x + dx * speed * delta;
  const nextY = player.y + dy * speed * delta;

  if (canWalk(nextX, player.y)) player.x = nextX;
  if (canWalk(player.x, nextY)) player.y = nextY;

  updateNearby();
}

function gameLoop(time) {
  const delta = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  update(delta);
  draw();

  requestAnimationFrame(gameLoop);
}

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (
    ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)
  ) {
    event.preventDefault();
  }

  if (key === "e" && !event.repeat) {
    collectItem();
  }

  if (key === "r" && !event.repeat && selected) {
    rotation = (rotation + 1) % 2;
    showMessage("Furniture rotated.");
  }

  keys[key] = true;
});

document.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  keys = {};
});

canvas.addEventListener("mousemove", event => {
  const rect = canvas.getBoundingClientRect();

  canvasMouse = {
    x: Math.floor((event.clientX - rect.left) * canvas.width / rect.width / TILE),
    y: Math.floor((event.clientY - rect.top) * canvas.height / rect.height / TILE)
  };
});

canvas.addEventListener("mouseleave", () => {
  canvasMouse = null;
});

canvas.addEventListener("click", event => {
  const rect = canvas.getBoundingClientRect();

  const tileX = Math.floor(
    (event.clientX - rect.left) * canvas.width / rect.width / TILE
  );

  const tileY = Math.floor(
    (event.clientY - rect.top) * canvas.height / rect.height / TILE
  );

  placeItem(tileX, tileY);
});

function saveGame() {
  const data = {
    player,
    pickups,
    placed,
    inventory,
    selected
  };

  try {
    localStorage.setItem("blockHouseSave", JSON.stringify(data));
    document.getElementById("saveStatus").textContent = "Saved locally";
  } catch {
    document.getElementById("saveStatus").textContent = "Save unavailable";
    showMessage("Your browser could not save the game.");
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem("blockHouseSave");
    if (!raw) return;

    const data = JSON.parse(raw);

    if (
      !data ||
      !Array.isArray(data.pickups) ||
      !Array.isArray(data.placed) ||
      typeof data.inventory !== "object" ||
      !data.inventory
    ) return;

    if (
      data.player &&
      Number.isFinite(data.player.x) &&
      Number.isFinite(data.player.y) &&
      canWalk(data.player.x, data.player.y)
    ) {
      player = data.player;
    }

    pickups = data.pickups.filter(item =>
      furniture[item.type] &&
      Number.isFinite(item.x) &&
      Number.isFinite(item.y)
    );

    placed = [];

    for (const item of data.placed) {
      if (
        furniture[item.type] &&
        Number.isInteger(item.x) &&
        Number.isInteger(item.y) &&
        canPlace(item.x, item.y, item.type)
      ) {
        placed.push({
          type: item.type,
          x: item.x,
          y: item.y,
          rotation: item.rotation === 1 ? 1 : 0
        });
      }
    }

    inventory = {};

    for (const [type, amount] of Object.entries(data.inventory)) {
      if (
        furniture[type] &&
        Number.isInteger(amount) &&
        amount > 0 &&
        amount < 100
      ) {
        inventory[type] = amount;
      }
    }

    selected =
      furniture[data.selected] && inventory[data.selected] > 0
        ? data.selected
        : Object.keys(inventory)[0] || null;
  } catch {
    showMessage("Could not load the previous save.");
  }
}

document.getElementById("saveButton").addEventListener("click", () => {
  saveGame();
  showMessage("Game saved!");
});

document.getElementById("resetButton").addEventListener("click", () => {
  if (!confirm("Start a new game? Your saved house will be erased.")) return;

  localStorage.removeItem("blockHouseSave");

  player = { x: 15.5, y: 15 };
  pickups = structuredClone(originalPickups);
  placed = [];
  inventory = {};
  selected = null;
  rotation = 0;

  renderInventory();
  updateProgress();
  showMessage("A fresh house! Start decorating.");
});

loadGame();
renderInventory();
updateProgress();
requestAnimationFrame(gameLoop);

