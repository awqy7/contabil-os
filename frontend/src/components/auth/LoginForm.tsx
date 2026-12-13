import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Landmark,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui';

const DEMO_EMAIL = 'admin@erp.com';
const DEMO_SENHA = 'admin123';

export function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login({ username, password });
      navigate('/dashboard');
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          'Não foi possível entrar. Verifique o e-mail e a senha informados.'
      );
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setUsername(DEMO_EMAIL);
    setPassword(DEMO_SENHA);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      <div className="flex min-h-screen flex-col bg-white">
        <header className="flex items-center justify-between px-5 py-6 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-600/20">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[15px] font-semibold tracking-tight text-slate-900">
                ERP Open
              </p>
              <p className="text-[11px] text-slate-400">Contabilidade &amp; Gestão</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Ambiente seguro
          </span>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-[400px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
              Plataforma contábil e de gestão
            </span>

            <h1 className="mt-5 text-[28px] font-semibold leading-tight tracking-tight text-slate-900">
              Bem-vindo de volta
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Entre para acompanhar lançamentos, balanço e resultado da sua empresa.
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="leading-snug">{error}</p>
                </div>
              )}

              <div>
                <label
                  htmlFor="username"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="username"
                    type="email"
                    required
                    autoComplete="email"
                    autoFocus
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 transition focus:border-indigo-300 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                    placeholder="voce@empresa.com"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Senha
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Sessão protegida por JWT
                  </span>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 transition focus:border-indigo-300 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                    placeholder="Sua senha"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                loading={loading}
                leftIcon={<LogIn className="h-4 w-4" />}
                className="w-full shadow-lg shadow-indigo-600/20"
              >
                {loading ? 'Entrando...' : 'Entrar no sistema'}
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-700">
                  Ambiente de demonstração
                </p>
                <p className="truncate text-[11px] text-slate-500 tabular-nums">
                  {DEMO_EMAIL} · {DEMO_SENHA}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={fillDemo}>
                Preencher
              </Button>
            </div>

            <div className="mt-5 flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Acesso restrito a usuários autorizados. Todas as ações são registradas.
            </div>
          </div>
        </main>

        <footer className="px-5 py-6 text-[11px] text-slate-400 sm:px-8">
          © {new Date().getFullYear()} ERP Open · Contabilidade &amp; Gestão
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-center">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />

        <div className="relative mx-auto w-full max-w-[480px] px-10 py-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-indigo-400">
            Contabilidade em tempo real
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-white">
            Partidas dobradas, visão simples e decisões melhores.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Registre lançamentos com validação imediata e acompanhe balanço, DRE e
            razão sem planilhas paralelas.
          </p>

          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-slate-950/60 backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Lançamento #1042
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-200">
                  Venda de mercadorias à vista
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Balanceado
              </span>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-emerald-400/10 text-[10px] font-bold text-emerald-300">
                    D
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-200">Caixa</p>
                    <p className="text-[10px] text-slate-500 tabular-nums">1.1.01</p>
                  </div>
                </div>
                <p className="shrink-0 text-xs font-semibold text-slate-200 tabular-nums">
                  R$ 12.500,00
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-indigo-400/10 text-[10px] font-bold text-indigo-300">
                    C
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-200">
                      Receita de Vendas
                    </p>
                    <p className="text-[10px] text-slate-500 tabular-nums">4.1.01</p>
                  </div>
                </div>
                <p className="shrink-0 text-xs font-semibold text-slate-200 tabular-nums">
                  R$ 12.500,00
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] font-medium uppercase tracking-wide text-slate-500">
              <span>Débitos = Créditos</span>
              <span className="text-emerald-300 tabular-nums">Diferença R$ 0,00</span>
            </div>
          </div>

          <ul className="mt-8 space-y-3">
            {[
              'Lançamentos com partidas dobradas e presets contábeis',
              'Balanço patrimonial e DRE gerados em tempo real',
              'Plano de contas, razão e drill-down por conta',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
