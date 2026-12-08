'use client'

// Finanças Gerais: escolha do ano, com o layout do admin (/crm, /photo)
import Link from 'next/link'
import './[ano]/fin-rl.css'
import CartaoVira, { CSS_CARTAO_VIRA } from '@/app/components/CartaoVira'

const ANOS = [2025, 2026, 2027, 2028]

// Foto de cada ano (Unsplash, ligadas pelo link), com o tom azul-petróleo dos cards
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?w=900&q=70&auto=format&fit=crop`
const FOTO_ANO: Record<number, string> = {
  2025: unsplash('1642043175009-5997b3a078d8'), // calculadora e papéis
  2026: unsplash('1791288382317-235ad88a81f9'), // cartões
  2027: unsplash('1785223929725-6b17c55eb498'), // ecrã com números
  2028: unsplash('1790104295998-41817d771966'), // moedas
}

// Foto da capa: calculadora em cima de dinheiro (Unsplash)
const CAPA = 'https://images.unsplash.com/photo-1730789701634-5386e7271462?w=1800&q=70&auto=format&fit=crop'

export default function FinancasGeraisPage() {
  const anoAtual = new Date().getFullYear()
  const estado = (a: number) => (a < anoAtual ? 'Ano fechado' : a === anoAtual ? 'Em curso' : 'Por vir')

  return (
    <main className="fin-rl min-h-screen overflow-x-clip font-cond bg-[#070707]">

      {/* ── CAPA ── */}
      <section className="relative min-h-[560px] lg:min-h-[72vh] flex flex-col overflow-hidden">
        <div className="absolute inset-y-0 right-0 w-full lg:w-[64%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={CAPA} alt="" className="absolute inset-0 w-full h-full object-cover object-center grayscale opacity-35 lg:opacity-50 fin-zoom" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #070707 0%, rgba(7,7,7,0.75) 30%, rgba(7,7,7,0.15) 70%, rgba(7,7,7,0.5) 100%)' }} />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(0deg, #070707 0%, transparent 35%, transparent 75%, rgba(7,7,7,0.6) 100%)' }} />
        </div>
        <div className="absolute top-0 bottom-0 left-6 sm:left-10 lg:left-14 w-px bg-[#C9A84C]/45" />
        <p className="hidden md:block absolute right-6 top-1/2 -translate-y-1/2 text-[11px] tracking-[0.4em] uppercase text-white/30 [writing-mode:vertical-rl]">
          Receitas · Despesas · Saldo
        </p>
        <span className="hidden lg:block absolute left-[34%] top-[24%] w-2.5 h-2.5 rounded-full bg-[#C9A84C] fin-pulse" />
        <span className="hidden lg:block absolute left-[33.2%] top-[29%] w-11 h-11 rounded-full border border-[#C9A84C]/45" />

        <div className="relative flex-1 flex flex-col pl-11 sm:pl-16 lg:pl-24 pr-5 sm:pr-16 pt-14 lg:pt-8 pb-12 lg:pb-16">
          <Link href="/photo" className="text-[14px] text-white/45 hover:text-[#C9A84C] transition-colors self-start">‹ Menu principal</Link>
          <div className="mt-auto pt-16 fin-sobe">
            <p className="text-[13px] sm:text-[18px] font-bold tracking-[0.55em] uppercase text-[#C9A84C]">RL Photo.Video</p>
            <h1 className="font-bold uppercase text-white leading-[0.88] text-[60px] sm:text-[110px] lg:text-[150px] mt-2">
              Finanças
              <span className="block text-[#C9A84C]">Gerais</span>
            </h1>
            <div className="flex items-center gap-4 mt-5">
              <span className="hidden sm:block w-12 h-px bg-[#C9A84C]" />
              <p className="text-[13px] sm:text-[17px] tracking-[0.22em] uppercase text-white/70">
                Entra · Sai · <span className="text-[#C9A84C]">Fica</span>
              </p>
            </div>
            <p className="font-light text-white/55 text-[15px] sm:text-[17px] leading-relaxed mt-5 max-w-xl">
              Escolhe o ano para veres receitas, despesas, saldo, estratégia e crescimento.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-8">
              <Link href={`/financas-gerais/${anoAtual}`}
                className="inline-flex items-center gap-2.5 border border-[#C9A84C]/70 bg-[#C9A84C]/15 hover:bg-[#C9A84C]/30 px-7 py-3.5 text-[15px] font-semibold tracking-[0.18em] uppercase text-white transition-all shadow-[0_0_34px_-12px_rgba(201,168,76,0.7)]">
                Abrir {anoAtual}
                <span className="text-[#C9A84C]">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── ANOS ── */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 pb-20">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#C9A84C]">Anos</p>
        <h2 className="font-semibold text-white text-[28px] leading-tight mt-1 mb-5">Escolhe o ano</h2>

        <style>{CSS_CARTAO_VIRA}</style>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 auto-rows-fr">
          {ANOS.map((ano, i) => {
            const st = estado(ano)
            return (
              <CartaoVira key={ano} href={`/financas-gerais/${ano}`} foto={FOTO_ANO[ano]}
                titulo="Finanças" titulo2={String(ano)}
                sub="Receitas, despesas, saldo, estratégia e crescimento."
                nota={String(i + 1).padStart(2, '0')} notaSub={st}
                botao={`Abrir ${ano}`} destaque={ano === anoAtual}
                caixas={[{ k: 'Ano', v: String(ano) }, { k: 'Estado', v: st }]} />
            )
          })}
        </div>
      </div>
    </main>
  )
}
