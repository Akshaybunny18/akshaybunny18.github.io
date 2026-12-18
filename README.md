# Akshay Chanda

[Live portfolio](https://akshaybunny18.github.io/) · [Résumé](https://akshaybunny18.github.io/Akshay-Chanda-Resume.pdf)

My work in applied AI, systems and full-stack engineering. The landing page features a draggable point cloud sampled from three parametric curves.

## Run locally

Serve this directory with any static server, for example `python -m http.server 8080 --bind 127.0.0.1`, then visit [localhost:8080](http://localhost:8080). No build step or API keys are needed.

## Update the portfolio

- Edit the introduction, experience and contact links in `index.html`.
- Edit the project summaries and case studies at the top of `site.js`. Each image name refers to an SVG in `assets`.
- Edit `resume.html` and print it to `Akshay-Chanda-Resume.pdf` in Chromium using A4 paper with headers and footers disabled.
- Change the curves in `sculpture.js` and the visual design in `style.css`.
- Push to the `main` branch to publish through GitHub Pages.

The site uses self-hosted Inter and IBM Plex Mono. Both font licenses are included in `assets`.

## Interactive ML lab

[Try the two models](https://akshaybunny18.github.io/#lab) on a sample or a drawing. The JavaScript inference code in `lab.js` uses the [SpuriousCNN checkpoints](https://github.com/Akshaybunny18/SpuriousCNN/tree/b3ef66c040d4fcecff01e4fc68ea74237a7de9f4). The browser loads `assets/weights.js` as the demo approaches the viewport. It contains little-endian float32 weights and biases for c1, c2, c3 and fc, first for the baseline and then the retrained model. No drawings are uploaded.

The percentages in the demo are softmax scores on a single input. The samples use original vector strokes and fixed background noise. They are separate from the evaluation set.

### Reproduce the benchmark

With NumPy and PyTorch installed, run `python tools/evaluate.py /path/to/MNIST/raw`. The directory should contain the uncompressed MNIST test files `t10k-images-idx3-ubyte` and `t10k-labels-idx1-ubyte`.

The script uses NumPy's default random generator with seed 42 to select a non-dominant color for each digit, then creates the background noise. Both published models see the same 10,000 images. The baseline classified 1,523 correctly and the retrained model classified 5,535 correctly. These results describe the shipped weights and differ from the earlier training report. The experiment changes model size and training method together, so it cannot isolate the effect of either change.
