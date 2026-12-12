import AccountManagerClient from './AccountManagerClient'

/* ============================================================
   /account-manager
   Ponto de situação de todos os projetos da RL.
   Os números são calculados pela app; a análise, as prioridades e as
   respostas às ordens são escritas pela conversa ACCOUNT MANAGER no
   Claude Code (sem API paga).
   ============================================================ */

export const metadata = { title: 'Account Manager · RL' }

export default function AccountManagerPage() {
  return <AccountManagerClient />
}
