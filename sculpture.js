// Sample a twisted tube around a space curve, then project the point cloud.
(() => {
  const canvas = document.querySelector(".stage canvas");
  const ctx = canvas.getContext("2d");
  const reset = document.getElementById("recenter");
  const angles = document.getElementById("angles");
  const degrees = (angle) => ((Math.round((angle * 180) / Math.PI) % 360) + 360) % 360;
  const { sin, cos, PI } = Math;
  const TAU = PI * 2;
  const curve = (t) => [sin(t) + 2 * sin(2 * t), cos(t) - 2 * cos(2 * t), -1.1 * sin(3 * t)];
  let turn = 0,
    tilt = 0,
    drag,
    frame;
  const cloud = new Float32Array(920 * 142 * 4);
  const image = ctx.createImageData(canvas.width, canvas.height);
  const pixels = new Uint32Array(image.data.buffer);
  const palette = new Uint32Array(2);
  new Uint8Array(palette.buffer).set([16, 53, 237, 0, 112, 150, 255, 0]);
  let count;
  function model() {
    const radius = 0.79,
      angle = -0.44;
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
  // Draw subpixel squares in a shared buffer instead of 130,640 separate canvas commands.
  function point(x, y, size, opacity) {
    const w = image.width;
    if (x < 0 || y < 0 || x + size >= w || y + size >= image.height) return;
    for (let row = y | 0; row < y + size; row++) {
      const fraction = (Math.min(row + 1, y + size) - Math.max(row, y)) * opacity;
      for (let col = x | 0; col < x + size; col++) {
        const i = (row * w + col) * 4 + 3;
        const coverage = fraction * (Math.min(col + 1, x + size) - Math.max(col, x));
        image.data[i] += (255 - image.data[i]) * coverage;
      }
    }
  }
  function render() {
    frame = null;
    angles.textContent = "X " + degrees(tilt) + "°  /  Y " + degrees(turn) + "°";
    reset.hidden = !turn && !tilt;
    const dark = document.documentElement.dataset.theme === "dark";
    const a = turn + 0.28;
    const b = tilt - 0.19;
    const ca = cos(a),
      sa = sin(a),
      cb = cos(b),
      sb = sin(b);
    const s = canvas.height / 8.03;
    const cx = canvas.width / 2,
      cy = canvas.height / 2;
    pixels.fill(palette[Number(dark)]);
    for (let k = 0; k < count; k += 4) {
      const x = cloud[k],
        y = cloud[k + 1],
        z = cloud[k + 2];
      const rx = ca * x + sa * z,
        rz = ca * z - sa * x;
      const X = rx * s,
        Y = (cb * y - sb * rz) * s,
        depth = cb * rz + sb * y;
      const size = (2.26 + depth * 0.4) * cloud[k + 3];
      point(cx + X, cy + Y, size, Math.min(1, 0.69 + 0.14 * depth));
    }
    ctx.putImageData(image, 0, 0);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, turn, tilt];
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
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
  reset.onclick = () => {
    turn = tilt = 0;
    canvas.focus({ preventScroll: true });
    schedule();
  };
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  model();
  render();
})();
