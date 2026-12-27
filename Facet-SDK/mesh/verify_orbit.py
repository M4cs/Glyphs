"""Shape actual words. Reconstruct every dot analytically, outside the font."""

from pathlib import Path
import math, sys, json, time, statistics, random
import uharfbuzz as hb

root = Path(__file__).resolve().parent / "out"
font = hb.Font(hb.Face((root / "Orbit.ttf").read_bytes()))
meta = json.loads((root / "Orbit.json").read_bytes())["meta"]
ink = {g: i for i, g in enumerate(meta["dots"])}
motions = [None, "ss01", "ss02", "ss12"]
letters = meta["cells"]
units = [20, 19, 15, 11, 9, 7, 6, 5]
times = []
total = 0


def s(a):
    return math.sin(math.pi * a / 128)


def c(a):
    return math.cos(math.pi * a / 128)


def nearest(a):
    return (1 if a >= 0 else -1) * math.floor(abs(a) + 0.5)


def pose(t, k):
    p = max(0, min(1, (64 - 64 * c(t) - 23) / 70))
    u = 0 if k == 1 else p * p * (3 - 2 * p)
    yaw = (
        t + 10
        if k == 1
        else 10 * c(t) + 20 * s(t) + (7 if k == 3 else 16) * u * s(t * 2)
    )
    pitch = -5 + 5 * s(t) if k == 1 else -12 * c(2 * t) - (2 if k == 3 else 38) * u
    roll = -2 + 2 * c(t) if k == 1 else -3 + 5 * s(t) + (3 if k == 3 else 32) * u * c(t)
    scale = 1.12 if k == 1 else 1.205 - 0.066 * u
    # Two rows of the camera's orthographic rotation matrix.
    x_axis = [
        c(roll) * c(yaw) - s(roll) * s(pitch) * s(yaw),
        -s(roll) * c(pitch),
        c(roll) * s(yaw) + s(roll) * s(pitch) * c(yaw),
    ]
    y_axis = [
        s(roll) * c(yaw) + c(roll) * s(pitch) * s(yaw),
        c(roll) * c(pitch),
        s(roll) * s(yaw) - c(roll) * s(pitch) * c(yaw),
    ]

    def project(x, y, z):
        if u:
            offset = nearest(0.58 * y + 1.47 * z)
            a = x + offset
            if k == 2:
                latitude = min(1, max(-1, a / 142))
                radius = 76 * math.sqrt(1 - latitude**2)
                h = a * 97.79 + 2 * t
                dest = (radius * c(h), 76 * latitude, radius * s(h))
            elif k == 3:
                h = a * 2.8 - 3 * t
                dest = (0.82 * a, 43 * c(h), 43 * s(h))
            else:
                h = nearest(1.06 * a) + t
                radius = 58 + 22 * c(3 * h)
                dest = (radius * c(2 * h), radius * s(2 * h), 31 * s(3 * h))
            narrow = 0.14 if k == 2 else 0.2
            x, y, z = [
                v * (1 - u) + u * (q + narrow * r)
                for v, q, r in zip([x, y, z], dest, [-offset, y, z])
            ]
        return tuple(
            (p * x + q * y + r * z) * 5 * scale for p, q, r in [x_axis, y_axis]
        )

    return project


def shape(word, t, mode, fast):
    font.set_variations({"PLAY": 256 if fast else t})
    b = hb.Buffer()
    b.add_str(word)
    b.guess_segment_properties()
    opts = {motions[mode]: 1} if mode else {}
    if fast:
        opts.update(
            {"ss03": 1, **{f"ss{i + 4:02d}": 1 for i in range(8) if t & (1 << i)}}
        )
    now = time.perf_counter()
    hb.shape(font, b, opts)
    times.append(1000 * (time.perf_counter() - now))
    assert sum(p.x_advance for p in b.glyph_positions) == 1920
    return [
        (p.x_offset + 960, -p.y_offset - 540, ink[i.codepoint])
        for i, p in zip(b.glyph_infos, b.glyph_positions)
        if i.codepoint in ink
    ]


def test(word, t, mode):
    global total
    got = shape(word, t, mode, False)
    assert got == shape(word, t, mode, True)
    project = pose(t, mode)
    n = len(word)
    step = units[n - 1]
    j = 0
    for pos, ch in enumerate(word.upper()):
        for dx, dy, layer in letters[ch]:
            x = (3 * (1 + pos * 2 - n) + dx) * step
            y = dy * step
            z = nearest(layer * 0.68 * step)
            i, k, brush = got[j]
            a, b = project(x, y, z)
            # Two independent font-unit roundings contribute up to one unit.
            assert abs(a - i) < 1.001 and abs(b - k) < 1.001, (
                word,
                t,
                mode,
                j,
                a,
                b,
                i,
                k,
            )
            assert brush == t * 24 + 3 * (n - 1) + layer + 1
            assert abs(i) < 960 and abs(k) < 540
            j += 1
    assert j == len(got)
    total += j
    return j


if __name__ == "__main__":
    skip = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    assert test("MAX", 0, 0) == 147
    assert test("GLYPHS", 0, 0) == 258
    assert test("BBBBBBBB", 0, 0) == 480
    assert shape("max", 4, 1, True) == shape("MAX", 4, 1, True)
    randomizer = random.Random(7963)
    for ch in letters:
        test(ch, randomizer.randrange(256), randomizer.randrange(4))
    for mode in range(4):
        for t in range(0, 256, skip):
            for word in [
                "MAX",
                "GLYPHS",
                "BBBBBBBB",
                "".join(randomizer.choices(list(letters), k=1 + t % 8)),
            ]:
                test(word, t, mode)
        print("Motion", mode, "passed", flush=True)
    print(
        len(times),
        "native shapes,",
        total,
        "points agree within one font unit. Median",
        round(statistics.median(times), 3),
        "ms",
    )
