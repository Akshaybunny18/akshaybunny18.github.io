# Akshay Chanda

[Live portfolio](https://akshaybunny18.github.io/) · [Résumé](https://akshaybunny18.github.io/Akshay-Chanda-Resume.pdf)

My work in applied AI, systems and full-stack engineering. The landing page features a draggable trefoil knot with 130,640 points. Use the arrow keys to rotate and Home to reset.

Choose Black or Light from the header. Black is the default. The background selector and the custom pointer switch in the footer remember your preferences on this device. Touch, reduced motion, forced colors, form controls and the digit canvas use the system pointer.

## Project walkthroughs

Use the filters to explore projects by discipline. Open a project and choose **Copy link** to share a specific case study.

The Infinium previews are screenshots of the public desktop and mobile pages. The file system and shell previews illustrate a file read and an example session with the custom built-ins. The listing assistant preview uses an original 3D render of the example headphones. The SpuriousCNN preview shows Grad-CAM overlays from the last convolutional layer of each published model for the orange four on a black background. The percentages are confidence scores for that example.

[Try the listing rules](https://akshaybunny18.github.io/#lab-listing) on a fictional draft. The browser simulates the headphones photo and warranty checks and prevents a duplicate submission. The [full agent](https://github.com/Akshaybunny18/ListingAgent) handles natural language and other validation rules. The simulation has no external API calls and publishes nothing.

## Run locally

Serve this directory with any static server, for example `python -m http.server 8080 --bind 127.0.0.1`, then visit [localhost:8080](http://localhost:8080). No build step or API keys are needed.

## Update the portfolio

- Edit the introduction, experience and contact links in `index.html`.
- Edit the case studies and preview markup in `site.js`. The `image` field selects a design in `projectPreview`. Preview styles are in `previews.css` and the local assets are in `assets`.
- Edit `resume.html` and print it to `Akshay-Chanda-Resume.pdf` in Chromium using A4 paper with headers and footers disabled.
- Change the trefoil in `sculpture.js` and the visual design in `style.css`.
- Push to the `main` branch to publish through GitHub Pages.

The site uses self-hosted Inter and IBM Plex Mono. Both font licenses are included in `assets`.

## Interactive ML lab

[Try the two models](https://akshaybunny18.github.io/#lab) on a sample or a drawing. The JavaScript inference code in `lab.js` uses the [SpuriousCNN checkpoints](https://github.com/Akshaybunny18/SpuriousCNN/tree/b3ef66c040d4fcecff01e4fc68ea74237a7de9f4). The browser loads `assets/weights.js` as the demo approaches the viewport. It contains little-endian float32 weights and biases for c1, c2, c3 and fc, first for the baseline and then the retrained model. No drawings are uploaded.

The digit canvas defaults to Black. Select Noise to restore the original fixed noise pattern. Switching preserves the drawing and ink, reruns both models on the displayed pixels and remembers the choice independently of the page theme. The percentages are softmax scores for one input. The samples use original vector strokes and are separate from the evaluation set.

### Reproduce the benchmark

With NumPy and PyTorch installed, run `python tools/evaluate.py /path/to/MNIST/raw`. The directory should contain the uncompressed MNIST test files `t10k-images-idx3-ubyte` and `t10k-labels-idx1-ubyte`.

The script uses NumPy's default random generator with seed 42 to select a non-dominant color for each digit, then creates the background noise. Both published models see the same 10,000 images. The baseline classified 1,523 correctly and the retrained model classified 5,535 correctly. These results describe the shipped weights and differ from the earlier training report. The experiment changes model size and training method together, so it cannot isolate the effect of either change.
