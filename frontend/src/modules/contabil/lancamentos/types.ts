import type { Natureza } from '../contabilApi';

export interface PartidaForm {
  conta_id: string;
  tipo: Natureza;
  valor: string;
}
