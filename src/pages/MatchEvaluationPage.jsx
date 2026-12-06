import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Trophy,
  Flame,
  Shield,
  Award,
  Sparkles,
  CheckCircle2,
  Crown,
  Zap,
  Sliders,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MONGO_CONFIG } from '../services/mongoClient';
import { ownerService } from '../services/ownerService';
import { clientCache } from '../utils/clientCache';
import { isEvaluationClosed } from '../utils/matchTimeUtils';

const ARENA_TIERS = [
  {
    stars: 5,
    title: 'Padrão Série A',
    subtitle: 'Estrutura impecável, gramado/areia top e vestiário VIP!',
    badge: '5 Estrelas • Elite',
    color: 'border-amber-400 bg-amber-400/15 text-amber-300',
  },
  {
    stars: 4,
    title: 'Arena Top',
    subtitle: 'Muito boa de jogar, iluminação e piso excelentes.',
    badge: '4 Estrelas • Muito Boa',
    color: 'border-emerald-400 bg-emerald-400/15 text-emerald-300',
  },
  {
    stars: 3,
    title: 'Dá pro Gasto',
    subtitle: 'Cumpre o papel, mas tem pontos que podem melhorar.',
    badge: '3 Estrelas • Regular',
    color: 'border-sky-400 bg-sky-400/15 text-sky-300',
  },
  {
    stars: 2,
    title: 'Campo Pesado',
    subtitle: 'Piso desgastado ou estrutura básica abaixo do esperado.',
    badge: '2 Estrelas • Abaixo',
    color: 'border-orange-400 bg-orange-400/15 text-orange-300',
  },
  {
    stars: 1,
    title: 'Terrão',
    subtitle: 'Precisa de reforma urgente no piso e na estrutura.',
    badge: '1 Estrela • Crítico',
    color: 'border-red-400 bg-red-400/15 text-red-300',
  },
];

const PLAYER_BADGES = [
  { id: 'artilheiro', label: 'Artilheiro', icon: Flame },
  { id: 'paredao', label: 'Paredão', icon: Shield },
  { id: 'garcom', label: 'Garçom', icon: Zap },
  { id: 'fairplay', label: 'Fair Play', icon: Award },
];

const PLAYER_STAT_ATTRIBUTES = [
  { key: 'ritmo', code: 'RIT', label: 'Ritmo & Velocidade' },
  { key: 'finalizacao', code: 'FIN', label: 'Finalização' },
  { key: 'passe', code: 'PAS', label: 'Passe & Visão' },
  { key: 'defesa', code: 'DEF', label: 'Defesa & Marcação' },
  { key: 'fisico', code: 'FIS', label: 'Físico & Fôlego' },
  { key: 'fairPlay', code: 'FPL', label: 'Fair Play & Respeito' },
];

function createInitialStats(defaultVal = 8.5) {
  return {
    ritmo: defaultVal,
    finalizacao: defaultVal,
    passe: defaultVal,
    defesa: defaultVal,
    fisico: defaultVal,
    fairPlay: defaultVal,
  };
}

function getScoreTheme(score) {
  if (score >= 9) {
    return {
      text: 'text-amber-300',
      badge: 'bg-amber-400/20 text-amber-300 border-amber-400/50',
      bar: 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500',
      label: 'Craque / Dourado',
    };
  }
  if (score >= 7) {
    return {
      text: 'text-emerald-300',
      badge: 'bg-emerald-400/20 text-emerald-300 border-emerald-400/50',
      bar: 'bg-gradient-to-r from-sky-400 via-emerald-400 to-neon',
      label: 'Muito Bem',
    };
  }
  if (score >= 4.5) {
    return {
      text: 'text-sky-300',
      badge: 'bg-sky-400/20 text-sky-300 border-sky-400/50',
      bar: 'bg-gradient-to-r from-orange-400 via-sky-400 to-blue-500',
      label: 'Regular',
    };
  }
  if (score >= 2.5) {
    return {
      text: 'text-orange-300',
      badge: 'bg-orange-400/20 text-orange-300 border-orange-400/50',
      bar: 'bg-gradient-to-r from-red-500 to-orange-400',
      label: 'Abaixo',
    };
  }
  return {
    text: 'text-red-400',
    badge: 'bg-red-500/20 text-red-300 border-red-500/50',
    bar: 'bg-gradient-to-r from-red-600 to-rose-500',
    label: 'Crítico',
  };
}

export default function MatchEvaluationPage({ myMatches = [], onEvaluationComplete }) {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const match =
    myMatches.find((m) => String(m.id) === String(matchId)) || myMatches[0];

  const [arenaStars, setArenaStars] = useState(5);
  const [arenaComment, setArenaComment] = useState('');
  const [mvpPlayerId, setMvpPlayerId] = useState(null);

  // Notas de 0 a 10, estatísticas individuais e emblemas por jogador
  const [playerEvaluations, setPlayerEvaluations] = useState([]);

  useEffect(() => {
    const myId = String(user?._id || user?.id || '');
    const rawParticipants = match?.participants || [];
    const others = rawParticipants.filter(
      (p) => String(p.userId || p.id || '') !== myId
    );
    const baseList = others.length > 0 ? others : rawParticipants;

    const participants = baseList.map((p) => ({
      id: p.userId || p.id,
      name: p.name,
      avatar: p.avatar || '',
      sport: p.role || 'Atleta da Partida',
      ovr: p.ovr ?? 0,
      score: 8.5,
      evalMode: 'average', // 'average' | 'single_stat'
      activeStatIdx: 0,
      stats: createInitialStats(8.5),
      badges: ['Fair Play'],
    }));

    if (participants.length > 0) {
      setPlayerEvaluations(participants);
      setMvpPlayerId(participants[0].id);
    } else {
      ownerService
        .getFriendsData()
        .then((data) => {
          const friendsList = (data.friends || []).map((f) => ({
            id: f.id,
            name: f.name,
            avatar: f.avatar,
            sport: f.sport || 'Atleta',
            ovr: f.ovr || 88,
            score: 8.5,
            evalMode: 'average',
            activeStatIdx: 0,
            stats: createInitialStats(8.5),
            badges: ['Fair Play'],
          }));
          setPlayerEvaluations(friendsList);
          if (friendsList.length > 0) setMvpPlayerId(friendsList[0].id);
        })
        .catch(() => {});
    }
  }, [match, user?._id, user?.id]);

  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  const selectedTier =
    ARENA_TIERS.find((t) => t.stars === arenaStars) || ARENA_TIERS[0];

  const syncMvpFromList = (updated) => {
    const highest = updated.reduce(
      (best, curr) => (curr.score > best.score ? curr : best),
      updated[0]
    );
    if (highest) {
      setMvpPlayerId(highest.id);
    }
    return updated;
  };

  // Modo Média: aplica a mesma nota para todas as 6 estatísticas do jogador
  const handleScoreChange = (playerId, newScore) => {
    const parsed = Number(newScore);
    setPlayerEvaluations((prev) =>
      syncMvpFromList(
        prev.map((p) =>
          p.id === playerId
            ? {
                ...p,
                score: parsed,
                stats: createInitialStats(parsed),
              }
            : p
        )
      )
    );
  };

  // Alterna entre "Média p/ Todas" e "Uma Estatística por Vez"
  const handleToggleEvalMode = (playerId, mode) => {
    setPlayerEvaluations((prev) =>
      prev.map((p) => (p.id === playerId ? { ...p, evalMode: mode } : p))
    );
  };

  const handleSelectActiveStat = (playerId, idx) => {
    setPlayerEvaluations((prev) =>
      prev.map((p) =>
        p.id === playerId
          ? {
              ...p,
              activeStatIdx:
                (idx + PLAYER_STAT_ATTRIBUTES.length) % PLAYER_STAT_ATTRIBUTES.length,
            }
          : p
      )
    );
  };

  // Modo Uma Estatística por Vez: altera apenas o atributo ativo e recalcula a média
  const handleSingleStatChange = (playerId, statKey, newVal) => {
    const parsed = Number(newVal);
    setPlayerEvaluations((prev) =>
      syncMvpFromList(
        prev.map((p) => {
          if (p.id !== playerId) return p;
          const nextStats = { ...(p.stats || createInitialStats(p.score)), [statKey]: parsed };
          const avg =
            PLAYER_STAT_ATTRIBUTES.reduce((sum, attr) => sum + Number(nextStats[attr.key] ?? 0), 0) /
            PLAYER_STAT_ATTRIBUTES.length;
          return {
            ...p,
            stats: nextStats,
            score: Number(avg.toFixed(1)),
          };
        })
      )
    );
  };

  const handleToggleBadge = (playerId, badgeLabel) => {
    setPlayerEvaluations((prev) =>
      prev.map((p) => {
        if (p.id !== playerId) return p;
        const exists = p.badges.includes(badgeLabel);
        return {
          ...p,
          badges: exists
            ? p.badges.filter((b) => b !== badgeLabel)
            : [...p.badges, badgeLabel],
        };
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const token = localStorage.getItem('sportmaker_token');
      const response = await fetch(`${MONGO_CONFIG.restApiUrl}/evaluations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          matchId: match?.id,
          arenaId: match?.arenaId,
          arenaName: match?.arena,
          arenaStars,
          arenaTierLabel: selectedTier.title,
          arenaComment,
          mvpPlayerId,
          playerRatings: playerEvaluations,
        }),
      });
      const data = await response.json().catch(() => ({}));
      clientCache.invalidate('public_arenas', { userScoped: false });
      clientCache.invalidate('my_matches', { userScoped: true });
      clientCache.invalidate('friends_data', { userScoped: true });

      if (onEvaluationComplete && match?.id) {
        const mvpObj =
          playerEvaluations.find((p) => p.id === mvpPlayerId) || playerEvaluations[0];
        onEvaluationComplete(match.id, {
          arenaStars,
          arenaTierLabel: selectedTier.title,
          arenaComment,
          mvpPlayerId,
          mvpPlayerName: mvpObj?.name || '',
          mvpPlayerAvatar: mvpObj?.avatar || '',
          mvpScore: mvpObj?.score ?? 9.5,
          playerRatings: playerEvaluations,
          updatedArena: data.updatedArena,
          updatedUser: data.updatedUser,
        });
      }

      setSubmittedResult({
        arenaStars,
        arenaTier: selectedTier.title,
        mvpName:
          playerEvaluations.find((p) => p.id === mvpPlayerId)?.name ||
          'Craque da Partida',
        updatedArena: data.updatedArena,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (match && !match.evaluated && isEvaluationClosed(match) && !submittedResult) {
    return (
      <div className="max-w-xl mx-auto py-10">
        <div className="glass-card rounded-3xl p-8 border border-white/15 text-center space-y-4">
          <h2 className="font-display font-black text-2xl text-white">
            Avaliação da Partida Encerrada
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            O prazo de 1 hora após o encerramento da partida expirou ou todos os jogadores participantes já enviaram suas avaliações.
          </p>
          <button
            type="button"
            onClick={() => navigate('/app/minhas-partidas')}
            className="px-5 py-2.5 rounded-xl bg-neon text-dark-950 font-display font-extrabold text-xs"
          >
            Voltar para Minhas Partidas
          </button>
        </div>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="max-w-2xl mx-auto py-10">
        <div className="glass-card rounded-3xl p-8 border border-emerald-400/40 text-center space-y-6 animate-fade-in">
          <div className="w-20 h-20 rounded-3xl bg-emerald-400/20 border border-emerald-400 text-emerald-400 mx-auto flex items-center justify-center animate-bounce">
            <Trophy className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-neon/15 text-neon text-xs font-black uppercase tracking-wider">
              Avaliação Computada no Perfil
            </span>
            <h2 className="font-display font-black text-3xl text-white">
              Notas & Craque Registrados!
            </h2>
            <p className="text-sm text-slate-300">
              A nota da arena (<strong>{submittedResult.arenaStars}★ • {submittedResult.arenaTier}</strong>) e as notas de 0 a 10 dos jogadores foram computadas aos respectivos perfis.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            <div className="p-4 rounded-2xl bg-dark-950 border border-white/10">
              <span className="text-[11px] text-slate-400 block">Perfil da Arena</span>
              <p className="text-sm font-bold text-amber-400 mt-0.5">
                {match?.arena} • {submittedResult.arenaStars} Estrelas
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-dark-950 border border-white/10">
              <span className="text-[11px] text-slate-400 block">Craque Eleito (MVP)</span>
              <p className="text-sm font-bold text-neon mt-0.5">
                👑 {submittedResult.mvpName}
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate('/app/minhas-partidas')}
            className="px-7 py-3.5 rounded-xl bg-neon hover:bg-neon-400 text-dark-950 font-display font-black text-sm transition-all"
          >
            Voltar para Minhas Partidas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Top Back */}
      <button
        onClick={() => navigate('/app/minhas-partidas')}
        aria-label="Voltar para Minhas Partidas"
        className="inline-flex items-center justify-center gap-2 p-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-all"
      >
        <ArrowLeft className="w-4 h-4 text-neon" />
        <span className="hidden sm:inline">Voltar para Minhas Partidas</span>
      </button>

      {/* Header */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-amber-400/30 bg-gradient-to-br from-amber-500/10 via-dark-900 to-dark-950 space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Sparkles className="w-4 h-4" /> Pós-Jogo Oficial Sport Maker
        </span>
        <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
          Avalie Como Foi Sua Partida
        </h1>
        <p className="text-xs sm:text-sm text-slate-300">
          Partida: <strong className="text-white">{match?.title || 'Partida Oficial'}</strong> •{' '}
          <span className="text-neon">{match?.arena}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* SECTION 1: SOBRE A ARENA */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/15 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                1. Sobre a Arena
              </span>
              <h2 className="font-display font-black text-xl sm:text-2xl text-white">
                Qual foi o nível da quadra e estrutura?
              </h2>
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  onClick={() => setArenaStars(s)}
                  className={`w-7 h-7 cursor-pointer transition-transform duration-200 hover:scale-125 ${
                    s <= arenaStars
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {ARENA_TIERS.map((tier) => {
              const active = arenaStars === tier.stars;
              return (
                <button
                  key={tier.stars}
                  type="button"
                  onClick={() => setArenaStars(tier.stars)}
                  className={`p-4 rounded-2xl border text-left transition-all duration-300 flex flex-col justify-between space-y-2 ${
                    active
                      ? `${tier.color} scale-[1.03] shadow-xl`
                      : 'bg-dark-950/80 border-white/10 text-slate-300 hover:border-white/30 hover:-translate-y-1'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-black text-lg">
                      {tier.stars}★
                    </span>
                    {active && <CheckCircle2 className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="font-display font-bold text-sm text-white">
                      {tier.title}
                    </p>
                    <p className="text-[11px] opacity-80 leading-snug mt-1">
                      {tier.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={arenaComment}
            onChange={(e) => setArenaComment(e.target.value)}
            placeholder="Deixe um comentário opcional sobre o gramado/areia, iluminação ou atendimento..."
            className="w-full bg-dark-950 border border-white/10 rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* SECTION 2: VOTE NO CRAQUE DA PARTIDA & NOTA 0 A 10 */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/15 space-y-6">
          <div className="border-b border-white/10 pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-neon flex items-center gap-1.5">
              <Crown className="w-4 h-4" /> 2. Vote no Craque da Partida & Avalie os Jogadores
            </span>
            <h2 className="font-display font-black text-xl sm:text-2xl text-white mt-0.5">
              Distribua Títulos (Artilheiro, Paredão) e Notas de 0 a 10
            </h2>
          </div>

          {playerEvaluations.length === 0 ? (
            <div className="p-6 rounded-2xl bg-dark-950 border border-white/10 text-center text-xs text-slate-400">
              Nenhum outro jogador vinculado a esta partida para avaliar individualmente. Você pode enviar sua avaliação da estrutura da Arena abaixo!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {playerEvaluations.map((player) => {
              const isMvp = mvpPlayerId === player.id;
              return (
                <div
                  key={player.id}
                  className={`p-5 rounded-3xl border transition-all duration-300 space-y-4 ${
                    isMvp
                      ? 'bg-amber-400/10 border-amber-400 shadow-xl'
                      : 'bg-dark-950/90 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {player.avatar ? (
                        <img
                          src={player.avatar}
                          alt={player.name}
                          className={`w-12 h-12 rounded-full object-cover border-2 ${
                            isMvp ? 'border-amber-400' : 'border-neon'
                          }`}
                        />
                      ) : (
                        <div
                          className={`w-12 h-12 rounded-full bg-dark-900 flex items-center justify-center font-display font-black text-xs text-neon border-2 shrink-0 ${
                            isMvp ? 'border-amber-400' : 'border-neon'
                          }`}
                        >
                          {(player.name || 'AT')
                            .split(' ')
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="font-display font-bold text-base text-white">
                          {player.name}
                        </p>
                        <span className="text-[11px] text-slate-400">
                          {player.sport} • OVR Atual:{' '}
                          <strong className="text-neon">
                            {player.ovr > 0 ? player.ovr : '—'}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMvpPlayerId(player.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 transition-all ${
                        isMvp
                          ? 'bg-amber-400 text-dark-950 scale-105'
                          : 'bg-white/5 text-slate-300 hover:bg-amber-400/20 hover:text-amber-300'
                      }`}
                    >
                      <Crown className="w-3.5 h-3.5" />
                      {isMvp ? 'Craque (MVP)' : 'Votar Craque'}
                    </button>
                  </div>

                  {/* Badges: Artilheiro, Paredão, Garçom, Fair Play */}
                  <div className="flex flex-wrap gap-1.5">
                    {PLAYER_BADGES.map((b) => {
                      const Icon = b.icon;
                      const selected = player.badges.includes(b.label);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => handleToggleBadge(player.id, b.label)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 transition-all ${
                            selected
                              ? 'bg-neon text-dark-950 border-neon'
                              : 'bg-white/5 text-slate-300 border-white/10 hover:border-white/25'
                          }`}
                        >
                          <Icon className="w-3 h-3" />
                          {b.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Nota de 0 a 10: Média p/ Todas OU Uma Estatística por Vez */}
                  {(() => {
                    const isDetailed = player.evalMode === 'single_stat';
                    const activeIdx = player.activeStatIdx || 0;
                    const activeAttr =
                      PLAYER_STAT_ATTRIBUTES[activeIdx] || PLAYER_STAT_ATTRIBUTES[0];
                    const currentStatVal = Number(
                      player.stats?.[activeAttr.key] ?? player.score
                    );
                    const displayVal = isDetailed ? currentStatVal : player.score;
                    const theme = getScoreTheme(displayVal);
                    const pct = Math.min(100, Math.max(0, (displayVal / 10) * 100));
                    const overallTheme = getScoreTheme(player.score);

                    return (
                      <div className="space-y-3 pt-3 border-t border-white/10">
                        {/* Mode Switcher */}
                        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-dark-900 border border-white/10">
                          <button
                            type="button"
                            onClick={() => handleToggleEvalMode(player.id, 'average')}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 ${
                              !isDetailed
                                ? 'bg-neon text-dark-950 font-extrabold shadow-neon'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <Sparkles className="w-3 h-3" />
                            Mesma Nota p/ Todas
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleEvalMode(player.id, 'single_stat')}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1 ${
                              isDetailed
                                ? 'bg-neon text-dark-950 font-extrabold shadow-neon'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <Sliders className="w-3 h-3" />
                            1 Estatística por Vez
                          </button>
                        </div>

                        {/* Navegador de Estatísticas (Apenas no modo 1 por vez) */}
                        {isDetailed && (
                          <div className="space-y-2">
                            <div className="grid grid-cols-6 gap-1">
                              {PLAYER_STAT_ATTRIBUTES.map((attr, idx) => {
                                const val = Number(player.stats?.[attr.key] ?? player.score);
                                const isCurrent = idx === activeIdx;
                                return (
                                  <button
                                    key={attr.key}
                                    type="button"
                                    onClick={() => handleSelectActiveStat(player.id, idx)}
                                    className={`py-1.5 px-1 rounded-lg border text-center transition-all ${
                                      isCurrent
                                        ? 'bg-neon/20 border-neon text-neon'
                                        : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                                    }`}
                                  >
                                    <span className="block text-[9px] font-black uppercase">
                                      {attr.code}
                                    </span>
                                    <span className="block text-[11px] font-display font-black">
                                      {val.toFixed(1)}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center justify-between bg-dark-900/90 border border-white/10 rounded-xl px-2.5 py-1.5">
                              <button
                                type="button"
                                onClick={() => handleSelectActiveStat(player.id, activeIdx - 1)}
                                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                                aria-label="Estatística anterior"
                              >
                                <ChevronLeft className="w-4 h-4 text-neon" />
                              </button>
                              <span className="text-xs font-display font-extrabold text-white">
                                {activeIdx + 1}/6 • {activeAttr.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleSelectActiveStat(player.id, activeIdx + 1)}
                                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                                aria-label="Próxima estatística"
                              >
                                <ChevronRight className="w-4 h-4 text-neon" />
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-semibold">
                            {isDetailed
                              ? `Nota de ${activeAttr.code} (0 a 10):`
                              : 'Média p/ todas as estatísticas:'}
                          </span>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all duration-300 ${theme.badge}`}
                            >
                              {theme.label}
                            </span>
                            <span
                              className={`font-display font-black text-xl transition-colors duration-300 ${theme.text}`}
                            >
                              {displayVal.toFixed(1)}
                            </span>
                          </div>
                        </div>

                        <div className="relative h-3.5 rounded-full bg-dark-900 border border-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ease-out ${theme.bar}`}
                            style={{ width: `${pct}%` }}
                          />
                          <input
                            type="range"
                            min="0"
                            max="10"
                            step="0.5"
                            value={displayVal}
                            onChange={(e) =>
                              isDetailed
                                ? handleSingleStatChange(
                                    player.id,
                                    activeAttr.key,
                                    e.target.value
                                  )
                                : handleScoreChange(player.id, e.target.value)
                            }
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>

                        {isDetailed && (
                          <div className="flex items-center justify-between text-[11px] pt-1 text-slate-400">
                            <span>Média calculada da partida:</span>
                            <strong className={`font-display font-black text-sm ${overallTheme.text}`}>
                              {player.score.toFixed(1)}
                            </strong>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-dark-950 font-display font-black text-sm sm:text-base transition-all flex items-center gap-2"
          >
            <Trophy className="w-5 h-5" />
            {submitting
              ? 'Computando Notas...'
              : 'Enviar Avaliação & Atualizar Perfis'}
          </button>
        </div>
      </form>
    </div>
  );
}

