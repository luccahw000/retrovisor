"""T0 e T1: regra sobre dado sintético, sem abrir vídeo. Replay determinístico."""
import json

import pandas as pd

from rv import synthetic
from rv.cli import replay
from rv.contracts import objs_to_json
from rv.rules import run_rules


def test_pare_rolado_gera_falta_e_pare_completo_nao():
    ev = [e for e in run_rules(synthetic.build()) if e.type == "stop_sign"]
    assert len(ev) == 1
    assert ev[0].categoria == "eliminatoria"
    assert 40 <= ev[0].t[0] <= 41
    assert ev[0].evidencia["speed_min_kmh"] == 11.2


def test_limiar_de_parado_alto_some_com_a_falta():
    ev = run_rules(synthetic.build(), {"parado_kmh": 12.0})
    assert [e for e in ev if e.type == "stop_sign"] == []


def test_sem_gps_nao_inventa_falta_de_pare():
    df = synthetic.build()
    df["speed_kmh"] = float("nan")
    assert [e for e in run_rules(df) if e.type == "stop_sign"] == []


def test_pedestre_no_corredor_com_carro_andando():
    rows = []
    for i in range(20):
        t = i / 10
        p = {"id": 1, "cls": "person", "conf": 0.8, "x1": 600, "y1": 400, "x2": 680, "y2": 600}
        rows.append({"t": t, "speed_kmh": 20.0, "ego_moving": True, "light_state": "NONE",
                     "objs": objs_to_json([p])})
    ev = run_rules(pd.DataFrame(rows))
    assert [e.type for e in ev] == ["pedestrian_in_path"]


def test_replay_e_deterministico(tmp_path):
    synthetic.build().to_parquet(tmp_path / "signals.parquet", index=False)
    replay(str(tmp_path))
    a = (tmp_path / "events.json").read_text(encoding="utf-8")
    replay(str(tmp_path))
    b = (tmp_path / "events.json").read_text(encoding="utf-8")
    assert a == b and json.loads(a)
