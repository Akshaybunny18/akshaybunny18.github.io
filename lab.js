// Inference for the two SpuriousCNN checkpoints. Weights use PyTorch's OIHW layout.
(() => {
  const get = (id) => document.getElementById(id);
  const canvas = get("digit");
  const view = canvas.getContext("2d", { willReadFrequently: true });
  const ink = document.createElement("canvas");
  ink.width = ink.height = 28;
  const pen = ink.getContext("2d", { willReadFrequently: true });
  // Mean round-capped stroke width estimated from the 60,000 MNIST training digits.
  const brushWidth = 2.48;
  const sampleWidth = 2.65;
  pen.lineJoin = pen.lineCap = "round";
  // Keep the cursor footprint in sync with the scaled 28 × 28 drawing surface.
  function sizeBrushCursor() {
    const diameter = (canvas.getBoundingClientRect().width * brushWidth) / ink.width;
    if (!diameter) return;
    const center = Math.ceil(diameter / 2) + 2;
    const size = center * 2;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
      <g fill="none" transform="translate(${center} ${center})">
        <circle r="${diameter / 2}" stroke="black" stroke-width="2.5"/>
        <circle r="${diameter / 2}" stroke="white" stroke-width="1.25"/>
      </g></svg>`;
    canvas.style.cursor = `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${center} ${center}, crosshair`;
  }
  sizeBrushCursor();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(sizeBrushCursor).observe(canvas);
  const sample = get("sample");
  const note = get("lab-note");
  const backgrounds = document.querySelectorAll("[data-canvas-bg]");
  let noisy = false;
  try {
    noisy = localStorage.getItem("digitBackground") === "noise";
  } catch {}
  function syncBackground() {
    for (const button of backgrounds) {
      button.setAttribute("aria-pressed", String((button.dataset.canvasBg === "noise") === noisy));
    }
  }
  for (const button of backgrounds) {
    button.onclick = () => {
      noisy = button.dataset.canvasBg === "noise";
      syncBackground();
      draw();
      try {
        localStorage.setItem("digitBackground", button.dataset.canvasBg);
      } catch {}
    };
  }
  syncBackground();
  const digitPaths = [
    "M16 5C8 3 2 23 12 23C21 23 24 4 16 5Z",
    "M11 9L16 5L13 23",
    "M7 10Q12 1 18 6C25 13 6 19 7 23L21 22",
    "M8 7Q22 1 19 9Q18 12 12 13C26 11 19 28 7 21",
    "M11 5L6 16L22 15M18 5L16 23",
    "M21 5L10 5L8 13C23 6 23 27 7 22",
    "M18 5C12 6 3 23 13 23C22 23 24 9 9 14",
    "M6 6L21 6Q16 13 11 23",
    "M13 13C4 9 16 1 20 6C23 12 3 15 8 22C14 27 27 19 13 13",
    "M19 11C13 17 5 13 10 7C14 2 23 4 19 12L13 23",
  ];
  const palette = [
    ["Red", 255, 0, 0],
    ["Green", 0, 255, 0],
    ["Blue", 0, 0, 255],
    ["Yellow", 255, 255, 0],
    ["Magenta", 255, 0, 255],
    ["Cyan", 0, 255, 255],
    ["Orange", 255, 128, 0],
    ["Violet", 128, 0, 255],
    ["Gray", 128, 128, 128],
    ["Teal", 0, 128, 128],
  ];
  const noise = new Uint8Array(28 * 28 * 3);
  let seed = 210;
  for (let i = 0; i < noise.length; i++)
    noise[i] = Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * 60);

  let models,
    loaded = false,
    color = 6,
    drawing = false,
    blank = false,
    custom = false;
  // Apply zero padding, 3x3 convolution, ReLU and 2x2 max pooling.
  function block(data, n, channels, { weights, bias }) {
    const size = n + 2,
      area = size * size;
    const padded = new Float32Array(area * channels);
    for (let c = 0; c < channels; c++)
      for (let y = 0; y < n; y++) {
        const src = (c * n + y) * n;
        padded.set(data.subarray(src, src + n), c * area + (y + 1) * size + 1);
      }
    const outSize = n >> 1;
    const out = new Float32Array(outSize * outSize * bias.length);
    for (let k = 0; k < bias.length; k++)
      for (let y = 0; y < outSize * 2; y++)
        for (let x = 0; x < outSize * 2; x++) {
          let sum = bias[k],
            w = k * channels * 9;
          for (let c = 0; c < channels; c++) {
            let p = c * area + y * size + x;
            for (let j = 0; j < 3; j++, p += size, w += 3)
              sum += padded[p] * weights[w] + padded[p + 1] * weights[w + 1] + padded[p + 2] * weights[w + 2];
          }
          const index = (k * outSize + (y >> 1)) * outSize + (x >> 1);
          if (sum > out[index]) out[index] = sum;
        }
    return out;
  }
  function predict(model, input) {
    let features = input,
      channels = 3,
      n = 28;
    for (const layer of model.layers) {
      features = block(features, n, channels, layer);
      n >>= 1;
      channels = layer.bias.length;
    }
    const scores = model.bias.slice();
    for (let k = 0; k < 10; k++) {
      let sum = scores[k];
      for (let i = 0; i < features.length; i++) sum += features[i] * model.weights[k * features.length + i];
      scores[k] = sum;
    }
    const top = Math.max(...scores);
    const probability = 1 / scores.reduce((total, v) => total + Math.exp(v - top), 0);
    return [scores.indexOf(top), probability];
  }
  function draw() {
    const mask = pen.getImageData(0, 0, 28, 28).data;
    const frame = view.createImageData(28, 28);
    const input = new Float32Array(784 * 3);
    for (let i = 0; i < 784; i++) {
      const a = mask[i * 4 + 3] / 255;
      for (let c = 0; c < 3; c++) {
        const background = noisy ? noise[i * 3 + c] : 0;
        const value = Math.floor(a * palette[color][1 + c] + (1 - a) * background);
        input[c * 784 + i] = value / 255;
        frame.data[i * 4 + c] = value;
      }
      frame.data[i * 4 + 3] = 255;
    }
    view.putImageData(frame, 0, 0);
    if (!models) return;
    note.textContent = blank
      ? "Draw a digit in the square or choose a sample."
      : "Model confidence for this input · Runs on your device";
    models.forEach((model, i) => {
      const el = get(i ? "robust-result" : "base-result");
      if (blank || drawing) {
        el.textContent = "–";
        return;
      }
      const [digit, prob] = predict(model, input);
      const pct = prob > 0.999 ? "over 99.9" : (prob * 100).toFixed(1);
      el.innerHTML = "<b>" + digit + "</b><span>" + pct + "%</span>";
    });
  }
  window.loadCNNs = (encoded) => {
    const data = new Float32Array(Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0)).buffer);
    let pos = 0;
    function take(count) {
      const start = pos;
      pos += count;
      return data.subarray(start, pos);
    }
    models = [
      [4, 6, 12],
      [32, 64, 128],
    ].map((widths) => {
      let prev = 3;
      const layers = widths.map((width) => {
        const weights = take(9 * prev * width);
        prev = width;
        return { weights, bias: take(width) };
      });
      return { layers, weights: take(10 * 9 * prev), bias: take(10) };
    });
    delete window.loadCNNs;
    draw();
  };
  function loadWeights() {
    if (loaded) return;
    loaded = true;
    note.textContent = "Loading the two models…";
    const script = document.createElement("script");
    script.src = "assets/weights.js";
    script.onerror = () => {
      loaded = false;
      note.textContent = "Could not load models. ";
      const retry = document.createElement("button");
      retry.textContent = "Try again";
      retry.onclick = loadWeights;
      note.append(retry);
    };
    document.head.append(script);
  }
  const buttons = palette.map(([name, r, g, b], i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.title = name;
    btn.setAttribute("aria-label", name);
    btn.setAttribute("aria-pressed", String(i === color));
    btn.style.setProperty("--ink-color", "rgb(" + [r, g, b].join(",") + ")");
    btn.onclick = () => {
      color = i;
      buttons.forEach((el, index) => el.setAttribute("aria-pressed", String(index === i)));
      draw();
    };
    document.querySelector(".inks").append(btn);
    return btn;
  });
  digitPaths.forEach((_, i) => sample.add(new Option("Digit " + i, i)));
  sample.add(new Option("Draw your own", "draw"));
  function reset(value) {
    sample.value = value;
    blank = custom = value === "draw";
    pen.clearRect(0, 0, 28, 28);
    if (!blank) {
      pen.lineWidth = sampleWidth;
      pen.stroke(new Path2D(digitPaths[value]));
    }
    draw();
  }
  sample.onchange = () => reset(sample.value);
  get("clear").onclick = () => reset("draw");
  function coords(e) {
    const rect = canvas.getBoundingClientRect();
    return [((e.clientX - rect.left) * 28) / rect.width, ((e.clientY - rect.top) * 28) / rect.height];
  }
  let previousStrokes;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    if (!custom) reset("draw");
    drawing = true;
    blank = false;
    const [x, y] = coords(e);
    pen.lineWidth = brushWidth;
    previousStrokes = pen.getImageData(0, 0, ink.width, ink.height);
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + 0.01, y);
    pen.stroke();
    draw();
  };
  canvas.onpointermove = (e) => {
    if (!drawing || !canvas.hasPointerCapture(e.pointerId)) return;
    const [x, y] = coords(e);
    pen.lineTo(x, y);
    // Paint this stroke once so overlapping joins don't thicken slow lines.
    pen.putImageData(previousStrokes, 0, 0);
    pen.stroke();
    draw();
  };
  canvas.onlostpointercapture = () => {
    drawing = false;
    previousStrokes = null;
    draw();
  };
  reset("4");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          io.disconnect();
          loadWeights();
        }
      },
      { rootMargin: "550px" },
    );
    io.observe(canvas);
  } else loadWeights();
})();
