(() => {
  const root = document.documentElement;
  const setting = document.getElementById("pointer-setting");
  const fine = matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)",
  );
  let enabled = true;
  try {
    enabled = localStorage.getItem("orbitCursor") !== "off";
  } catch {}

  // Anchor the tip to the input coordinates. Only the orbit has inertia.
  const pointer = document.createElement("div");
  pointer.id = "orbit-pointer";
  pointer.setAttribute("aria-hidden", "true");
  pointer.innerHTML = `
    <div class="orbit">
      <svg viewBox="-26 -26 52 52">
        <ellipse cx="0" cy="0" rx="21" ry="10" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="1 4"/>
        <circle r="3.2" fill="currentColor" stroke="white" stroke-width="1.3">
          <animateMotion dur="3.6s" repeatCount="indefinite" path="M-21,0A21,10 0 1,1 21,0A21,10 0 1,1 -21,0"/>
        </circle>
        <circle r="2.6" fill="#00cdb6" stroke="white" stroke-width="1">
          <animateMotion dur="3.6s" repeatCount="indefinite" path="M21,0A21,10 0 1,1 -21,0A21,10 0 1,1 21,0"/>
        </circle>
      </svg>
    </div>
    <svg class="tip" viewBox="0 0 27 28">
      <path d="M3 3 24 13 14 16 10 25Z" fill="#234dff" stroke="white" stroke-width="2" stroke-linejoin="round"/>
      <path d="M5 5 14 15 10 22Z" fill="#1226a4" stroke="none"/>
      <path d="M6 5 21 13 14 14Z" fill="#668cff" stroke="none"/>
    </svg>
    <span class="pointer-tag"></span>`;
  document.body.append(pointer);
  const orbit = pointer.querySelector(".orbit");
  const tag = pointer.querySelector(".pointer-tag");
  let x = 0,
    y = 0,
    dx = 0,
    dy = 0,
    frame = 0,
    active = false,
    pressed = false;

  function settle() {
    dx *= 0.79;
    dy *= 0.79;
    const amount = Math.min(1, Math.hypot(dx, dy) / 28);
    orbit.style.transform = `translate(${dx * 0.32}px,${dy * 0.32}px) rotate(${-37 + Math.min(85, Math.max(-85, dy - dx))}deg) scale(${1 + amount * 0.36},${1 - amount * 0.3})`;
    frame = amount > 0.01 ? requestAnimationFrame(settle) : 0;
  }
  function hide() {
    active = pressed = false;
    root.classList.remove("orbit-on");
    pointer.classList.remove("pressed");
    cancelAnimationFrame(frame);
    frame = dx = dy = 0;
  }
  function sync() {
    setting.hidden = !fine.matches;
    setting.setAttribute("aria-pressed", String(enabled));
    if (!enabled || !fine.matches) hide();
  }
  setting.onclick = () => {
    enabled = !enabled;
    try {
      localStorage.setItem("orbitCursor", enabled ? "on" : "off");
    } catch {}
    sync();
  };
  fine.addEventListener("change", sync);
  sync();

  function modeAt(el) {
    if (!el || el.closest("dialog, input, select, textarea, #digit, [contenteditable=true]")) return "native";
    if (el.closest(".stage canvas")) return "spin";
    if (el.closest(".project .cover")) return "case";
    if (el.closest("a, button, summary, label")) return "action";
    return "rest";
  }
  function move(e) {
    if (
      !enabled ||
      !fine.matches ||
      e.pointerType !== "mouse" ||
      e.clientX >= root.clientWidth ||
      e.clientY >= root.clientHeight
    ) {
      if (active) hide();
      return;
    }
    const mode = modeAt(e.target);
    if (mode === "native" || document.querySelector("dialog[open]")) {
      if (active) hide();
      return;
    }
    if (active) {
      dx = Math.min(48, Math.max(-48, dx + x - e.clientX));
      dy = Math.min(48, Math.max(-48, dy + y - e.clientY));
    }
    x = e.clientX;
    y = e.clientY;
    pointer.style.transform = `translate3d(${x}px,${y}px,0)`;
    if (pointer.dataset.mode !== mode) pointer.dataset.mode = mode;
    const text = mode === "spin" ? (pressed ? "Rotating" : "Drag ↔") : mode === "case" ? "Open ↗" : "";
    if (tag.textContent !== text) tag.textContent = text;
    if (text) {
      tag.style.left = x > innerWidth - 125 ? "-110px" : "24px";
      tag.style.top = y > innerHeight - 64 ? "-45px" : "18px";
    }
    if (!active) {
      active = true;
      root.classList.add("orbit-on");
    }
    if (!frame) frame = requestAnimationFrame(settle);
  }
  document.addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") {
      hide();
      return;
    }
    if (!active) return;
    pressed = true;
    pointer.classList.add("pressed");
    move(e);
  });
  document.addEventListener("pointerup", (e) => {
    if (!active) return;
    pressed = false;
    pointer.classList.remove("pressed");
    move(e);
  });
  document.addEventListener("pointercancel", hide);
  document.addEventListener("pointerout", (e) => {
    if (!e.relatedTarget) hide();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab") hide();
  });
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("blur", hide);
  window.addEventListener(
    "scroll",
    () => {
      if (!active || pressed) return;
      const target = document.elementFromPoint(x, y);
      if (!target) hide();
      else move({ target, clientX: x, clientY: y, pointerType: "mouse" });
    },
    { passive: true },
  );
  new MutationObserver(hide).observe(document.querySelector("dialog"), { attributeFilter: ["open"] });
})();

(() => {
  const lab = document.getElementById("lab");
  const tabs = [...lab.querySelectorAll(".lab-tabs button")];
  function selectExperiment(listing) {
    for (const [i, button] of tabs.entries()) {
      const selected = (i === 1) === listing;
      button.setAttribute("aria-pressed", String(selected));
      document.getElementById(button.getAttribute("aria-controls")).hidden = !selected;
    }
  }
  // Keep both experiments linkable, including browser history navigation.
  function followHash() {
    if (location.hash === "#lab-listing" || location.hash === "#lab") {
      selectExperiment(location.hash === "#lab-listing");
      lab.scrollIntoView({ block: "start" });
    }
  }
  for (const [i, button] of tabs.entries())
    button.onclick = () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      selectExperiment(i === 1);
      history.pushState(null, "", i ? "#lab-listing" : "#lab");
      lab.scrollIntoView({ block: "start" });
    };
  window.addEventListener("hashchange", followHash);
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href="#lab-listing"]');
    if (link && location.hash === "#lab-listing" && !event.ctrlKey && !event.metaKey) followHash();
  });
  followHash();

  // A local simulation of the headphones category. The other fields stay valid.
  const photos = document.getElementById("photos");
  const plus = document.getElementById("plus");
  const minus = document.getElementById("minus");
  const warranty = document.getElementById("warranty");
  const result = document.getElementById("verdict");
  const publish = document.getElementById("publish");
  let count = 1,
    published = false;
  function render(attempt = false) {
    photos.value = String(count);
    minus.disabled = count === 0 || published;
    plus.disabled = count === 5 || published;
    warranty.disabled = published;
    const errors = [];
    if (count < 2) errors.push(count ? "one more photo" : "two photos");
    if (!warranty.value) errors.push("a warranty term");
    const missing = errors.join(" and ");
    if (published) {
      result.dataset.state = "ready";
      result.textContent = "Already published in this simulation. No duplicate created.";
    } else if (errors.length) {
      result.dataset.state = attempt ? "blocked" : "draft";
      result.textContent = (attempt ? "Blocked. Add " : "Draft needs ") + missing + ".";
    } else if (attempt) {
      published = true;
      warranty.disabled = minus.disabled = plus.disabled = true;
      result.dataset.state = "ready";
      result.textContent = "Published in the simulation. Try again to test duplicate protection.";
    } else {
      result.dataset.state = "ready";
      result.textContent = "Checks passed. This draft is ready to publish.";
    }
  }
  minus.onclick = () => {
    count--;
    render();
  };
  plus.onclick = () => {
    count++;
    render();
  };
  warranty.onchange = () => render();
  publish.onclick = () => render(true);
  document.getElementById("restart").onclick = () => {
    count = 1;
    warranty.value = "";
    published = false;
    render();
  };
  render();
})();
