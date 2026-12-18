// Sample a twisted tube around a space curve, then project the point cloud.
(() => {
  const canvas = document.querySelector(".stage canvas");
  const ctx = canvas.getContext("2d");
  const { sin, cos, PI } = Math;
  const TAU = PI * 2;
  const figures = [
    ["Trefoil", (t) => [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -1.1 * sin(3 * t)], 0.79, -0.44],
    ["Orbit", (t) => [2.52 * cos(t), 2.52 * sin(t), 1.45 * sin(3 * t)], 0.96, 0.58],
    ["Infinity", (t) => [2.7 * sin(t), 1.38 * sin(2 * t), 1.08 * cos(t)], 0.87, -0.6],
  ];
  let index = 0,
    turn = 0,
    tilt = 0,
    drag,
    frame;
  const cloud = new Float32Array(140000 * 4);
  let count;
  function model() {
    const [, curve, radius, angle] = figures[index];
    let seed = 3715;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const noise = () => rand() + rand() + rand() - 1.5;
    count = 0;
    for (let i = 0; i < 920; i++) {
      const t = (TAU * i) / 920;
      const [x, y, z] = curve(t);
      const [u, v, w] = curve(t + 0.001);
      const length = Math.hypot(u - x, v - y, w - z);
      const dx = (u - x) / length,
        dy = (v - y) / length,
        dz = (w - z) / length;
      const norm = Math.hypot(dx, dy);
      for (let j = 0; j < 142; j++) {
        const a = (TAU * j) / 142 + 2 * t + 0.21 * sin(3 * t) + 0.003 * noise();
        const scatter = rand() ** 10;
        const r = radius * (1 + 0.05 * sin(7 * a - 10 * t) + 0.02 * noise() + scatter * noise() * 0.9);
        const p = r * cos(a),
          q = r * sin(a);
        const X = x + (dy * p - dx * dz * q) / norm;
        const Y = y - (dx * p + dy * dz * q) / norm;
        cloud[count++] = X * cos(angle) - Y * sin(angle);
        cloud[count++] = X * sin(angle) + Y * cos(angle);
        cloud[count++] = z + norm * q;
        cloud[count++] = (0.35 + rand() * 0.78) * (1 - scatter * 0.48);
      }
    }
  }
  function render() {
    frame = null;
    const dark = document.documentElement.dataset.theme === "dark";
    const a = turn + (index === 0 ? 0.28 : 0.05);
    const b = tilt + (index === 1 ? 0.92 : -0.19);
    const ca = cos(a),
      sa = sin(a),
      cb = cos(b),
      sb = sin(b);
    const s = canvas.height / (index === 0 ? 8.03 : 8.35);
    const cx = canvas.width / 2,
      cy = canvas.height / 2;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = dark ? "#7096ff" : "#1035ed";
    for (let k = 0; k < count; k += 4) {
      const x = cloud[k],
        y = cloud[k + 1],
        z = cloud[k + 2];
      const rx = ca * x + sa * z,
        rz = ca * z - sa * x;
      const ry = cb * y - sb * rz,
        depth = cb * rz + sb * y;
      const size = (2.26 + depth * 0.4) * cloud[k + 3];
      ctx.globalAlpha = 0.69 + 0.14 * depth;
      ctx.fillRect(cx + rx * s, cy + ry * s, size, size);
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function change(step) {
    index = (index + step + figures.length) % figures.length;
    document.querySelector("#figure-title").textContent =
      "Fig. 0" + (index + 1) + "  /  " + figures[index][0];
    turn = tilt = 0;
    model();
    schedule();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      canvas.animate(
        [
          { opacity: 0.25, transform: "scale(.95)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 330, easing: "ease-out" },
      );
  }
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, turn, tilt];
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    turn = drag[2] + (e.clientX - drag[0]) * 0.009;
    tilt = drag[3] - (e.clientY - drag[1]) * 0.009;
    schedule();
  });
  canvas.addEventListener("lostpointercapture", () => (drag = null));
  canvas.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case "ArrowLeft":
        turn -= 0.15;
        break;
      case "ArrowRight":
        turn += 0.15;
        break;
      case "ArrowUp":
        tilt += 0.15;
        break;
      case "ArrowDown":
        tilt -= 0.15;
        break;
      case "Home":
        turn = tilt = 0;
        break;
      default:
        return;
    }
    event.preventDefault();
    schedule();
  });
  document.querySelector("#next").onclick = () => change(1);
  document.querySelector("#prev").onclick = () => change(-1);
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  model();
  render();
})();
