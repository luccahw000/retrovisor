"""Layout de vídeo composto: câmera da cabine em tela cheia + quadrinho da rua (picture-in-picture).

O quadrinho (borda verde) entra e sai do vídeo. Só há rua quando ele está visível.
Coordenadas normalizadas medidas em vídeo real (1280x720 e 1326x743): canto inferior direito.
"""
from __future__ import annotations

import numpy as np

# x0, y0, x1, y1 (fração da largura/altura) do retângulo verde inteiro (borda incluída)
PIP = (0.665, 0.670, 0.992, 0.996)
# região da aluna (motorista) na imagem da cabine: metade direita
DRIVER_ROI = (0.45, 0.0, 1.0, 1.0)


def _green(px: np.ndarray) -> np.ndarray:
    b, g, r = px[..., 0].astype(int), px[..., 1].astype(int), px[..., 2].astype(int)
    return (g > 170) & (r < 130) & (b < 150) & (g - r > 80)


def pip_present(frame: np.ndarray) -> bool:
    """Há quadrinho se a borda verde superior aparece em quase toda a largura."""
    h, w = frame.shape[:2]
    x0, y0, x1, _ = PIP
    X0, X1, Y0 = int(x0 * w), int(x1 * w), int(y0 * h)
    faixa = frame[max(0, Y0 - 4): Y0 + 10, X0:X1]
    if faixa.size == 0:
        return False
    return bool(_green(faixa).any(axis=0).mean() > 0.80)


def pip_crop(frame: np.ndarray):
    """Recorte interno da rua, sem a borda verde. Devolve (imagem, x_off, y_off)."""
    h, w = frame.shape[:2]
    x0, y0, x1, y1 = PIP
    m = 8  # margem para tirar a borda
    X0, X1, Y0, Y1 = int(x0 * w) + m, int(x1 * w) - m, int(y0 * h) + m, int(y1 * h) - m
    return frame[Y0:Y1, X0:X1], X0, Y0
