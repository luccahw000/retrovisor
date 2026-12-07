"""Monta o vídeo de teste: duas telas lado a lado, divididas por uma linha vertical.

Esquerda: cabine anotada. Direita: rua anotada. A rua pode começar depois da cabine;
`offset` é o instante (em segundos, no relógio da cabine) em que a rua começa.
Fora da janela da rua o painel direito mostra "sem rua".
"""
from __future__ import annotations

import cv2
import numpy as np

PW, PH = 1280, 720   # cada painel


def _fit(frame: np.ndarray) -> np.ndarray:
    """Encaixa o quadro no painel sem distorcer (barras pretas se preciso)."""
    h, w = frame.shape[:2]
    s = min(PW / w, PH / h)
    nw, nh = int(w * s), int(h * s)
    img = cv2.resize(frame, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    out = np.zeros((PH, PW, 3), np.uint8)
    y0, x0 = (PH - nh) // 2, (PW - nw) // 2
    out[y0:y0 + nh, x0:x0 + nw] = img
    return out


def _label(img: np.ndarray, text: str):
    cv2.rectangle(img, (0, PH - 44), (330, PH), (0, 0, 0), -1)
    cv2.putText(img, text, (12, PH - 12), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)


def compose(cabin_anot: str, road_anot: str, offset: float, out_path: str, hz: int = 10) -> str:
    cab = cv2.VideoCapture(cabin_anot)
    rua = cv2.VideoCapture(road_anot)
    n_cab = int(cab.get(cv2.CAP_PROP_FRAME_COUNT))
    n_rua = int(rua.get(cv2.CAP_PROP_FRAME_COUNT))
    vw = cv2.VideoWriter(out_path, cv2.VideoWriter_fourcc(*"mp4v"), hz, (PW * 2 + 6, PH))
    first_rua = int(round(offset * hz))
    ultimo_rua = None
    for i in range(n_cab):
        ok, f = cab.read()
        if not ok:
            break
        esq = _fit(f)
        j = i - first_rua
        if 0 <= j < n_rua:
            if ultimo_rua is None or j != ultimo_rua + 1:
                rua.set(cv2.CAP_PROP_POS_FRAMES, j)
            ok2, g = rua.read()
            ultimo_rua = j
            dir_ = _fit(g) if ok2 else np.zeros((PH, PW, 3), np.uint8)
        else:
            dir_ = np.zeros((PH, PW, 3), np.uint8)
            cv2.putText(dir_, "SEM RUA (quadrinho ausente)", (PW // 2 - 260, PH // 2),
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (160, 160, 160), 2)
        _label(esq, f"CABINE  t={i / hz:5.1f}s")
        _label(dir_, "RUA")
        linha = np.full((PH, 6, 3), 255, np.uint8)       # divisória vertical
        vw.write(np.hstack([esq, linha, dir_]))
    vw.release(); cab.release(); rua.release()
    return out_path
