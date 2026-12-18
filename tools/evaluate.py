"""Reproduce the portfolio's Colored MNIST benchmark from its shipped weights."""

import argparse
import base64
from pathlib import Path

import numpy as np
import torch
from torch.nn import functional as F


def weights():
    path = Path(__file__).resolve().parents[1] / "assets" / "weights.js"
    encoded = path.read_text(encoding="utf-8").split('"')[1]
    data = torch.from_numpy(np.frombuffer(base64.b64decode(encoded), dtype="<f4").copy())
    offset = 0
    for channels in ((3, 4, 6, 12), (3, 32, 64, 128)):
        shapes = []
        for inputs, outputs in zip(channels, channels[1:]):
            shapes += [(outputs, inputs, 3, 3), (outputs,)]
        shapes += [(10, channels[-1] * 9), (10,)]
        layers = []
        for shape in shapes:
            count = int(np.prod(shape))
            layers.append(data[offset:offset + count].reshape(shape))
            offset += count
        yield layers
    assert offset == data.numel()


def run(directory):
    torch.set_num_threads(3)
    images = np.fromfile(directory / "t10k-images-idx3-ubyte", np.uint8, offset=16)
    images = images.reshape(10000, 28, 28, 1).astype(np.float32) / 255
    labels = np.fromfile(directory / "t10k-labels-idx1-ubyte", np.uint8, offset=8)
    assert len(labels) == len(images)
    palette = np.array([
        (255, 0, 0), (0, 255, 0), (0, 0, 255), (255, 255, 0), (255, 0, 255),
        (0, 255, 255), (255, 128, 0), (128, 0, 255), (128, 128, 128), (0, 128, 128)
    ], dtype=np.float32)
    # One random non-dominant color per digit. Both models see identical inputs.
    rng = np.random.default_rng(42)
    colors = (labels + rng.integers(1, 10, len(labels))) % 10
    noise = rng.integers(0, 60, (len(labels), 28, 28, 3), dtype=np.uint8)
    for name, model in zip(("Baseline", "Retrained"), list(weights())):
        correct = 0
        for start in range(0, len(images), 128):
            batch = slice(start, start + 128)
            mask = images[batch]
            rgb = mask * palette[colors[batch], None, None, :] + (1 - mask) * noise[batch]
            x = torch.from_numpy(rgb.astype(np.uint8)).permute(0, 3, 1, 2).float() / 255
            for j in range(0, 6, 2):
                x = F.max_pool2d(F.relu(F.conv2d(x, model[j], model[j + 1], padding=1)), 2)
            scores = F.linear(x.flatten(1), model[6], model[7])
            correct += int((scores.argmax(1).numpy() == labels[batch]).sum())
        print(f"{name}: {correct}/{len(images)} ({correct / len(images):.2%})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Folder with uncompressed MNIST test files")
    run(parser.parse_args().directory)
