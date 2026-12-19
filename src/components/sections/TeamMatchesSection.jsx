import React from 'react';
import { Shield, Swords, Users, Trophy, Flame, Crown, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function TeamMatchesSection({ onCreateTeamClick }) {
  return (
    <section
      id="times"
      className="py-20 sm:py-28 relative overflow-hidden border-t border-white/5"
    >
      {/* Ambient Glow (radial-gradient puro — zero custo de blur na GPU) */}
      <div
        className="pointer-events-none absolute -top-24 right-0 w-[420px] h-[420px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(204,255,0,0.10) 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-0 w-[380px] h-[380px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.09) 0%, transparent 70%)' }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-display font-black uppercase tracking-wider">
              <Swords className="w-3.5 h-3.5" />
              Modo Time x Time • Competição Real
            </span>

            <h2 className="font-display font-black text-3xl sm:text-5xl text-white leading-tight">
              Monte seu Time, Crie seu Escudo e{' '}
              <span className="text-neon">Desafie Rivais.</span>
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Chega de jogar sempre o mesmo racha. Reúna sua galera, personalize o escudo e a{' '}
              <strong className="text-white">[TAG] oficial</strong> do seu elenco e marque
              confrontos <strong className="text-neon">Time x Time</strong> — desafiando outros
              times cadastrados ou abrindo sua partida no Lobby de Times para receber desafios de
              outros capitães.
            </p>

            {/* 3 Feature Bullets */}
            <div className="space-y-3.5 pt-1">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-neon/15 border border-neon/35 text-neon flex items-center justify-center shrink-0 mt-0.5">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-sm sm:text-base text-white">
                    Escudo Personalizado & [TAG] no Perfil
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Escolha cores, formato, ícone e a abreviação do time exibida ao lado do nome de
                    todos os jogadores convocados.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Swords className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-sm sm:text-base text-white">
                    Desafio Direto ou Lobby de Times
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Capitães podem convidar um time adversário específico ou publicar o confronto no
                    Lobby de Times para receber solicitações de desafio.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Trophy className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-sm sm:text-base text-white">
                    Página Exclusiva do Time & Histórico
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Acompanhe o elenco confirmado, partidas disputadas e convoque novos reforços
                    com notificação instantânea.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onCreateTeamClick}
                className="px-6 py-3.5 rounded-2xl bg-neon hover:bg-neon-400 text-dark-950 font-display font-black text-sm shadow-neon transition-all inline-flex items-center gap-2"
              >
                <Shield className="w-4 h-4 stroke-[2.5]" />
                <span>Montar Meu Time Agora</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Right Visual Matchup Card */}
          <div className="lg:col-span-6">
            <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/15 bg-gradient-to-br from-dark-900 via-dark-950 to-dark-900 shadow-2xl space-y-6">
              {/* Top Status */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-display font-black uppercase">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Confronto Confirmado
                </span>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Futebol Society • 7x7
                </span>
              </div>

              {/* VS Matchup Display */}
              <div className="grid grid-cols-3 items-center gap-3 text-center py-2">
                {/* Home Team */}
                <div className="flex flex-col items-center gap-2.5">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-t-2xl rounded-b-[45%] bg-gradient-to-br from-lime-400 to-emerald-700 border-2 border-lime-300 shadow-neon flex flex-col items-center justify-center">
                    <Shield className="w-7 h-7 sm:w-8 sm:h-8 text-dark-950" />
                    <span className="text-[10px] font-display font-black text-dark-950 tracking-widest">
                      RSM
                    </span>
                  </div>
                  <div>
                    <p className="font-display font-black text-sm sm:text-base text-white leading-tight">
                      Real Sport
                    </p>
                    <span className="text-[10px] font-bold text-neon">[RSM] • Cap. Jean</span>
                  </div>
                </div>

                {/* VS Center */}
                <div className="flex flex-col items-center justify-center gap-1">
                  <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center font-display font-black text-lg">
                    VS
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    Hoje • 21:00
                  </span>
                </div>

                {/* Away Team */}
                <div className="flex flex-col items-center gap-2.5">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-t-2xl rounded-b-[45%] bg-gradient-to-br from-red-500 via-red-700 to-zinc-950 border-2 border-red-400 shadow-xl flex flex-col items-center justify-center">
                    <Flame className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
                    <span className="text-[10px] font-display font-black text-white tracking-widest">
                      FVR
                    </span>
                  </div>
                  <div>
                    <p className="font-display font-black text-sm sm:text-base text-white leading-tight">
                      Fúria Vila
                    </p>
                    <span className="text-[10px] font-bold text-red-400">[FVR] • Desafiante</span>
                  </div>
                </div>
              </div>

              {/* Roster Preview Pills */}
              <div className="p-4 rounded-2xl bg-dark-950/80 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-neon" />
                    Elenco Convocado
                  </span>
                  <span className="text-[11px] font-bold text-emerald-400">14/14 confirmados</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { tag: 'RSM', name: 'Jean C.', cap: true },
                    { tag: 'RSM', name: 'Lucas M.' },
                    { tag: 'RSM', name: 'Pedro H.' },
                    { tag: 'FVR', name: 'Rafael S.', cap: true },
                    { tag: 'FVR', name: 'Matheus K.' },
                  ].map((p) => (
                    <span
                      key={p.name}
                      className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1"
                    >
                      {p.cap && <Crown className="w-3 h-3 text-amber-400" />}
                      <span className="text-neon font-black">[{p.tag}]</span> {p.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
