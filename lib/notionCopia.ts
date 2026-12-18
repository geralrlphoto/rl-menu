import type { SupabaseClient } from '@supabase/supabase-js'

// O Notion foi desligado a 2026-12-18 (decisão do Rui). As páginas de eventos
// foram copiadas, com as mesmas propriedades, para a tabela `notion_paginas`.
// A ficha e o contrato (/api/eventos-notion/[id]) leem e gravam aqui, por isso o
// código que interpreta as propriedades ficou igual e nenhum dado se perdeu.

export type PaginaCopia = { id: string; url: string | null; properties: Record<string, any> }

export async function lerPaginaCopia(sb: SupabaseClient, notionId: string): Promise<PaginaCopia | null> {
  const { data } = await sb.from('notion_paginas').select('notion_id, url, properties')
    .eq('notion_id', notionId).eq('arquivada', false).maybeSingle()
  return data ? { id: data.notion_id, url: data.url, properties: data.properties ?? {} } : null
}

// Converte o formato de escrita (o que se mandava ao Notion) no formato de
// leitura (o que o Notion devolvia), para o getProp continuar a funcionar.
function paraLeitura(v: any): any {
  if (v?.title) return { type: 'title', title: v.title.map((t: any) => ({ type: 'text', text: t.text, plain_text: t.text?.content ?? '' })) }
  if (v?.rich_text) return { type: 'rich_text', rich_text: v.rich_text.map((t: any) => ({ type: 'text', text: t.text, plain_text: t.text?.content ?? '' })) }
  return v
}

export async function gravarPaginaCopia(sb: SupabaseClient, notionId: string, propriedades: Record<string, any>) {
  const { data } = await sb.from('notion_paginas').select('properties').eq('notion_id', notionId).maybeSingle()
  if (!data) return { ok: false as const, erro: 'sem cópia' }
  const props = { ...(data.properties ?? {}) }
  for (const [k, v] of Object.entries(propriedades)) props[k] = { ...(props[k] ?? {}), ...paraLeitura(v) }
  const { error } = await sb.from('notion_paginas')
    .update({ properties: props, atualizado_em: new Date().toISOString() }).eq('notion_id', notionId)
  return error ? { ok: false as const, erro: error.message } : { ok: true as const }
}
