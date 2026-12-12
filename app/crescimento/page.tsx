import type { Metadata } from 'next'
import FunilCrescimento from './FunilCrescimento'

export const metadata: Metadata = { title: 'Funil de Crescimento · RL PHOTO.VIDEO' }

/* Estratégia de crescimento da RL (funil em gravata-borboleta):
   da atração do casal até ele nos recomendar a outros casais. */
export default function CrescimentoPage() {
  return <FunilCrescimento />
}
