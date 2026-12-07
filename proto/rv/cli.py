"""CLI:  rv run | replay | demo-sintetico | render

  python -m rv.cli run video.mp4 --out data/L001 --start 30 --dur 80
  python -m rv.cli replay data/L001 --set parado_kmh=12
"""
from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

from .contracts import read_signals
from .rules import DEFAULTS, run_rules


def _overrides(pairs: list[str] | None) -> dict:
    out = {}
    for p in pairs or []:
        k, v = p.split("=", 1)
        if k not in DEFAULTS:
            raise SystemExit(f"limiar desconhecido: {k}. Opções: {', '.join(DEFAULTS)}")
        out[k] = float(v)
    return out


def replay(data_dir: str, overrides: dict | None = None) -> list:
    d = Path(data_dir)
    t0 = time.perf_counter()
    df = read_signals(d / "signals.parquet")
    events = run_rules(df, overrides)
    (d / "events.json").write_text(
        json.dumps([e.model_dump(mode="json") for e in events], ensure_ascii=False, indent=2),
        encoding="utf-8")
    ms = (time.perf_counter() - t0) * 1000
    print(f"replay: {len(df)} linhas de sinais -> {len(events)} falta(s) em {ms:.0f} ms")
    for e in events:
        print(f"  {e.id}  {e.type:<20} {e.categoria:<12} t={e.t[0]:.1f}-{e.t[1]:.1f}s  {e.evidencia}")
    return events


def main(argv=None):
    ap = argparse.ArgumentParser(prog="rv")
    sub = ap.add_subparsers(dest="cmd", required=True)

    r = sub.add_parser("run", help="vídeo -> signals.parquet -> events.json")
    r.add_argument("video"); r.add_argument("--out", required=True)
    r.add_argument("--start", type=float, default=0.0); r.add_argument("--dur", type=float)
    r.add_argument("--model", default="yolo11n.pt"); r.add_argument("--device", default="auto")
    r.add_argument("--imgsz", type=int, default=640)
    r.add_argument("--layout", choices=["pip", "pip-crop"],
                   help="pip = vídeo composto (detecta o quadrinho); pip-crop = vídeo só do quadrinho já recortado")
    r.add_argument("--set", action="append")

    p = sub.add_parser("replay", help="só as regras, sobre sinais já gravados")
    p.add_argument("data"); p.add_argument("--set", action="append")

    s = sub.add_parser("demo-sintetico", help="cria uma aula SINTÉTICA em --out")
    s.add_argument("--out", required=True)

    n = sub.add_parser("render", help="vídeo anotado com caixas e faltas")
    n.add_argument("video"); n.add_argument("data")

    c = sub.add_parser("cabin", help="vídeo do rosto -> sinais -> alertas -> vídeo com malha")
    c.add_argument("video"); c.add_argument("--out", required=True)
    c.add_argument("--start", type=float, default=0.0); c.add_argument("--dur", type=float)
    c.add_argument("--roi", help="x0,y0,x1,y1 normalizado (ex.: 0.45,0,1,1 = lado da aluna)")
    c.add_argument("--set", action="append")

    sub.add_parser("live", help="demo ao vivo com a webcam (rosto, cabeça, olhos, mãos)")

    k = sub.add_parser("compose", help="vídeo lado a lado: cabine anotada | rua anotada")
    k.add_argument("cabine"); k.add_argument("rua"); k.add_argument("--offset", type=float, default=0.0)
    k.add_argument("--out", required=True)

    a = ap.parse_args(argv)
    if a.cmd == "live":
        from . import live
        live.main()
    elif a.cmd == "compose":
        from .compose import compose
        print("lado a lado:", compose(a.cabine, a.rua, a.offset, a.out))
    elif a.cmd == "run":
        from . import perception
        stats = perception.run(a.video, a.out, a.start, a.dur, a.model, a.imgsz, a.device,
                               layout=a.layout)
        Path(a.out, "run_stats.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")
        print("percepção:", json.dumps(stats, ensure_ascii=False))
        replay(a.out, _overrides(a.set))
    elif a.cmd == "replay":
        replay(a.data, _overrides(a.set))
    elif a.cmd == "demo-sintetico":
        from . import synthetic
        out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
        synthetic.build().to_parquet(out / "signals.parquet", index=False)
        (out / "LEIA-ME.txt").write_text("DADO SINTÉTICO de demonstração. Não é aula real.\n", encoding="utf-8")
        print(f"aula sintética em {out}")
    elif a.cmd == "cabin":
        from . import cabin
        roi = tuple(float(v) for v in a.roi.split(",")) if a.roi else None
        stats = cabin.run(a.video, a.out, a.start, a.dur, roi=roi)
        Path(a.out, "run_stats.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")
        print("percepção:", json.dumps(stats, ensure_ascii=False))
        replay(a.out, _overrides(a.set))
        print("vídeo com malha:", cabin.render(a.video, a.out, a.start))
    elif a.cmd == "render":
        from .render import render as do
        print("vídeo anotado:", do(a.video, a.data))


if __name__ == "__main__":
    main()
