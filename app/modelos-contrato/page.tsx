'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CLAUSULAS_V2, TITULOS_V2 } from '@/lib/contratoV2Texto'
import { clausulaVisivel, textoVisivel, type ServicosContrato } from '@/lib/contratoV2Filtro'
import type { WaTarefa } from '@/app/components/WaTarefaChip'
import { ContratosPorAssinarLista } from '@/app/components/ContratosPorAssinarLista'

/* Modelos do contrato CPS (versão 2): os três tipos que os noivos recebem, com a
   mesma regra de cláusulas do contrato de cada evento (lib/contratoV2Filtro.ts).
   Cada modelo inclui todos os extras possíveis desse tipo (álbum, pré-wedding,
   drone, Same Day Edit); no contrato real só aparecem os que o casal contratou. */

const GOLD = '#C9A84C'

const MODELOS: { id: string; nome: string; nota: string; servicos: ServicosContrato }[] = [
  {
    id: 'foto-video', nome: 'Fotografia e vídeo',
    nota: 'Com todos os extras: álbum, pré-wedding (fotografia e vídeo), drone e Same Day Edit.',
    servicos: { foto: true, video: true, prewedding: true, preweddingFoto: true, album: true, drone: true, sde: true, batizado: false },
  },
  {
    id: 'foto', nome: 'Só fotografia',
    nota: 'Com álbum e pré-wedding de fotografia.',
    servicos: { foto: true, video: false, prewedding: true, preweddingFoto: true, album: true, drone: false, sde: false, batizado: false },
  },
  {
    id: 'video', nome: 'Só vídeo',
    nota: 'Com pré-wedding em vídeo, drone e Same Day Edit.',
    servicos: { foto: false, video: true, prewedding: true, preweddingFoto: false, album: false, drone: true, sde: true, batizado: false },
  },
]

// Pesquisa sem distinguir maiúsculas nem acentos
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function Realce({ texto, termo }: { texto: string; termo: string }) {
  if (!termo) return <>{texto}</>
  const n = norm(texto), q = norm(termo)
  const partes: React.ReactNode[] = []
  let i = 0, k = 0
  while (true) {
    const j = n.indexOf(q, i)
    if (j < 0) { partes.push(texto.slice(i)); break }
    partes.push(texto.slice(i, j))
    partes.push(<mark key={k++} style={{ background: 'rgba(201,168,76,0.35)', color: '#fff', borderRadius: 3, padding: '0 2px' }}>{texto.slice(j, j + q.length)}</mark>)
    i = j + q.length
  }
  return <>{partes}</>
}

export default function ContratosPage() {
  const [modelo, setModelo] = useState(MODELOS[0].id)
  const [termo, setTermo] = useState('')
  // Separador extra: contratos disponíveis no portal e ainda por assinar (mesma lista do cartão Tarefas)
  const [porAssinar, setPorAssinar] = useState<WaTarefa[] | null>(null)
  useEffect(() => {
    fetch('/api/contratos-por-assinar').then(r => r.json())
      .then(d => setPorAssinar(Array.isArray(d?.contratos) ? d.contratos : []))
      .catch(() => setPorAssinar([]))
  }, [])
  const m = MODELOS.find(x => x.id === modelo) ?? MODELOS[0]

  const clausulas = useMemo(() => TITULOS_V2
    .filter(c => clausulaVisivel(c.key, m.servicos))
    .map(c => ({
      ...c,
      texto: textoVisivel(CLAUSULAS_V2[c.key] ?? '', m.servicos)
        .replace('{prazo_video}', '60, 120 ou 180 (conforme o pack)')
        .replace(' ({n_fotos})', ' (conforme o pack)')
        .replace('identificados em "Evento e serviços contratados"', 'identificados em "Objeto do Contrato" e "Serviços Contratados"'),
    })), [m])

  const q = termo.trim()
  const visiveis = q ? clausulas.filter(c => norm(`${c.title}\n${c.texto}`).includes(norm(q))) : clausulas
  const ocorrencias = q ? clausulas.reduce((n, c) => n + norm(`${c.title}\n${c.texto}`).split(norm(q)).length - 1, 0) : 0

  return (
    <main className="min-h-screen px-4 sm:px-6 py-10 max-w-3xl mx-auto text-white">
      <Link href="/photo" className="inline-flex items-center gap-2 text-[10px] tracking-[0.35em] text-white/30 hover:text-[#C9A84C] transition-colors mb-10 uppercase">
        ‹ Voltar ao Menu
      </Link>

      <header className="mb-8">
        <p className="text-[10px] tracking-[0.4em] text-white/30 uppercase mb-2">Gestão</p>
        <h1 className="font-cond font-bold text-[40px] leading-none">Contratos</h1>
        <p className="font-cond text-[15px] text-white/50 mt-3">
          Os três modelos do contrato de prestação de serviços (versão 2), como os noivos os recebem.
        </p>
      </header>

      {/* Separadores: os três tipos de contrato */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-full bg-white/[0.04] border border-white/[0.08] w-fit font-cond text-[14px] mb-5">
        {[...MODELOS.map(x => ({ id: x.id, nome: x.nome })), { id: 'por-assinar', nome: `Contratos por assinar · ${porAssinar?.length ?? '…'}` }].map(x => (
          <button key={x.id} type="button" onClick={() => setModelo(x.id)}
            className="px-4 py-1.5 rounded-full transition-all"
            style={modelo === x.id ? { background: GOLD, color: '#000' } : { color: 'rgba(255,255,255,0.6)' }}>
            {x.nome}
          </button>
        ))}
      </div>

      {modelo === 'por-assinar' ? (
        <>
          <p className="font-cond text-[13px] text-white/40 mb-5">Casais com o contrato disponível no portal e ainda sem contrato assinado. Cada pedido por WhatsApp fica no histórico do evento.</p>
          {porAssinar === null
            ? <p className="text-center font-cond text-[16px] text-white/35 py-16">A carregar…</p>
            : <ContratosPorAssinarLista contratos={porAssinar} />}
        </>
      ) : (<>
      <p className="font-cond text-[13px] text-white/40 mb-5">{m.nota} A numeração das cláusulas mantém-se; as que não se aplicam a este tipo não aparecem.</p>

      {/* Pesquisa por palavra */}
      <div className="sticky top-3 z-10 mb-6">
        <div className="flex items-center gap-3 rounded-[16px] border border-white/[0.1] bg-[#111]/95 backdrop-blur px-4 py-3">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-4 h-4 text-white/40 shrink-0"><circle cx="11" cy="11" r="7"/><path strokeLinecap="round" d="M20 20l-3.5-3.5"/></svg>
          <input value={termo} onChange={ev => setTermo(ev.target.value)} placeholder="Procurar uma palavra (ex.: álbum, cancelamento, drone)"
            className="flex-1 bg-transparent font-cond text-[16px] text-white placeholder-white/30 focus:outline-none" />
          {q && (
            <>
              <span className="font-cond text-[13px] shrink-0" style={{ color: GOLD }}>
                {ocorrencias} {ocorrencias === 1 ? 'resultado' : 'resultados'} em {visiveis.length} {visiveis.length === 1 ? 'cláusula' : 'cláusulas'}
              </span>
              <button type="button" onClick={() => setTermo('')} aria-label="Limpar pesquisa" className="text-white/40 hover:text-white">✕</button>
            </>
          )}
        </div>
      </div>

      {/* Cláusulas */}
      <div className="flex flex-col gap-4">
        {visiveis.length === 0 && <p className="text-center font-cond text-[16px] text-white/35 py-16">Nenhuma cláusula com “{q}”.</p>}
        {visiveis.map(c => (
          <section key={c.key} className="rounded-[18px] border border-white/[0.08] bg-[#141414] px-5 py-4"
            style={{ borderLeft: `2px solid ${GOLD}` }}>
            <h2 className="font-cond font-semibold text-[16px] tracking-[0.06em] uppercase mb-2" style={{ color: GOLD }}>
              <Realce texto={`Cláusula ${c.n}. ${c.title}`} termo={q} />
            </h2>
            <div className="font-cond text-[15px] leading-relaxed text-white/80 whitespace-pre-line">
              <Realce texto={c.texto} termo={q} />
            </div>
          </section>
        ))}
      </div>
      </>)}
    </main>
  )
}
