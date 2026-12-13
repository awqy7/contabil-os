import type { ComponentType } from 'react';
import {
  BookOpen,
  DollarSign,
  FileText,
  LayoutDashboard,
  Package,
  PlusCircle,
  Scale,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
  permissions: string[];
  shortcut?: string;
  hint?: string;
  /** Itens já cobertos por outra entrada da command palette. */
  hideInPalette?: boolean;
}

/** Seção principal: contabilidade. */
export const contabilNav: NavItem[] = [
  {
    label: 'Dashboard Patrimonial',
    path: '/contabil/dashboard',
    icon: LayoutDashboard,
    permissions: ['contabil:read'],
    hint: 'Visão consolidada do patrimônio',
  },
  {
    label: 'Novo Lançamento',
    path: '/contabil/lancamentos',
    icon: PlusCircle,
    permissions: ['contabil:read'],
    shortcut: 'N',
    hideInPalette: true,
  },
  {
    label: 'Extrato / Livro Razão',
    path: '/contabil/razao',
    icon: BookOpen,
    permissions: ['contabil:read'],
    hint: 'Movimentações por conta',
  },
  {
    label: 'Balanço Patrimonial',
    path: '/contabil/balanco',
    icon: Scale,
    permissions: ['contabil:read'],
    hint: 'Ativo x Passivo + PL',
  },
  {
    label: 'DRE (Resultado)',
    path: '/contabil/dre',
    icon: TrendingUp,
    permissions: ['contabil:read'],
    hint: 'Receitas, custos e despesas',
  },
  {
    label: 'Plano de Contas',
    path: '/contabil/plano-contas',
    icon: FileText,
    permissions: ['contabil:read'],
    hint: 'Estrutura contábil e saldos',
  },
];

/** Módulos ERP auxiliares, recolhidos no rodapé da sidebar. */
export const auxiliaryNav: NavItem[] = [
  {
    label: 'Visão Geral',
    path: '/dashboard',
    icon: LayoutDashboard,
    permissions: ['dashboard:read'],
    hint: 'Visão geral do ERP',
  },
  {
    label: 'Compras',
    path: '/compras',
    icon: ShoppingCart,
    permissions: ['compras:read'],
    hint: 'Pedidos e cotações',
  },
  {
    label: 'Financeiro',
    path: '/financeiro',
    icon: DollarSign,
    permissions: ['financeiro:read'],
    hint: 'Contas a pagar e receber',
  },
  {
    label: 'Materiais',
    path: '/materiais',
    icon: Package,
    permissions: ['materiais:read'],
    hint: 'Materiais e estoque',
  },
  {
    label: 'Vendas',
    path: '/vendas',
    icon: ShoppingBag,
    permissions: ['vendas:read'],
    hint: 'Pedidos de venda',
  },
  {
    label: 'Usuários',
    path: '/users',
    icon: Users,
    permissions: ['users:read'],
    hint: 'Usuários e acessos',
  },
  {
    label: 'Relatórios',
    path: '/reports',
    icon: FileText,
    permissions: ['reports:read'],
    hideInPalette: true,
  },
  {
    label: 'Dev Tools',
    path: '/dev/integration',
    icon: Wrench,
    permissions: ['admin:read'],
    hint: 'Integrações e ambiente',
  },
];
