"""Independent CPU reference for the generated OpenType pipeline. Test only.
Run after make.mjs and catalog.mjs from the SDK root. Requires uharfbuzz.
"""

import json, sys, random, math, time, statistics, re
from pathlib import Path
import uharfbuzz as hb

out = Path(__file__).resolve().parent / "out"
data = json.loads((out / "Facet.json").read_bytes())
m = data["meta"]
ramps = data["palettes"]
catalog = json.loads((out / "catalog.json").read_bytes())
face = hb.Face((out / "Facet.ttf").read_bytes())
font = hb.Font(face)
basex = data["width"] // 2
basey = data["height"] // 2
stats = {}
total = [0, 0, 0, 0]


def rnd(x):
    return math.copysign(math.floor(abs(x) + 0.5), x).__int__()


def clamp(a, x, b):
    return max(a, min(x, b))


def rot(a, b, t):
    rad = t * math.pi / 128
    c = rnd(128 * math.cos(rad))
    s = rnd(128 * math.sin(rad))
    return rnd(c * a / 128) - rnd(s * b / 128), rnd(s * a / 128) + rnd(c * b / 128)


def transform(p, c):
    x, y, z = p
    x, z = rot(x, z, c[0])
    y, z = rot(y, z, c[1])
    x, y = rot(x, y, c[2])
    return x, y, z


def project(p, c):
    x, y, z = transform([i * 2 for i in p], c)
    z = rnd(z / 2)
    if len(c) > 4:
        x += 2 * c[4]
        y += 2 * c[5]
    assert 32 <= z + c[3] <= 511, (z, c)
    point = lambda v: clamp(-240, rnd(102 * v / (z + c[3])), 240)
    return point(x), point(y), z


def triangles(mesh):
    assert len(mesh) % 53 == 0
    for i in range(0, len(mesh), 53):
        a = [int(x) - 128 for x in re.findall(r"[0-9]{3}", mesh[i : i + 53])]
        yield a[:3], a[3:6], a[6:9], a[9:12], a[12] + 128


def project_face(t, v):
    a, b, c, n, material = t
    xy = [project(p, v) for p in [a, b, c]]
    k = sorted(range(3), key=lambda i: xy[i][1])
    odd = (k[0] + 2) % 3 == k[1]
    (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = [xy[i] for i in k]
    ratio = rnd(128 * (y1 - y0) / (y2 - y0)) if y2 != y0 else 0
    mid = x0 + rnd((x2 - x0) * ratio / 128)
    if x1 >= mid if not odd else x1 <= mid:
        return None
    light = sum(rnd(i * j) for i, j in zip(transform(n, v), [-0.48, -0.65, -0.59]))
    row = ramps[material]
    palette = m["colors"].index(row[(clamp(-90, light, 90) + 90) * len(row) // 181])
    return rnd((z0 + z1 + z2) / 3), palette, odd, (x0, y0), (x1, y1), (x2, y2)


def screen(traces):
    def edge(a, b, y):
        h = b[1] - a[1]
        t = rnd((128 * (y - a[1]) + 64) / h)
        return a[0] + rnd((b[0] - a[0]) * t / 128)

    for depth, pal, odd, a, b, c in sorted(traces, key=lambda row: -row[0]):
        for y in range(max(-basey, a[1]), min(basey, c[1])):
            x = edge(a, c, y)
            z = edge(a, b, y) if y < b[1] else edge(b, c, y)
            l, r = (x, z) if odd else (z, x)
            if l < r:
                yield l, y, r - l, pal


def rasterize(mesh, view):
    traces = [r for t in triangles(mesh) if (r := project_face(t, view))]
    assert len(traces) <= data["camera"]["depthSort"], len(traces)
    total[1] += len(traces)
    return list(screen(traces))


def shape(text, axis=None, style=0, tag="test"):
    font.set_variations({"PLAY": 513 if axis is None else axis})
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    t = time.perf_counter()
    hb.shape(font, buf, {f"ss{style:02d}": True} if style else {})
    stats.setdefault(tag, []).append(1000 * (time.perf_counter() - t))
    g = [v.codepoint for v in buf.glyph_infos]
    p = buf.glyph_positions
    assert sum(i.x_advance for i in p) == m["advance"]
    assert g[0] == m["seed"] and g[5] == m["screen"]
    view = [m["num"][str(i)] for i in g[1:5]]
    assert (len(g) - 6) % 5 == 0, (len(g), g[:20], g[-15:])
    spans = []
    if style:
        styles = {k: i + 1 for i, k in enumerate(m["modes"][style - 1])}
    for i in range(6, len(g), 5):
        mark, xi, ink, yi, count = g[i : i + 5]
        assert mark == m["start"] and count in (m["count"], m["count"] + 1), (
            i,
            g[i : i + 5],
        )
        if count == m["count"]:
            assert ink == m["empty"]
        if ink == m["empty"]:
            continue
        if style:
            w = styles[ink]
            pal = None
        else:
            pal, w = divmod(ink - m["ink"], 480)
            w += 1
            assert 0 <= pal < len(m["colors"]), (i, g[i : i + 5])
        x = xi - m["xs"] - 240
        y = yi - m["ys"] - 240
        assert (p[i + 2].x_offset, p[i + 2].y_offset) == (
            (x - basex) * m["scale"],
            -(y + basey) * m["scale"],
        ), (i, x, y, p[i + 2])
        spans.append((x, y, w, pal))
    return view, spans


def compare(mesh, view, pose, tag, axis=None, style=0):
    got, spans = shape(pose + mesh, axis, style, tag)
    v = [i % 256 for i in view[:3]] + [view[3]]
    assert got == v, (got, v, pose[:60])
    expected = rasterize(mesh, v)
    if style:
        expected = [(x, y, w, None) for x, y, w, col in expected]
    if spans != expected:
        ix = next(
            (i for i, (s, t) in enumerate(zip(spans, expected)) if s != t),
            min(len(spans), len(expected)),
        )
        raise AssertionError(
            (
                tag,
                len(mesh) // 53,
                pose[:40],
                v,
                axis,
                len(spans),
                len(expected),
                ix,
                spans[ix : ix + 4],
                expected[ix : ix + 4],
            )
        )
    total[0] += 1
    total[2] += len(spans)
    total[3] += sum(t[2] for t in spans)


def commands(view):
    s = "x"
    for i, (v, pair) in enumerate(zip(view, ["ad", "ws", "qe", "gh"])):
        if i == 3:
            v -= 240
        else:
            v = (v + 128) % 256 - 128
        if i < 3:
            s += pair[int(v >= 0)] * (abs(v) // 8)
            s += ["jl", "ik", "uo"][i][int(v >= 0)] * (abs(v) % 8)
        else:
            s += pair[int(v >= 0)] * abs(v)
    return s


def make_tri(a, b, c, color):
    ux, uy, uz = [i - j for i, j in zip(b, a)]
    vx, vy, vz = [i - j for i, j in zip(c, a)]
    cr = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]

    def pack(labels, xs):
        return "".join("%s%03d" % (l, n + 128) for l, n in zip(labels, xs))

    n = [rnd(x * 90 / math.hypot(*cr)) for x in cr]
    return (
        "T"
        + "".join(pack("XYZ", v) for v in (a, b, c))
        + pack("IJK", n)
        + "C%03d" % color
    )


def run(loops=12):
    rng = random.Random(34215)

    def point():
        while True:
            v = [rng.randint(-124, 124) for _ in range(3)]
            if math.hypot(*v) <= 125:
                return v

    for item in catalog:
        name = item["name"]
        view = item["view"]
        compare(item["mesh"], view, item["pose"], name)
        for style in (1, 2):
            compare(item["mesh"], view, item["pose"], name, None, style)
        for j in range(loops):
            value = rng.randrange(257)
            compare(
                item["mesh"],
                [view[0] + value, *view[1:]],
                item["pose"] + "b" * 256,
                name,
                len(item["pose"]) - 1 + value,
            )
            v = [rng.randrange(256) for i in range(3)] + [rng.choice([180, 240, 380])]
            compare(item["mesh"], v, commands(v), name)
        print(name, "ok", flush=True)
    for j in range(loops * 3):
        n = rng.choice([1, 3, 9, 26, 48, 88])
        mesh = "".join(
            make_tri(point(), point(), point(), rng.randrange(14)) for q in range(n)
        )
        v = [rng.randrange(256) for i in range(3)] + [rng.choice([180, 245, 380])]
        compare(mesh, v, commands(v), "novel")
    v = [0, 0, 0, 180]
    for t in [
        [[0, -124, 0], [-120, 30, 0], [10, 120, 0]],
        [[-80, -80, 0], [-75, 85, 0], [80, 85, 0]],
        [[-80, 0, 0], [40, 0, -80], [80, 0, 0]],
        [[-90, 0, -80], [0, 120, 0], [85, -2, -85]],
        [[0, -85, -90], [-90, 0, -85], [0, 85, -90]],
    ]:
        for i in range(3):
            tri = t[i:] + t[:i]
            for seq in (tri, tri[::-1]):
                compare(make_tri(*seq, 9), v, "xrrrrrr", "novel")
    print(
        "PASS. Compared %d draws, %d front faces, %d spans, %d shaded samples."
        % tuple(total)
    )
    print(
        "HarfBuzz",
        hb.version_string(),
        "shape only, median (ms):",
        {k: round(statistics.median(v), 2) for k, v in stats.items()},
    )


if __name__ == "__main__":
    run(int(sys.argv[1]) if len(sys.argv) > 1 else 12)
