const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const ANSWER_WEBHOOK = "https://date-invite-telegram.mr7964250.workers.dev";

async function sendAnswers() {
  if (!ANSWER_WEBHOOK) return;

  try {
    await fetch(ANSWER_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        activity: state.activity,
        place: state.place,
        cuisine: state.cuisine,
        day: state.day,
        time: state.time,
      }),
      keepalive: true,
    });
  } catch (error) {
    /* ответ всё равно показываем */
  }
}

const state = {
  activity: "",
  place: "",
  cuisine: "",
  day: "",
  time: "",
};

const progressDots = $$(".progress__dot");
let isTransitioning = false;

function setProgress(step) {
  progressDots.forEach((dot, index) => {
    dot.classList.toggle("is-done", index < step - 1);
    dot.classList.toggle("is-active", index === step - 1);
  });
}

function showScreen(id, step) {
  const next = document.getElementById(id);
  const current = document.querySelector(".screen.is-active");

  if (!next || next === current || isTransitioning) return;

  const reveal = () => {
    if (current) current.classList.remove("is-active", "is-leaving");
    next.classList.add("is-active");
    setProgress(step);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion.matches ? "auto" : "smooth" });

    const heading = next.querySelector("h1, h2");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }

    isTransitioning = false;
  };

  if (!current) {
    reveal();
    return;
  }

  isTransitioning = true;
  current.classList.add("is-leaving");
  window.setTimeout(reveal, 200);
}

function createBackgroundHearts() {
  const layer = $("#hearts");
  const symbols = ["♥", "♡"];
  const total = window.innerWidth < 640 ? 10 : 17;

  for (let i = 0; i < total; i += 1) {
    const heart = document.createElement("span");
    heart.className = "heart";
    heart.textContent = symbols[i % symbols.length];
    heart.style.left = `${Math.random() * 100}%`;
    heart.style.fontSize = `${10 + Math.random() * 20}px`;
    heart.style.setProperty("--heart-opacity", (0.12 + Math.random() * 0.28).toFixed(2));
    heart.style.setProperty("--drift", `${-70 + Math.random() * 140}px`);
    heart.style.setProperty("--rotate", `${-45 + Math.random() * 90}deg`);
    heart.style.animationDuration = `${14 + Math.random() * 18}s`;
    heart.style.animationDelay = `${-Math.random() * 26}s`;
    layer.append(heart);
  }
}

function celebrate() {
  if (prefersReducedMotion.matches) return;

  const layer = $("#celebration");
  const colors = ["#c4657e", "#d990a3", "#e2b189", "#b45f78"];
  const symbols = ["♥", "♡", "♥", "✦"];

  for (let i = 0; i < 20; i += 1) {
    const piece = document.createElement("span");
    piece.className = "burst";
    piece.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    piece.style.setProperty("--x", `${Math.random() * 100}vw`);
    piece.style.setProperty("--size", `${12 + Math.random() * 18}px`);
    piece.style.setProperty("--duration", `${1.8 + Math.random() * 1.7}s`);
    piece.style.setProperty("--delay", `${Math.random() * 0.45}s`);
    piece.style.setProperty("--drift-x", `${-80 + Math.random() * 160}px`);
    piece.style.setProperty("--rot", `${-100 + Math.random() * 200}deg`);
    piece.style.color = colors[Math.floor(Math.random() * colors.length)];
    layer.append(piece);
    piece.addEventListener("animationend", () => piece.remove());
  }
}

const noBtn = $("#noBtn");
const noHint = $("#noHint");
const yesBtn = $("#yesBtn");
const inviteScreen = $("#screen-invite");
const dodgeLabels = ["Нет", "Точно нет?", "Уверена?", "Ну пожалуйста", "Не поймаешь", "Сдавайся"];
const fleeRadius = 96;
const fleeCooldown = 330;
let dodgeCount = 0;
let noPlaceholder = null;
let fleeCooldownUntil = 0;
let runTimer = null;
let lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function distanceToRect(x, y, rect) {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return Math.hypot(dx, dy);
}

function detachNoButton() {
  if (noPlaceholder) return;

  const rect = noBtn.getBoundingClientRect();
  noPlaceholder = document.createElement("span");
  noPlaceholder.className = "no-placeholder";
  noPlaceholder.setAttribute("aria-hidden", "true");
  noPlaceholder.style.width = `${rect.width}px`;
  noPlaceholder.style.height = `${rect.height}px`;
  noBtn.before(noPlaceholder);
  noBtn.style.width = `${rect.width}px`;
  noBtn.style.height = `${rect.height}px`;
  noBtn.style.left = `${rect.left}px`;
  noBtn.style.top = `${rect.top}px`;
  noBtn.classList.add("is-dodging");
  document.body.append(noBtn);
}

function pickFleeTarget(cursorX, cursorY) {
  const pad = 16;
  const rect = noBtn.getBoundingClientRect();
  const width = noBtn.offsetWidth;
  const height = noBtn.offsetHeight;
  const maxLeft = Math.max(pad, window.innerWidth - width - pad);
  const maxTop = Math.max(pad, window.innerHeight - height - pad);
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const yesRect = yesBtn.getBoundingClientRect();
  const hintRect = noHint.getBoundingClientRect();
  const avoidHint = noHint.classList.contains("is-visible");

  const isClear = (left, top) => {
    const right = left + width;
    const bottom = top + height;
    const hitsYes =
      left < yesRect.right + 14 &&
      right > yesRect.left - 14 &&
      top < yesRect.bottom + 14 &&
      bottom > yesRect.top - 14;
    const hitsHint =
      avoidHint &&
      left < hintRect.right + 12 &&
      right > hintRect.left - 12 &&
      top < hintRect.bottom + 12 &&
      bottom > hintRect.top - 12;
    const targetDistance = Math.hypot(left + width / 2 - cursorX, top + height / 2 - cursorY);
    return !hitsYes && !hitsHint && targetDistance > fleeRadius + 80;
  };

  const dx = centerX - cursorX;
  const dy = centerY - cursorY;
  const length = Math.hypot(dx, dy) || 1;
  const step = 230 + Math.random() * 120;
  const preferredLeft = clamp(centerX + (dx / length) * step - width / 2, pad, maxLeft);
  const preferredTop = clamp(centerY + (dy / length) * step - height / 2, pad, maxTop);

  if (isClear(preferredLeft, preferredTop)) {
    return { left: preferredLeft, top: preferredTop };
  }

  let best = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const left = pad + Math.random() * Math.max(0, maxLeft - pad);
    const top = pad + Math.random() * Math.max(0, maxTop - pad);

    if (!isClear(left, top)) continue;

    const targetDistance = Math.hypot(left + width / 2 - cursorX, top + height / 2 - cursorY);
    const travel = Math.hypot(left + width / 2 - centerX, top + height / 2 - centerY);
    const score = targetDistance + Math.random() * 90 - Math.abs(travel - 280) * 0.28;

    if (score > bestScore) {
      bestScore = score;
      best = { left, top };
    }
  }

  if (best) return best;

  return {
    left: cursorX < window.innerWidth / 2 ? maxLeft : pad,
    top: cursorY < window.innerHeight / 2 ? maxTop : pad,
  };
}

function fleeFrom(cursorX, cursorY, force = false) {
  if (!inviteScreen.classList.contains("is-active") || inviteScreen.classList.contains("is-leaving")) return;

  const now = performance.now();
  const near = distanceToRect(cursorX, cursorY, noBtn.getBoundingClientRect()) <= fleeRadius;

  if (!force && (!near || now < fleeCooldownUntil)) return;

  detachNoButton();
  dodgeCount += 1;
  noBtn.textContent = dodgeLabels[Math.min(dodgeCount, dodgeLabels.length - 1)];
  noBtn.style.width = "auto";
  void noBtn.offsetWidth;

  const target = pickFleeTarget(cursorX, cursorY);
  const direction = target.left - noBtn.getBoundingClientRect().left;

  noBtn.style.setProperty("--tilt", `${clamp(direction / 32, -7, 7)}deg`);
  noBtn.style.left = `${target.left}px`;
  noBtn.style.top = `${target.top}px`;

  noBtn.classList.add("is-running");
  window.clearTimeout(runTimer);
  runTimer = window.setTimeout(() => noBtn.classList.remove("is-running"), fleeCooldown);

  fleeCooldownUntil = now + fleeCooldown;
}

function dodge(event) {
  if (event) event.preventDefault();

  const rect = noBtn.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const hasCoordinates = event && (event.clientX || event.clientY);
  const cursorX = hasCoordinates ? event.clientX : lastPointer.x || centerX;
  const cursorY = hasCoordinates ? event.clientY : lastPointer.y || centerY;

  fleeFrom(cursorX, cursorY, true);
}

function resetNoButton() {
  if (runTimer) window.clearTimeout(runTimer);
  noBtn.classList.remove("is-dodging", "is-running");
  noBtn.removeAttribute("style");
  noBtn.textContent = "Нет";
  dodgeCount = 0;
  fleeCooldownUntil = 0;

  if (noPlaceholder) {
    noPlaceholder.replaceWith(noBtn);
    noPlaceholder = null;
  }

  noHint.classList.remove("is-visible");
  noHint.textContent = "";
}

["pointerenter", "pointerdown", "click"].forEach((eventName) => {
  noBtn.addEventListener(eventName, dodge);
});

document.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return;

  lastPointer.x = event.clientX;
  lastPointer.y = event.clientY;
  fleeFrom(event.clientX, event.clientY);
}, { passive: true });

window.addEventListener("resize", () => {
  if (!noBtn.classList.contains("is-dodging")) return;

  const pad = 12;
  const left = Number.parseFloat(noBtn.style.left) || 0;
  const top = Number.parseFloat(noBtn.style.top) || 0;
  const maxLeft = Math.max(pad, window.innerWidth - noBtn.offsetWidth - pad);
  const maxTop = Math.max(pad, window.innerHeight - noBtn.offsetHeight - pad);

  noBtn.style.left = `${Math.min(Math.max(left, pad), maxLeft)}px`;
  noBtn.style.top = `${Math.min(Math.max(top, pad), maxTop)}px`;
});

yesBtn.addEventListener("click", () => {
  resetNoButton();
  showScreen("screen-activity", 2);
});

const activityButtons = $$("[data-activity]");
const choiceButtons = $$(".choice[data-place]");
const placeContinue = $("#placeContinue");

function applyPlaceFilter() {
  choiceButtons.forEach((button) => {
    const isMatch = !state.activity || button.dataset.type === state.activity;
    button.hidden = !isMatch;

    if (!isMatch) {
      button.classList.remove("is-selected");
      button.setAttribute("aria-pressed", "false");
    }
  });
}

activityButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activityButtons.forEach((item) => {
      const isSelected = item === button;
      item.classList.toggle("is-selected", isSelected);
      item.setAttribute("aria-pressed", String(isSelected));
    });

    state.activity = button.dataset.activity;
    state.place = "";
    placeContinue.hidden = true;
    choiceButtons.forEach((item) => {
      item.classList.remove("is-selected");
      item.setAttribute("aria-pressed", "false");
    });

    applyPlaceFilter();
    showScreen("screen-place", 3);
  });
});

choiceButtons.forEach((button) => {
  button.addEventListener("click", () => {
    choiceButtons.forEach((item) => {
      const isSelected = item === button;
      item.classList.toggle("is-selected", isSelected);
      item.setAttribute("aria-pressed", String(isSelected));
    });

    state.place = button.dataset.place;
    placeContinue.hidden = false;
  });
});

$("#placeNext").addEventListener("click", () => {
  if (!state.place) return;
  state.cuisine = "";
  cuisineContinue.hidden = true;
  cuisineButtons.forEach((item) => {
    item.classList.remove("is-selected");
    item.setAttribute("aria-pressed", "false");
  });
  applyCuisineAvailability();
  showScreen("screen-cuisine", 4);
});

const cuisineButtons = $$("[data-cuisine]");
const cuisineContinue = $("#cuisineContinue");

function applyCuisineAvailability() {
  cuisineButtons.forEach((button) => {
    const requiredPlace = button.dataset.availableFor;
    const isAvailable = !requiredPlace || requiredPlace === state.place;
    button.hidden = !isAvailable;

    if (!isAvailable) {
      button.classList.remove("is-selected");
      button.setAttribute("aria-pressed", "false");
      if (state.cuisine === button.dataset.cuisine) {
        state.cuisine = "";
        cuisineContinue.hidden = true;
      }
    }
  });
}

cuisineButtons.forEach((button) => {
  button.addEventListener("click", () => {
    cuisineButtons.forEach((item) => {
      const isSelected = item === button;
      item.classList.toggle("is-selected", isSelected);
      item.setAttribute("aria-pressed", String(isSelected));
    });

    state.cuisine = button.dataset.cuisine;
    cuisineContinue.hidden = false;
  });
});

$("#cuisineNext").addEventListener("click", () => {
  if (!state.cuisine) return;
  showScreen("screen-time", 5);
});

const dayButtons = $$(".day");
const timeInput = $("#timeInput");
const timeContinue = $("#timeContinue");

function syncTimeContinue() {
  timeContinue.hidden = !(state.day && state.time);
}

dayButtons.forEach((button) => {
  button.addEventListener("click", () => {
    dayButtons.forEach((item) => {
      const isSelected = item === button;
      item.classList.toggle("is-selected", isSelected);
      item.setAttribute("aria-pressed", String(isSelected));
    });

    state.day = button.dataset.day;
    syncTimeContinue();
  });
});

timeInput.addEventListener("input", () => {
  state.time = timeInput.value.trim();
  syncTimeContinue();
});

function fillSummary(element) {
  const values = [state.place, state.cuisine, state.day, state.time].filter(Boolean);
  element.replaceChildren();

  values.forEach((value) => {
    const chip = document.createElement("span");
    chip.className = "summary__chip";
    chip.textContent = value;
    element.append(chip);
  });

  element.hidden = values.length === 0;
}

$("#timeNext").addEventListener("click", () => {
  if (!state.day || !state.time) return;
  showSuccess();
});

$$(".back").forEach((button) => {
  button.addEventListener("click", () => {
    showScreen(button.dataset.back, Number(button.dataset.step));
  });
});

function showSuccess() {
  fillSummary($("#successSummary"));
  sendAnswers();
  showScreen("screen-success", 6);
  celebrate();
}

$("#restartBtn").addEventListener("click", () => {
  state.activity = "";
  state.place = "";
  state.cuisine = "";
  state.day = "";
  state.time = "";

  activityButtons.forEach((button) => {
    button.classList.remove("is-selected");
    button.setAttribute("aria-pressed", "false");
  });

  choiceButtons.forEach((button) => {
    button.hidden = false;
    button.classList.remove("is-selected");
    button.setAttribute("aria-pressed", "false");
  });

  cuisineButtons.forEach((button) => {
    button.classList.remove("is-selected");
    button.setAttribute("aria-pressed", "false");
  });

  dayButtons.forEach((button) => {
    button.classList.remove("is-selected");
    button.setAttribute("aria-pressed", "false");
  });

  timeInput.value = "";
  placeContinue.hidden = true;
  cuisineContinue.hidden = true;
  timeContinue.hidden = true;
  fillSummary($("#successSummary"));
  resetNoButton();
  showScreen("screen-invite", 1);
});

createBackgroundHearts();
setProgress(1);
