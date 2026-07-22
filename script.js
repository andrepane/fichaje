"use strict";

/*
 * VERSIÓN LOCAL
 * Los datos se guardan en localStorage.
 *
 * Cuando añadas Firebase, sustituye las funciones:
 * - loadWorkers()
 * - saveWorkers()
 * - loadPunches()
 * - savePunches()
 */

const ADMIN_CODE = "2580";

const INITIAL_WORKERS = [
  {
    id: crypto.randomUUID(),
    name: "Ana Ruiz",
    pin: "1234",
    active: true
  },
  {
    id: crypto.randomUUID(),
    name: "Carlos Vega",
    pin: "5678",
    active: true
  }
];

let currentWorker = null;

/* ELEMENTOS */

const views = document.querySelectorAll(".view");

const workerLoginView = document.querySelector("#workerLoginView");
const workerView = document.querySelector("#workerView");
const adminLoginView = document.querySelector("#adminLoginView");
const adminView = document.querySelector("#adminView");

const logoutButton = document.querySelector("#logoutButton");

const workerLoginForm = document.querySelector("#workerLoginForm");
const workerNameInput = document.querySelector("#workerName");
const workerPinInput = document.querySelector("#workerPin");
const workerLoginError = document.querySelector("#workerLoginError");

const showAdminLoginButton = document.querySelector(
  "#showAdminLoginButton"
);

const backToWorkerLoginButton = document.querySelector(
  "#backToWorkerLoginButton"
);

const workerGreeting = document.querySelector("#workerGreeting");
const workerStatus = document.querySelector("#workerStatus");
const workerStatusTitle = document.querySelector("#workerStatusTitle");
const workerStatusText = document.querySelector("#workerStatusText");
const punchButton = document.querySelector("#punchButton");
const punchButtonText = document.querySelector("#punchButtonText");
const punchMessage = document.querySelector("#punchMessage");
const changeWorkerButton = document.querySelector("#changeWorkerButton");

const adminLoginForm = document.querySelector("#adminLoginForm");
const adminCodeInput = document.querySelector("#adminCode");
const adminLoginError = document.querySelector("#adminLoginError");

const currentDate = document.querySelector("#currentDate");
const workingNow = document.querySelector("#workingNow");
const activeWorkersCount = document.querySelector(
  "#activeWorkersCount"
);
const punchesCount = document.querySelector("#punchesCount");
const todayHours = document.querySelector("#todayHours");
const workersTotal = document.querySelector("#workersTotal");
const workersList = document.querySelector("#workersList");
const punchesList = document.querySelector("#punchesList");

const addWorkerForm = document.querySelector("#addWorkerForm");
const newWorkerNameInput = document.querySelector("#newWorkerName");
const newWorkerPinInput = document.querySelector("#newWorkerPin");
const addWorkerMessage = document.querySelector("#addWorkerMessage");

/* ALMACENAMIENTO */

function loadWorkers() {
  const savedWorkers = localStorage.getItem("obraWorkers");

  if (!savedWorkers) {
    saveWorkers(INITIAL_WORKERS);
    return INITIAL_WORKERS;
  }

  try {
    return JSON.parse(savedWorkers);
  } catch {
    saveWorkers(INITIAL_WORKERS);
    return INITIAL_WORKERS;
  }
}

function saveWorkers(workers) {
  localStorage.setItem("obraWorkers", JSON.stringify(workers));
}

function loadPunches() {
  const savedPunches = localStorage.getItem("obraPunches");

  if (!savedPunches) {
    return [];
  }

  try {
    return JSON.parse(savedPunches);
  } catch {
    return [];
  }
}

function savePunches(punches) {
  localStorage.setItem("obraPunches", JSON.stringify(punches));
}

/* UTILIDADES */

function showView(view) {
  views.forEach((element) => {
    element.classList.add("hidden");
  });

  view.classList.remove("hidden");

  logoutButton.classList.toggle(
    "hidden",
    view !== adminView
  );
}

function showMessage(element, text, type = "error") {
  element.textContent = text;
  element.classList.remove("hidden", "error", "success");
  element.classList.add(type);
}

function hideMessage(element) {
  element.textContent = "";
  element.classList.add("hidden");
}

function normalizeText(text) {
  return text.trim().toLocaleLowerCase("es");
}

function formatTime(dateValue) {
  return new Intl.DateTimeFormat("es-ES", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(dateValue));
}

function formatDate(dateValue) {
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(new Date(dateValue));
}

function formatLongDate(dateValue) {
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(dateValue));
}

function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours} h ${remainingMinutes} min`;
}

function isToday(dateValue) {
  const date = new Date(dateValue);
  const today = new Date();

  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function getWorkerPunches(workerId) {
  return loadPunches()
    .filter((punch) => punch.workerId === workerId)
    .sort((a, b) => {
      return new Date(a.timestamp) - new Date(b.timestamp);
    });
}

function getLastPunch(workerId) {
  const workerPunches = getWorkerPunches(workerId);

  if (workerPunches.length === 0) {
    return null;
  }

  return workerPunches[workerPunches.length - 1];
}

function isWorkerInside(workerId) {
  const lastPunch = getLastPunch(workerId);

  return lastPunch?.type === "in";
}

function getTodayMinutes(workerId) {
  const todayPunches = getWorkerPunches(workerId).filter((punch) => {
    return isToday(punch.timestamp);
  });

  let entranceTime = null;
  let totalMilliseconds = 0;

  todayPunches.forEach((punch) => {
    const timestamp = new Date(punch.timestamp).getTime();

    if (punch.type === "in") {
      entranceTime = timestamp;
    }

    if (punch.type === "out" && entranceTime !== null) {
      totalMilliseconds += timestamp - entranceTime;
      entranceTime = null;
    }
  });

  /*
   * Si el trabajador sigue dentro, se cuentan las horas
   * desde su última entrada hasta el momento actual.
   */
  if (entranceTime !== null) {
    totalMilliseconds += Date.now() - entranceTime;
  }

  return Math.max(
    0,
    Math.round(totalMilliseconds / 60000)
  );
}

/* ACCESO DEL TRABAJADOR */

workerLoginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  hideMessage(workerLoginError);

  const enteredName = normalizeText(workerNameInput.value);
  const enteredPin = workerPinInput.value;

  const worker = loadWorkers().find((item) => {
    return (
      normalizeText(item.name) === enteredName &&
      item.pin === enteredPin &&
      item.active
    );
  });

  if (!worker) {
    showMessage(
      workerLoginError,
      "El nombre o el PIN no son correctos."
    );

    return;
  }

  currentWorker = worker;
  renderWorkerView();
  showView(workerView);
});

function renderWorkerView() {
  if (!currentWorker) {
    return;
  }

  hideMessage(punchMessage);

  const lastPunch = getLastPunch(currentWorker.id);
  const workerInside = lastPunch?.type === "in";

  workerGreeting.textContent = `Hola, ${currentWorker.name}`;

  workerStatus.classList.toggle("inside", workerInside);

  if (workerInside) {
    workerStatusTitle.textContent = "En la obra";
    workerStatusText.textContent =
      `Entrada a las ${formatTime(lastPunch.timestamp)}`;

    punchButtonText.textContent = "Fichar salida";
    punchButton.classList.add("exit");
  } else {
    workerStatusTitle.textContent = "Fuera de la obra";

    workerStatusText.textContent = lastPunch
      ? `Última salida a las ${formatTime(lastPunch.timestamp)}`
      : "Jornada sin iniciar";

    punchButtonText.textContent = "Fichar entrada";
    punchButton.classList.remove("exit");
  }
}

punchButton.addEventListener("click", () => {
  if (!currentWorker) {
    return;
  }

  const punches = loadPunches();
  const workerInside = isWorkerInside(currentWorker.id);
  const punchType = workerInside ? "out" : "in";
  const timestamp = new Date().toISOString();

  punches.push({
    id: crypto.randomUUID(),
    workerId: currentWorker.id,
    type: punchType,
    timestamp
  });

  savePunches(punches);
  renderWorkerView();

  const action = punchType === "in" ? "Entrada" : "Salida";

  showMessage(
    punchMessage,
    `${action} registrada a las ${formatTime(timestamp)}.`,
    "success"
  );
});

changeWorkerButton.addEventListener("click", () => {
  currentWorker = null;

  workerLoginForm.reset();
  hideMessage(workerLoginError);
  hideMessage(punchMessage);

  showView(workerLoginView);
});

/* ACCESO DE RESPONSABLES */

showAdminLoginButton.addEventListener("click", () => {
  adminLoginForm.reset();
  hideMessage(adminLoginError);
  showView(adminLoginView);
});

backToWorkerLoginButton.addEventListener("click", () => {
  adminLoginForm.reset();
  hideMessage(adminLoginError);
  showView(workerLoginView);
});

adminLoginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  hideMessage(adminLoginError);

  if (adminCodeInput.value !== ADMIN_CODE) {
    showMessage(
      adminLoginError,
      "El código de responsable no es correcto."
    );

    return;
  }

  adminLoginForm.reset();
  renderAdminView();
  showView(adminView);
});

logoutButton.addEventListener("click", () => {
  showView(workerLoginView);
});

/* PANEL DE RESPONSABLES */

function renderAdminView() {
  const workers = loadWorkers();
  const punches = loadPunches();

  currentDate.textContent = formatLongDate(new Date());

  const activeWorkers = workers.filter((worker) => {
    return worker.active;
  });

  const workersInside = workers.filter((worker) => {
    return worker.active && isWorkerInside(worker.id);
  });

  const totalTodayMinutes = workers.reduce((total, worker) => {
    return total + getTodayMinutes(worker.id);
  }, 0);

  workingNow.textContent = workersInside.length;
  activeWorkersCount.textContent = activeWorkers.length;
  punchesCount.textContent = punches.length;
  todayHours.textContent = formatMinutes(totalTodayMinutes);
  workersTotal.textContent = `${workers.length} en plantilla`;

  renderWorkersList(workers);
  renderPunchesList(punches, workers);
}

function renderWorkersList(workers) {
  workersList.replaceChildren();

  if (workers.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "empty-message";
    emptyMessage.textContent = "No hay trabajadores registrados.";

    workersList.append(emptyMessage);
    return;
  }

  workers.forEach((worker) => {
    const workerInside = isWorkerInside(worker.id);
    const lastPunch = getLastPunch(worker.id);

    const row = document.createElement("article");
    row.className = "worker-row";

    const statusDot = document.createElement("span");
    statusDot.className = "worker-status-dot";

    if (workerInside && worker.active) {
      statusDot.classList.add("online");
    }

    const information = document.createElement("div");
    information.className = "worker-information";

    const name = document.createElement("strong");
    name.textContent = worker.name;

    const status = document.createElement("small");

    if (!worker.active) {
      status.textContent = "Trabajador desactivado";
    } else if (workerInside) {
      status.textContent =
        `Entrada: ${formatTime(lastPunch.timestamp)}`;
    } else {
      status.textContent = "Fuera de la obra";
    }

    information.append(name, status);

    const hours = document.createElement("span");
    hours.className = "worker-hours";
    hours.textContent = formatMinutes(
      getTodayMinutes(worker.id)
    );

    const toggleButton = document.createElement("button");
    toggleButton.className = "small-button";
    toggleButton.textContent = worker.active
      ? "Desactivar"
      : "Activar";

    toggleButton.addEventListener("click", () => {
      toggleWorker(worker.id);
    });

    row.append(
      statusDot,
      information,
      hours,
      toggleButton
    );

    workersList.append(row);
  });
}

function renderPunchesList(punches, workers) {
  punchesList.replaceChildren();

  const sortedPunches = [...punches]
    .sort((a, b) => {
      return new Date(b.timestamp) - new Date(a.timestamp);
    })
    .slice(0, 15);

  if (sortedPunches.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "empty-message";
    emptyMessage.textContent = "Todavía no hay fichajes.";

    punchesList.append(emptyMessage);
    return;
  }

  sortedPunches.forEach((punch) => {
    const worker = workers.find((item) => {
      return item.id === punch.workerId;
    });

    const row = document.createElement("article");
    row.className = "punch-row";

    const icon = document.createElement("span");
    icon.className = "punch-icon";
    icon.textContent = punch.type === "in" ? "→" : "←";

    if (punch.type === "out") {
      icon.classList.add("out");
    }

    const information = document.createElement("div");
    information.className = "punch-information";

    const name = document.createElement("strong");
    name.textContent = worker?.name ?? "Trabajador eliminado";

    const description = document.createElement("small");
    description.textContent =
      `${punch.type === "in" ? "Entrada" : "Salida"} · ` +
      formatDate(punch.timestamp);

    const time = document.createElement("time");
    time.textContent = formatTime(punch.timestamp);

    information.append(name, description);
    row.append(icon, information, time);
    punchesList.append(row);
  });
}

function toggleWorker(workerId) {
  const workers = loadWorkers();

  const worker = workers.find((item) => {
    return item.id === workerId;
  });

  if (!worker) {
    return;
  }

  worker.active = !worker.active;

  saveWorkers(workers);
  renderAdminView();
}

/* AÑADIR TRABAJADOR */

addWorkerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  hideMessage(addWorkerMessage);

  const name = newWorkerNameInput.value.trim();
  const pin = newWorkerPinInput.value;

  if (!name) {
    showMessage(
      addWorkerMessage,
      "Escribe el nombre del trabajador."
    );

    return;
  }

  if (!/^\d{4}$/.test(pin)) {
    showMessage(
      addWorkerMessage,
      "El PIN debe tener exactamente cuatro números."
    );

    return;
  }

  const workers = loadWorkers();

  const nameAlreadyExists = workers.some((worker) => {
    return normalizeText(worker.name) === normalizeText(name);
  });

  if (nameAlreadyExists) {
    showMessage(
      addWorkerMessage,
      "Ya existe un trabajador con ese nombre."
    );

    return;
  }

  workers.push({
    id: crypto.randomUUID(),
    name,
    pin,
    active: true
  });

  saveWorkers(workers);
  addWorkerForm.reset();
  renderAdminView();

  showMessage(
    addWorkerMessage,
    "Trabajador añadido correctamente.",
    "success"
  );
});

/* INICIALIZACIÓN */

function initializeApp() {
  loadWorkers();

  workerPinInput.addEventListener("input", () => {
    workerPinInput.value = workerPinInput.value.replace(/\D/g, "");
  });

  adminCodeInput.addEventListener("input", () => {
    adminCodeInput.value = adminCodeInput.value.replace(/\D/g, "");
  });

  newWorkerPinInput.addEventListener("input", () => {
    newWorkerPinInput.value =
      newWorkerPinInput.value.replace(/\D/g, "");
  });

  showView(workerLoginView);
}

initializeApp();
