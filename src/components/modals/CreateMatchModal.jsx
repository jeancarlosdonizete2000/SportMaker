import React, { useState, useEffect } from 'react';
import { X, Plus, Calendar, Clock, Users, DollarSign, ShieldCheck, Crown, Shield, Swords, Globe } from 'lucide-react';
import { ARENAS_DATA } from '../../data/mockData';
import { ownerService } from '../../services/ownerService';

export default function CreateMatchModal({
  isOpen,
  onClose,
  onCreateMatch,
  currentUser,
  arenas = [],
}) {
  const isPro = !!currentUser?.isPro && currentUser?.proStatus === 'active';
  const availableArenas = arenas.length > 0 ? arenas : ARENAS_DATA;
  const [title, setTitle] = useState('');
  const [arenaId, setArenaId] = useState(availableArenas[0]?.id || ARENAS_DATA[0].id);
  const [time, setTime] = useState('Hoje, 20:30');
  const [totalSlots, setTotalSlots] = useState(14);
  const [pricePerPlayer, setPricePerPlayer] = useState(isPro ? 17 : 20);
  const [positionsInput, setPositionsInput] = useState('Goleiro, Fixo, Ala');

  // Time x Time vs Racha state
  const [myTeams, setMyTeams] = useState([]);
  const [publicTeams, setPublicTeams] = useState([]);
  const [matchMode, setMatchMode] = useState('racha'); // 'racha' | 'team_vs_team'
  const [homeTeamId, setHomeTeamId] = useState('');
  const [challengeType, setChallengeType] = useState('open'); // 'open' | 'direct'
  const [challengedTeamId, setChallengedTeamId] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    Promise.all([
      ownerService.getMyTeams().catch(() => ({ teams: [] })),
      ownerService.getPublicTeams().catch(() => []),
    ]).then(([myData, pubList]) => {
      if (!active) return;
      const uid = String(currentUser?._id || currentUser?.id || '');
      const mine = (Array.isArray(myData?.teams) ? myData.teams : []).filter(
        (t) => String(t.captainId) === uid
      );
      setMyTeams(mine);
      setPublicTeams(Array.isArray(pubList) ? pubList : []);
      if (mine.length > 0) {
        setHomeTeamId((prev) => prev || mine[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, currentUser?._id, currentUser?.id]);

  if (!isOpen) return null;

  const selectedArena =
    availableArenas.find((a) => String(a.id) === String(arenaId)) || availableArenas[0] || ARENAS_DATA[0];
  const challengeableTeams = publicTeams.filter((t) => String(t.id) !== String(homeTeamId));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const isTeamMatch = matchMode === 'team_vs_team' && Boolean(homeTeamId);
    const newLobby = {
      id: `lobby_${Date.now()}`,
      title: title.trim(),
      arenaId: String(selectedArena._id || selectedArena.id || ''),
      arena: `${selectedArena.name} • Quadra Principal`,
      time,
      distance: selectedArena.distance,
      totalSlots: Number(totalSlots),
      filledSlots: 1,
      pricePerPlayer: Number(pricePerPlayer),
      isProHost: isPro,
      freeBallIncluded: isPro,
      matchMode: isTeamMatch ? 'team_vs_team' : 'racha',
      homeTeamId: isTeamMatch ? homeTeamId : '',
      challengedTeamId:
        isTeamMatch && challengeType === 'direct' ? challengedTeamId : '',
      isPublicLobby: isTeamMatch ? challengeType === 'open' : true,
      host: {
        name: currentUser?.nickname
          ? `${currentUser.name} "${currentUser.nickname}"`
          : currentUser?.name || 'Atleta Verificado',
        rating: currentUser?.ovr ?? 0,
        isPro,
        avatar: currentUser?.avatar || '',
      },
      neededPositions: positionsInput
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean),
    };

    onCreateMatch(newLobby);
    setTitle('');
    setMatchMode('racha');
    setChallengeType('open');
    setChallengedTeamId('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-dark-900 border border-white/15 w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-6 max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-neon flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Organizador Autenticado:{' '}
              {currentUser?.name}
              {isPro && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-dark-950 text-[9px] font-black uppercase flex items-center gap-1">
                  <Crown className="w-3 h-3" /> Host PRO
                </span>
              )}
            </span>
            <h3 className="font-display font-black text-xl text-white mt-0.5">
              Criar Nova Partida Aberta (Lobby)
            </h3>
            <p className="text-xs text-slate-400">
              Convide amigos e abra vagas para atletas próximos completarem o seu time.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isPro && (
          <div className="p-3 rounded-2xl bg-amber-400/10 border border-amber-400/30 text-xs text-amber-200 flex items-center justify-between">
            <span>
              👑 <strong>Benefício PRO Ativo:</strong> Taxa reduzida (-15%) na criação da partida +{' '}
              <strong>Bola Oficial Grátis</strong> garantida na arena!
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {myTeams.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-dark-950/90 border border-white/10 space-y-3">
              <label className="block text-xs font-bold text-slate-300">
                Formato da Partida
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMatchMode('racha')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-display font-extrabold border flex items-center justify-center gap-1.5 transition-all ${
                    matchMode === 'racha'
                      ? 'bg-neon text-dark-950 border-neon shadow-neon'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Racha
                </button>
                <button
                  type="button"
                  onClick={() => setMatchMode('team_vs_team')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-display font-extrabold border flex items-center justify-center gap-1.5 transition-all ${
                    matchMode === 'team_vs_team'
                      ? 'bg-neon text-dark-950 border-neon shadow-neon'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  <Swords className="w-4 h-4" />
                  Time x Time
                </button>
              </div>

              {matchMode === 'team_vs_team' && (
                <div className="space-y-3 pt-2 border-t border-white/10">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Seu Time
                    </label>
                    <select
                      value={homeTeamId}
                      onChange={(e) => setHomeTeamId(e.target.value)}
                      className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-neon"
                    >
                      {myTeams.map((t) => (
                        <option key={t.id} value={t.id} className="bg-dark-900 text-white">
                          {t.emblem?.tag ? `[${t.emblem.tag}] ` : ''}
                          {t.name} ({t.sport})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setChallengeType('open')}
                      className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1.5 transition-all ${
                        challengeType === 'open'
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Pública (Lobby de Times)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChallengeType('direct')}
                      className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1.5 transition-all ${
                        challengeType === 'direct'
                          ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      Convidar Outro Time
                    </button>
                  </div>

                  {challengeType === 'direct' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Escolha o Time Adversário
                      </label>
                      {challengeableTeams.length === 0 ? (
                        <p className="text-[11px] text-amber-300 bg-amber-400/10 border border-amber-400/25 rounded-xl p-2.5">
                          Nenhum outro time cadastrado ainda. Deixe a partida como Pública para receber desafios!
                        </p>
                      ) : (
                        <select
                          value={challengedTeamId}
                          onChange={(e) => setChallengedTeamId(e.target.value)}
                          required
                          className="w-full bg-dark-900 border border-amber-400/35 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-neon"
                        >
                          <option value="" className="bg-dark-900 text-slate-400">
                            Selecione um time para desafiar...
                          </option>
                          {challengeableTeams.map((t) => (
                            <option key={t.id} value={t.id} className="bg-dark-900 text-white">
                              {t.emblem?.tag ? `[${t.emblem.tag}] ` : ''}
                              {t.name} • Cap. {t.captainName}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Título da Partida / Nível
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Society Quinta Nível Intermediário"
              className="w-full bg-dark-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Escolha a Arena
              </label>
              <select
                value={arenaId}
                onChange={(e) => setArenaId(e.target.value)}
                className="w-full bg-dark-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-neon"
              >
                {availableArenas.map((arena) => (
                  <option key={arena.id} value={arena.id} className="bg-dark-900 text-white">
                    {arena.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Data & Horário
              </label>
              <div className="flex items-center gap-2 bg-dark-950 border border-white/10 rounded-xl px-3.5 py-2.5">
                <Clock className="w-4 h-4 text-neon shrink-0" />
                <input
                  type="text"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full bg-transparent text-sm text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Total de Jogadores
              </label>
              <div className="flex items-center gap-2 bg-dark-950 border border-white/10 rounded-xl px-3.5 py-2.5">
                <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={totalSlots}
                  onChange={(e) => setTotalSlots(e.target.value)}
                  className="w-full bg-transparent text-sm text-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Valor por Atleta (R$)
              </label>
              <div className="flex items-center gap-2 bg-dark-950 border border-white/10 rounded-xl px-3.5 py-2.5">
                <DollarSign className="w-4 h-4 text-neon shrink-0" />
                <input
                  type="number"
                  min={0}
                  value={pricePerPlayer}
                  onChange={(e) => setPricePerPlayer(e.target.value)}
                  className="w-full bg-transparent text-sm text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Posições Procuradas (separadas por vírgula)
            </label>
            <input
              type="text"
              value={positionsInput}
              onChange={(e) => setPositionsInput(e.target.value)}
              placeholder="Goleiro, Zagueiro, Atacante"
              className="w-full bg-dark-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-neon"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-neon hover:bg-neon-400 text-dark-950 font-display font-extrabold text-xs sm:text-sm shadow-neon flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Publicar Partida
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

