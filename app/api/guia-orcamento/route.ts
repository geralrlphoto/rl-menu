// Guia de orçamento dos noivos: uma linha por portal em guia_orcamento (5 a 12 KB).
// GET ?ref=CAS_…       → { versao, dados, inicial, foto, rl } (dados null = ainda não começaram)
// GET ?ref=CAS_…&v=3   → { igual: true, rl } se não mudou desde a versão 3 (não lê os dados)
// rl = valor e pagamentos à RL, sempre lidos do portal e nunca guardados no guia
// PUT { ref, versao, dados } → grava por cima dessa versão; 409 com a atual se o outro noivo gravou entretanto
// GET ?ref=CAS_…&acesso=1 → { ok: true }, ou 403 { falta } com o portal bloqueado (adjudicação e contrato)
// Acesso: admin ou os noivos desse portal.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { ehAdmin, exigeAcessoRef } from '@/lib/api-guard'
import { temGuiaOrcamento } from '@/lib/guiaOrcamento'
import { emFalta, portalBloqueado } from '@/lib/portalBloqueio'
import { guiaPagamentosRL } from '@/lib/guiaPagamentosRL'

export const dynamic = 'force-dynamic'
const MAXIMO = 300_000
const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const semCache = { headers: { 'Cache-Control': 'no-store' } }
const erro = (error: string, status: number) => NextResponse.json({ error }, { status })

async function entrada(req: NextRequest, bruta: unknown): Promise<{ ref: string } | { falha: NextResponse }> {
  const ref = String(bruta ?? '').trim().toUpperCase()
  if (!ref) return { falha: erro('ref obrigatória', 400) }
  const bloqueio = await exigeAcessoRef(req, ref)
  if (bloqueio) return { falha: bloqueio }
  if (!temGuiaOrcamento(ref)) return { falha: erro('guia não disponível neste portal', 404) }
  return { ref }
}

const primeiroNome = (s: unknown) => {
  const w = String(s ?? '').trim().split(/\s+/)[0] ?? ''
  return w ? w.charAt(0).toLocaleUpperCase('pt-PT') + w.slice(1).toLocaleLowerCase('pt-PT') : ''
}

export async function GET(req: NextRequest) {
  const e = await entrada(req, req.nextUrl.searchParams.get('ref'))
  if ('falha' in e) return e.falha
  const sb = db(), v = Number(req.nextUrl.searchParams.get('v'))

  const variantes = [...new Set([e.ref, e.ref.replace(/_(\d{2})_RL/, '_0$1_RL'), e.ref.replace(/_0(\d{2})_RL/, '_$1_RL')])]
  const [{ data: portal }, { data: ev }, { data: pags, error: erroPags }] = await Promise.all([
    sb.from('portais').select('noiva, noivo, data, local, sNoiva:settings->>noiva, sNoivo:settings->>noivo, sData:settings->>data, sLocal:settings->>local, casal:settings->>casalFotoUrl, hero:settings->>heroImageUrl, total:settings->>valorTotal, vFoto:settings->>valorFoto, vVideo:settings->>valorVideo, bloqueioAteAdjudicacao:settings->bloqueioAteAdjudicacao, contratoAssinadoEm:settings->>contratoAssinadoEm').ilike('referencia', e.ref).maybeSingle(),
    sb.from('eventos_2026').select('data_evento, valor_foto, valor_video, servico_foto, servico_video').eq('referencia', e.ref).limit(1).maybeSingle(),
    sb.from('pagamentos_noivos').select('fase_pagamento, valor_liquidado, data_pagamento').in('referencia', variantes).eq('confirmado', true).order('created_at', { ascending: true }),
  ])
  const p: any = portal ?? {}
  if (!ehAdmin(req)) {
    // Sem os pagamentos não se sabe se está bloqueado: pede para tentar outra vez em vez de fechar a porta
    if (p.bloqueioAteAdjudicacao && erroPags) return erro('não foi possível ler', 500)
    if (portalBloqueado(p, pags)) return NextResponse.json({ error: 'portal bloqueado', falta: emFalta(p, pags) }, { status: 403, ...semCache })
  }
  if (req.nextUrl.searchParams.get('acesso')) return NextResponse.json({ ok: true }, semCache)
  const data = String(ev?.data_evento ?? p.sData ?? p.data ?? '').slice(0, 10)
  // undefined (não vai na resposta) se a leitura falhar: o guia mantém o que já mostrava
  const rl = erroPags ? undefined : guiaPagamentosRL({
    total: Number(p.total) || (Number(ev?.valor_foto) || 0) + (Number(ev?.valor_video) || 0),
    foto: Number(p.vFoto) > 0 || Number(ev?.valor_foto) > 0 || !!ev?.servico_foto?.length,
    video: Number(p.vVideo) > 0 || Number(ev?.valor_video) > 0 || !!ev?.servico_video?.length,
    dataEvento: data, pagamentos: pags ?? [],
  })

  if (v > 0) {
    const { data, error } = await sb.from('guia_orcamento').select('versao').eq('referencia', e.ref).maybeSingle()
    if (error) return erro('não foi possível ler', 500)
    if (data?.versao === v) return NextResponse.json({ igual: true, rl }, semCache)
  }
  const { data: linha, error } = await sb.from('guia_orcamento').select('dados, versao').eq('referencia', e.ref).maybeSingle()
  if (error) return erro('não foi possível ler', 500)
  if (v > 0) return NextResponse.json({ versao: linha?.versao ?? 0, dados: linha?.dados ?? null, rl }, semCache)

  return NextResponse.json({
    versao: linha?.versao ?? 0,
    dados: linha?.dados ?? null,
    rl,
    foto: p.casal || p.hero || '',
    // O que o portal já sabe: só serve para preencher o guia na primeira vez
    inicial: {
      casal: { a: primeiroNome(p.sNoiva || p.noiva), b: primeiroNome(p.sNoivo || p.noivo), data: /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : '', local: String(p.sLocal || p.local || '').trim().slice(0, 80) },
    },
  }, semCache)
}

export async function PUT(req: NextRequest) {
  const texto = await req.text()
  if (texto.length > MAXIMO) return erro('guia demasiado grande', 413)
  let corpo: any
  try { corpo = JSON.parse(texto) } catch { return erro('pedido inválido', 400) }
  const e = await entrada(req, corpo?.ref)
  if ('falha' in e) return e.falha
  const { dados } = corpo, versao = Number(corpo.versao) || 0
  if (!dados || typeof dados !== 'object' || Array.isArray(dados) || dados.v !== 1 || !dados.casal) return erro('dados inválidos', 400)

  const sb = db(), updated_at = new Date().toISOString()
  // Só grava se ninguém gravou depois da versão que este aparelho tem
  const { data, error } = versao
    ? await sb.from('guia_orcamento').update({ dados, versao: versao + 1, updated_at }).eq('referencia', e.ref).eq('versao', versao).select('versao').maybeSingle()
    : await sb.from('guia_orcamento').insert({ referencia: e.ref, dados, versao: 1, updated_at }).select('versao').maybeSingle()
  if (error && error.code !== '23505') return erro('não foi possível guardar', 500)
  if (data) return NextResponse.json({ versao: data.versao }, semCache)

  const { data: atual } = await sb.from('guia_orcamento').select('dados, versao').eq('referencia', e.ref).maybeSingle()
  if (atual) return NextResponse.json({ versao: atual.versao, dados: atual.dados }, { status: 409, ...semCache })
  return NextResponse.json({ versao: 0, dados: null }, { status: 409, ...semCache })
}
