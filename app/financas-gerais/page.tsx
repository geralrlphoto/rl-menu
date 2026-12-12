'use client'

// Finanças Gerais: escolha do ano, em vidro (mesmas peças do Menu Finanças)
import Link from 'next/link'
import RailCrm from '../crm/RailCrm'
import { CAPA_FINANCAS } from '../secao/[id]/menusVidro'
import '../crm/crm-vidro.css'
import '../secao/[id]/menu-vidro.css'
import './anos.css'

// Foto de cada ano (Unsplash, ligadas pelo link)
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?w=900&q=70&auto=format&fit=crop`
const ANOS: [ano: number, foto: string][] = [
  [2025, unsplash('1642043175009-5997b3a078d8')], // calculadora e papéis
  [2026, unsplash('1791288382317-235ad88a81f9')], // cartões
  [2027, unsplash('1785223929725-6b17c55eb498')], // ecrã com números
  [2028, unsplash('1790104295998-41817d771966')], // moedas
]

export default function FinancasGeraisPage() {
  const anoAtual = new Date().getFullYear()
  const estado = (a: number) => (a < anoAtual ? 'Ano fechado' : a === anoAtual ? 'Em curso' : 'Por vir')

  return (
    <main className="crm-v ft fn fa">
      <div className="fn-fundo" aria-hidden><span style={{ backgroundImage: `url(${JSON.stringify(CAPA_FINANCAS.fundo)})` }} /></div>
      <RailCrm ativo="/financas-gerais" itens={CAPA_FINANCAS.rail} />

      <div className="cv-wrap">
        <header className="cv-top">
          <div className="cv-brand">
            <span className="cv-logo">€</span>
            <div>
              <h1>Finanças Gerais</h1>
              <p>Receitas · <b>Despesas</b></p>
            </div>
          </div>
          <div className="cv-sp" />
          <Link href={`/financas-gerais/${anoAtual}`} className="cv-btn ouro">Abrir {anoAtual}</Link>
        </header>

        <section className="ft-hero">
          <h2>O que entra, o que sai e o que fica</h2>
          <p>Escolhe o ano para veres receitas, despesas, saldo, estratégia e crescimento.</p>
        </section>

        <nav className="fn-grelha" aria-label="Escolhe o ano">
          {ANOS.map(([ano, foto]) => (
            <Link key={ano} href={`/financas-gerais/${ano}`} className={`fn-cartao${ano === anoAtual ? ' on' : ''}`}>
              <span className="fn-foto" style={{ backgroundImage: `url(${JSON.stringify(foto)})` }} aria-hidden />
              <span className="fn-texto"><b>{ano}</b><small>{estado(ano)}</small></span>
              <i aria-hidden>→</i>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  )
}
