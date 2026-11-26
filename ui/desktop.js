// Shared retro desktop behavior: taskbar, Start menu, clock,
// draggable windows, title-bar buttons and desktop icons.
// Include it at the end of <body>:  <script src="(path)/ui/desktop.js"></script>
(function () {
  // Gallery thumbnails load pages with ?preview=1 inside iframes. No desktop there.
  if (location.search.indexOf("preview") !== -1 || window.top !== window.self) return;

  // Work out the site root from this script's own URL, so links work from any folder.
  const ROOT = document.currentScript.src.replace(/ui\/desktop\.js.*$/, "");
  const at = (path) => ROOT + path;

  const menu = [
    { label: "Home", href: "gallery.html", icon: "ui/icons/home.svg" },
    "-",
    { label: "Halftone Camera", href: "halftone-camera/HalftoneCamera.html", icon: "halftone-camera/icons/halftone-camera.png" },
    { label: "Plotter Drawings", href: "halftone-camera/plotter-drawings/index.html", icon: "halftone-camera/icons/folder.png" },
    { label: "Time and Space Clock", href: "time&space-clock/time&space.html", icon: "time&space-clock/time.png" },
    { label: "Projection Mappings", href: "week7_due_oct22/documentation/index.html", icon: "halftone-camera/icons/folder.png" },
    { label: "Red Blue", href: "red_blue/index.html", icon: "red_blue/icon.png" },
    "-",
    { label: "kristitang.com", href: "https://kristitang.com", icon: "ui/icons/globe.svg", external: true },
    { label: "Shut Down...", href: "index.html", icon: "ui/icons/power.svg" }
  ];

  document.body.classList.add("os");

  // ---------- taskbar ----------
  const taskbar = document.createElement("div");
  taskbar.className = "taskbar";
  taskbar.innerHTML = `
    <button type="button" class="start-button" aria-haspopup="true" aria-expanded="false">
      <img class="start-logo" src="${at("ui/icons/globe.svg")}" alt="">Start
    </button>
    <span class="taskbar-sep"></span>
    <div class="task-list"></div>
    <div class="tray">
      <span class="clock"></span>
    </div>`;
  document.body.appendChild(taskbar);

  const startMenu = document.createElement("nav");
  startMenu.className = "start-menu";
  startMenu.hidden = true;
  startMenu.innerHTML = `<div class="start-band">CC<b>fakewindow</b></div><div class="start-items"></div>`;
  const items = startMenu.querySelector(".start-items");
  menu.forEach((item) => {
    if (item === "-") {
      items.appendChild(document.createElement("hr"));
      return;
    }
    const a = document.createElement("a");
    a.href = item.external ? item.href : at(item.href);
    const img = document.createElement("img");
    img.src = at(item.icon);
    img.alt = "";
    const text = document.createElement("span");
    text.textContent = item.label;
    a.append(img, text);
    items.appendChild(a);
  });
  document.body.appendChild(startMenu);

  const startButton = taskbar.querySelector(".start-button");
  function setStart(open) {
    startMenu.hidden = !open;
    startButton.classList.toggle("open", open);
    startButton.setAttribute("aria-expanded", String(open));
  }
  startButton.addEventListener("click", (e) => {
    e.stopPropagation();
    setStart(startMenu.hidden);
  });
  document.addEventListener("pointerdown", (e) => {
    if (!startMenu.hidden && !startMenu.contains(e.target) && !startButton.contains(e.target)) setStart(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setStart(false);
  });

  // ---------- clock ----------
  const clock = taskbar.querySelector(".clock");
  function tick() {
    clock.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  tick();
  setInterval(tick, 10000);

  // ---------- windows ----------
  const taskList = taskbar.querySelector(".task-list");
  let topZ = 10;

  function focusWindow(win) {
    document.querySelectorAll(".window").forEach((w) => w.classList.toggle("inactive", w !== win));
    if (!win.classList.contains("maximized") && !win.classList.contains("fixed-z")) {
      topZ += 1;
      win.style.zIndex = topZ;
    }
    taskList.querySelectorAll(".task-button").forEach((b) => b.classList.toggle("active", b._win === win));
  }

  function taskButtonFor(win) {
    if (win._task) return win._task;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "task-button";
    const icon = win.querySelector(".title-bar-text img");
    if (icon) {
      const img = document.createElement("img");
      img.src = icon.src;
      img.alt = "";
      b.appendChild(img);
    }
    const text = document.createElement("span");
    text.textContent = win.dataset.task || win.querySelector(".title-bar-text").textContent.trim();
    b.appendChild(text);
    b._win = win;
    b.addEventListener("click", () => {
      if (win.hidden) {
        win.hidden = false;
        focusWindow(win);
      } else if (b.classList.contains("active")) {
        minimize(win);
      } else {
        focusWindow(win);
      }
    });
    win._task = b;
    taskList.appendChild(b);
    return b;
  }

  function minimize(win) {
    taskButtonFor(win);
    win.hidden = true;
    win._task.classList.remove("active");
  }

  function close(win) {
    if (win.dataset.closeHref) {
      location.href = win.dataset.closeHref;
      return;
    }
    win.hidden = true;
    if (win._task && !win.hasAttribute("data-task")) {
      win._task.remove();
      win._task = null;
    }
    win.dispatchEvent(new CustomEvent("window-close"));
  }

  function maximize(win) {
    if (win.dataset.href) {
      location.href = win.dataset.href;
      return;
    }
    win.classList.toggle("maximized");
    win.dispatchEvent(new CustomEvent("window-resize"));
  }

  function makeDraggable(win) {
    const bar = win.querySelector(":scope > .title-bar");
    if (!bar) return;
    let startX, startY, baseX, baseY, dragging = false;
    bar.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest(".title-bar-controls")) return;
      if (win.classList.contains("maximized") || window.innerWidth <= 700) return;
      dragging = true;
      const t = (win.style.translate || "0px 0px").split(" ");
      baseX = parseFloat(t[0]) || 0;
      baseY = parseFloat(t[1]) || 0;
      startX = e.clientX;
      startY = e.clientY;
      bar.setPointerCapture(e.pointerId);
      document.body.style.userSelect = "none";
    });
    bar.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const x = baseX + e.clientX - startX;
      // keep the title bar on screen
      const rect = win.getBoundingClientRect();
      let y = baseY + e.clientY - startY;
      const minY = baseY - rect.top;
      y = Math.max(y, minY);
      win.style.translate = `${x}px ${y}px`;
    });
    const stop = () => {
      dragging = false;
      document.body.style.userSelect = "";
    };
    bar.addEventListener("pointerup", stop);
    bar.addEventListener("pointercancel", stop);
    bar.addEventListener("dblclick", (e) => {
      if (!e.target.closest(".title-bar-controls") && win.querySelector('[aria-label="Maximize"]:not([disabled])')) maximize(win);
    });
  }

  function setupWindow(win) {
    if (win._ready) return;
    win._ready = true;
    win.addEventListener("pointerdown", () => focusWindow(win), true);
    win.querySelectorAll(":scope > .title-bar .title-bar-controls button").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const kind = btn.getAttribute("aria-label");
        if (kind === "Minimize") minimize(win);
        if (kind === "Maximize") maximize(win);
        if (kind === "Close") close(win);
      });
    });
    if (win.hasAttribute("data-task")) taskButtonFor(win);
    if (!win.classList.contains("no-drag")) {
      win.classList.add("draggable");
      makeDraggable(win);
    }
  }

  // Pages that add windows later (viewers, quote boxes) can call this.
  window.Desktop = {
    setupWindows() {
      document.querySelectorAll(".window").forEach(setupWindow);
    },
    focus: focusWindow,
    root: ROOT
  };
  window.Desktop.setupWindows();

  const first = document.querySelector(".window[data-task]:not([hidden])");
  if (first) focusWindow(first);

  // ---------- desktop icons: click selects, double-click (or one tap on touch) opens ----------
  const touch = window.matchMedia("(pointer: coarse)").matches;
  document.querySelectorAll(".desk-icon").forEach((icon) => {
    icon.addEventListener("click", (e) => {
      if (touch) return;
      e.preventDefault();
      document.querySelectorAll(".desk-icon").forEach((i) => i.classList.toggle("selected", i === icon));
      icon.focus();
    });
    icon.addEventListener("dblclick", () => {
      location.href = icon.href;
    });
    icon.addEventListener("keydown", (e) => {
      if (e.key === "Enter") location.href = icon.href;
    });
  });
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".desk-icon")) document.querySelectorAll(".desk-icon.selected").forEach((i) => i.classList.remove("selected"));
  });
})();
