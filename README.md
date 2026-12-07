# Retrovisor (MVP)

Visão computacional para autoescolas. O sistema analisa a aula de direção por vídeo, marca cada falta com o clipe correspondente e gera o relatório do aluno.

## O que há aqui
- `proto/` : pipeline em Python (percepção da rua e da cabine, regras de falta, composição dos clipes) e testes das regras.
- `retrovisor-hq/` : painel em Next.js (replay, revisão, contestação, relatório e gestão da autoescola). Parte dos dados do painel é simulada.

## O que não está aqui
Vídeos, dados de aulas, pesos de modelo e chaves ficam fora do repositório por privacidade: as gravações mostram pessoas identificáveis. Sem eles o painel não reproduz a aula.

## Estado
Protótipo. Repositório privado.
