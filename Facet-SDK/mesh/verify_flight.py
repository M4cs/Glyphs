"""Reference only. Exercise the game with complete tapes and remove all
claims about gameplay from the host. Everything checked here must already
be visible in the .ttf's shaped glyph stream. Run from the SDK root."""

import check as ref
import uharfbuzz as hb
import time, statistics, sys, random, json
from pathlib import Path

out = Path(__file__).resolve().parent / "out"
text = (out / "Slipstream.txt").read_text()
m = json.loads((out / "Slipstream.json").read_bytes())["meta"]
ref.m = m
ref.ramps[13] = ["#1d2350"]
font = hb.Font(hb.Face((out / "Slipstream.ttf").read_bytes()))
course = [
    (0, 0),
    (-11, 3),
    (-17, -6),
    (1, -5),
    (14, 5),
    (16, -6),
    (-2, -7),
    (-16, 0),
    (-8, 8),
    (11, 1),
    (4, -8),
    (0, 0),
]
demo, _, tail = text.partition("T")
mesh = "T" + tail
records = list(ref.triangles(mesh[:-1]))
assert mesh.endswith("H") and len(demo) == 385 and len(records) > 120


def step(v, ch):
    x, y, bank, tilt, t, g, hp, score, status, flash, dx, dy = v
    if status:
        return v
    if g == 11 and t == 31:
        return [*v[:8], 1, *v[9:]]

    def relax(n, k):
        return n + min(-n, k) if n < 0 else n - min(n, k)

    vx = (ch in "dec") - (ch in "aqz")
    vy = (ch in "szc") - (ch in "wqe")
    x = ref.clamp(-23, x + vx, 23)
    y = ref.clamp(-13, y + vy, 13)
    bank = ref.clamp(-20, bank + 4 * vx if vx else relax(bank, 3), 20)
    tilt = ref.clamp(-8, tilt - 2 * vy if vy else relax(tilt, 2), 8)
    t = (t + 1) % 32
    if not t:
        g = min(11, g + 1)
        flash = 0
    if t == 23:
        dx = abs(x - course[g][0])
        dy = abs(y - course[g][1])
        if max(dx, dy) <= 1:
            score += 5
            flash = 17
        elif max(dx, dy) <= 5 and dx + dy <= 8:
            score += 3
            flash = 8
        else:
            hp -= 1
            flash = -8
            if not hp:
                status = 2
    return [x, y, bank, tilt, t, g, hp, score, status, flash, dx, dy]


def states(s):
    v = [0] * 12
    v[6] = 3
    yield v
    for c in s[1:]:
        v = step(v, c)
        yield v


def face(v, record):
    x, y, r, p, t, g, hp, score, status, flash, dx, dy = v
    a, b, c, n, h = record
    layer, col = divmod(h, 14)
    if layer == 0:

        def flame(u):
            return [*u[:2], u[2] - 5 - (t * 7) % 6] if u[2] == -18 else u

        a, b, c = map(flame, [a, b, c])
        view = [0, 14 + p, r % 256, 96, x, 19 + y]
    else:
        view = [0, 0, 0, 0, -2 * x, -2 * y]
        if layer <= 4:
            view[3] = (234 if layer % 2 else 426) - 6 * t
        elif layer <= 6:
            view[3] = 160 if layer == 5 else 346
        else:
            view[3] = 242 - 6 * ((t + 8 * (layer - 6)) % 32)
        if layer <= 2:
            j = g + int(layer == 2)
            if j >= 12:
                return None
            view[2] = (t * 2) % 64
            view[4] += 3 * course[j][0]
            view[5] += 3 * course[j][1] + 19
            if layer == 1 and flash:
                col = 6 if flash < 0 else 8 if flash == 17 else 3
    q = ref.project_face((a, b, c, n, col), view)
    if q is None:
        return None
    key = (
        q[0] + view[3]
        if layer < 5
        else (510 if layer == 6 else 509 if layer == 5 else 508)
    )
    return key, *q[1:]


totals = [0, 0, 0]
times = []


def verify(tape, index, state, partial=False):
    font.set_variations({"PLAY": 385 if partial else index})
    b = hb.Buffer()
    b.add_str((tape[: index + 1] if partial else tape) + mesh)
    b.guess_segment_properties()
    t = time.perf_counter()
    hb.shape(font, b)
    times.append((time.perf_counter() - t) * 1000)
    ids = [i.codepoint for i in b.glyph_infos]
    pos = b.glyph_positions
    got = [m["num"].get(str(i)) for i in ids[1:13]]
    assert got == state, (index, got, state)
    assert (
        ids[:1] == [m["seed"]] and ids[13] == m["hud"]["sky"] and ids[14] == m["screen"]
    )
    assert sum(z.x_advance for z in pos) == m["advance"] + state[8] * 6 * m["scale"]
    regs = dict(zip(m["regs"], state))
    end = len(ids) - 2 - 2 * len(m["hud"]["layers"])
    assert ids[end + 1] == m["hud"]["plate"]
    for j, o in enumerate(m["hud"]["layers"]):
        q = end + 3 + j * 2
        assert ids[q] == dict(o["map"])[regs[o["name"]]], (index, o["name"], ids[q])
        assert pos[q].x_offset == -m["advance"], (index, o["name"], pos[q])
    assert (end - 15) % 5 == 0, (index, len(ids))
    ink = []
    for i in range(15, end, 5):
        a, w, col, y, count = ids[i : i + 5]
        assert a == m["start"] and count in (m["count"], m["count"] + 1)
        if col == m["empty"]:
            continue
        x = w - m["xs"] - 240
        y = y - m["ys"] - 240
        assert (pos[i + 2].x_offset, pos[i + 2].y_offset) == (
            (x - 192) * m["scale"],
            -(y + 108) * m["scale"],
        )
        palette, width = divmod(col - m["ink"], 480)
        ink.append((x, y, width + 1, palette))
    faces = [r for t in records if (r := face(state, t))]
    expected = list(ref.screen(faces))
    if expected != ink:
        n = next(
            (i for i, (a, b) in enumerate(zip(ink, expected)) if a != b),
            min(len(ink), len(expected)),
        )
        raise AssertionError(
            (
                "mismatched strip",
                index,
                state,
                len(faces),
                len(ink),
                len(expected),
                n,
                ink[n : n + 4],
                expected[n : n + 4],
            )
        )
    totals[0] += len(faces)
    totals[1] += len(ink)
    totals[2] += sum(q[2] for q in ink)


def test(skip=1):
    rng = random.Random(29412)
    patterns = [
        demo,
        "x" + "d" * 384,
        "x" + "q" * 384,
        "x" + "b" * 384,
        "x" + "s" * 384,
        "x" + "a" * 4 + "b" * 380,
    ]
    patterns.extend(["x" + "".join(rng.choices("qweasdzcb", k=384)) for j in range(4)])
    flashes = set()
    seen = set()
    for pattern, s in enumerate(patterns):
        for i, v in enumerate(states(s)):
            if (
                (not pattern and i % skip == 0)
                or (
                    pattern
                    and (i % max(11, skip) == 0 or i % 32 in [23, 25, 30])
                    and i < 153
                )
                or i == 384
            ):
                verify(s, i, v, partial=bool(pattern % 2))
                flashes.add(v[9])
                seen.add(v[8])
        if not pattern:
            assert v[6:9] == [3, 60, 1], v
        if pattern in (1, 2, 3, 4):
            assert v[6] == 0 and v[8] == 2
        print("route", pattern, "HP/points/state", v[6:9], flush=True)
    assert flashes == {-8, 0, 8, 17} and seen == {0, 1, 2}
    print(
        "PASS", len(times), "draws,", *totals, "(visible faces, spans, covered samples)"
    )
    print(
        "HarfBuzz",
        hb.version_string(),
        round(statistics.median(times), 1),
        "ms median shape",
    )


if __name__ == "__main__":
    test(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
