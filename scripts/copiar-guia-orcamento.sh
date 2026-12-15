#!/bin/sh
# Copia o guia de orçamento (pasta guia-orcamento-app, ao lado do rl-menu) para o portal
cd "$(dirname "$0")/.." && rm -rf public/guia-orcamento && mkdir -p public/guia-orcamento &&
cp -r ../guia-orcamento-app/*.js ../guia-orcamento-app/*.css ../guia-orcamento-app/index.html ../guia-orcamento-app/img ../guia-orcamento-app/pdf public/guia-orcamento/
