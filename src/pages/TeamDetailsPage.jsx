import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Shield,
  Trophy,
  Flame,
  Zap,
  Crown,
  Star,
  Award,
  Users,
  UserPlus,
  Edit3,
  Calendar,
  Clock,
  MapPin,
  Check,
  X,
  Save,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ownerService } from '../services/ownerService';

const EMBLEM_ICONS = [
  { id: 'shield', label: 'Escudo', Icon: Shield },
  { id: 'trophy', label: 'Troféu', Icon: Trophy },
  { id: 'flame', label: 'Chama', Icon: Flame },
  { id: 'zap', label: 'Raio', Icon: Zap },
  { id: 'crown', label: 'Coroa', Icon: Crown },
  { id: 'star', label: 'Estrela', Icon: Star },
  { id: 'award', label: 'Medalha', Icon: Award },
];

const EMBLEM_COLORS = [
  { id: 'neon', name: 'Cyber Lime', bg: 'from-lime-400 to-emerald-700', border: 'border-lime-300', text: 'text-dark-950' },
  { id: 'gold', name: 'Ouro Real', bg: 'from-amber-300 via-yellow-500 to-amber-800', border: 'border-amber-200', text: 'text-dark-950' },
  { id: 'crimson', name: 'Rubro Negro', bg: 'from-red-500 via-red-700 to-zinc-950', border: 'border-red-400', text: 'text-white' },
  { id: 'royal', name: 'Azul Imperial', bg: 'from-cyan-400 via-blue-600 to-indigo-950', border: 'border-cyan-300', text: 'text-white' },
  { id: 'purple', name: 'Galáctico Neon', bg: 'from-fuchsia-400 via-purple-600 to-slate-950', border: 'border-fuchsia-300', text: 'text-white' },
  { id: 'emerald', name: 'Esmeralda', bg: 'from-emerald-400 via-teal-600 to-slate-950', border: 'border-emerald-300', text: 'text-white' },
];

const EMBLEM_SHAPES = [
  { id: 'shield', label: 'Escudo Clássico', radius: 'rounded-t-2xl rounded-b-[45%]' },
  { id: 'circle', label: 'Brasão Circular', radius: 'rounded-full' },
  { id: 'hex', label: 'Moderno Reto', radius: 'rounded-2xl' },
];

const SPORTS_LIST = [
  'Futebol Society',
  'Beach Tennis',
  'Futevôlei',
  'Vôlei',
  'Basquete 3x3',
  'Futsal',
];

function TeamEmblem({ emblem, size = 'lg' }) {
  const color = EMBLEM_COLORS.find((c) => c.id === emblem?.colorId) || EMBLEM_COLORS[0];
  const shape = EMBLEM_SHAPES.find((s) => s.id === emblem?.shapeId) || EMBLEM_SHAPES[0];
  const iconObj = EMBLEM_ICONS.find((i) => i.id === emblem?.iconId) || EMBLEM_ICONS[0];
  const IconComp = iconObj.Icon;

  const dims = size === 'sm' ? 'w-14 h-14' : 'w-20 h-20 sm:w-24 sm:h-24';
  const iconDims = size === 'sm' ? 'w-6 h-6' : 'w-9 h-9 sm:w-10 sm:h-10';
  const tagSize = size === 'sm' ? 'text-[10px]' : 'text-xs';

  return (
    <div
      className={`${dims} ${shape.radius} bg-gradient-to-br ${color.bg} border-2 ${color.border} shadow-2xl flex flex-col items-center justify-center relative shrink-0 select-none`}
    >
      <div className="absolute inset-1 rounded-[inherit] border border-white/25 pointer-events-none" />
      <IconComp className={`${iconDims} ${color.text} drop-shadow`} />
      {emblem?.tag && (
        <span className={`${tagSize} font-display font-black uppercase tracking-widest mt-0.5 ${color.text}`}>
          {emblem.tag}
        </span>
      )}
    </div>
  );
}

export default function TeamDetailsPage() {
  const { teamId } = useParams();
  const navigate = useNavigate();
  const { user, updateUserProfile } = useAuth();

  const [team, setTeam] = useState(null);
  const [matchesPlayed, setMatchesPlayed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Edit mode state (captain only)
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editSport, setEditSport] = useState('Futebol Society');
  const [editColorId, setEditColorId] = useState('neon');
  const [editShapeId, setEditShapeId] = useState('shield');
  const [editIconId, setEditIconId] = useState('shield');
  const [savingEdit, setSavingEdit] = useState(false);

  // Invite mode state (captain only)
  const [isInviting, setIsInviting] = useState(false);
  const [friends, setFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [selectedFriendIds, setSelectedFriendIds] = useState([]);
  const [sendingInvites, setSendingInvites] = useState(false);

  const loadTeamDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await ownerService.getTeamDetails(teamId);
      setTeam(data.team);
      setMatchesPlayed(Array.isArray(data.matchesPlayed) ? data.matchesPlayed : []);
      setEditName(data.team.name || '');
      setEditTag(data.team.emblem?.tag || '');
      setEditSport(data.team.sport || 'Futebol Society');
      setEditColorId(data.team.emblem?.colorId || 'neon');
      setEditShapeId(data.team.emblem?.shapeId || 'shield');
      setEditIconId(data.team.emblem?.iconId || 'shield');
    } catch (err) {
      setError(err.message || 'Não foi possível carregar o time.');
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    loadTeamDetails();
  }, [loadTeamDetails]);

  const loadFriendsForInvite = async () => {
    setLoadingFriends(true);
    try {
      const data = await ownerService.getFriendsData();
      setFriends(Array.isArray(data?.friends) ? data.friends : []);
    } catch {
      setFriends([]);
    } finally {
      setLoadingFriends(false);
    }
  };

  const handleOpenInvite = () => {
    setIsEditing(false);
    setIsInviting((prev) => {
      const next = !prev;
      if (next && friends.length === 0) loadFriendsForInvite();
      return next;
    });
    setSelectedFriendIds([]);
  };

  const handleOpenEdit = () => {
    setIsInviting(false);
    setIsEditing((prev) => !prev);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setSavingEdit(true);
    setFeedback('');
    setError('');
    try {
      const data = await ownerService.updateTeam(teamId, {
        name: editName.trim(),
        sport: editSport,
        emblem: {
          tag: editTag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || editName.trim().slice(0, 3).toUpperCase(),
          colorId: editColorId,
          shapeId: editShapeId,
          iconId: editIconId,
        },
      });
      setTeam(data.team);
      setIsEditing(false);
      setFeedback('Informações do time atualizadas com sucesso!');
      if (data.team?.emblem?.tag && updateUserProfile) {
        updateUserProfile({ teamTag: data.team.emblem.tag }).catch(() => {});
      }
      setTimeout(() => setFeedback(''), 3500);
    } catch (err) {
      setError(err.message || 'Erro ao editar time.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSendInvites = async () => {
    if (selectedFriendIds.length === 0) return;
    setSendingInvites(true);
    setFeedback('');
    setError('');
    try {
      const invitedMembers = friends
        .filter((f) => selectedFriendIds.includes(String(f.id || f._id)))
        .map((f) => ({
          userId: String(f.id || f._id),
          name: f.name,
          nickname: f.nickname || '',
          avatar: f.avatar || '',
          ovr: f.ovr ?? 0,
          sport: f.favoriteSport || 'Atleta',
        }));

      const data = await ownerService.inviteTeamMembers(teamId, invitedMembers);
      setTeam(data.team);
      setSelectedFriendIds([]);
      setIsInviting(false);
      setFeedback(data.message || 'Convocações enviadas com sucesso!');
      setTimeout(() => setFeedback(''), 3500);
    } catch (err) {
      setError(err.message || 'Erro ao convidar jogadores.');
    } finally {
      setSendingInvites(false);
    }
  };

  const toggleFriendSelection = (fid) => {
    setSelectedFriendIds((prev) =>
      prev.includes(fid) ? prev.filter((id) => id !== fid) : [...prev, fid]
    );
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-10 h-10 rounded-full border-2 border-neon border-t-transparent animate-spin mx-auto" />
        <p className="text-xs font-bold text-slate-400">Carregando detalhes do time...</p>
      </div>
    );
  }

  if (error && !team) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/app/times')}
          aria-label="Voltar para Times"
          className="inline-flex items-center justify-center gap-2 p-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-bold text-slate-200 transition-all"
        >
          <ArrowLeft className="w-4 h-4 text-neon" />
          <span className="hidden sm:inline">Voltar para Times</span>
        </button>
        <div className="glass-card rounded-3xl p-8 border border-red-500/30 text-center text-red-300 text-sm">
          {error}
        </div>
      </div>
    );
  }

  const isCaptain = String(team?.captainId) === String(user?._id || user?.id);
  const acceptedMembers = (team?.members || []).filter((m) => m.status !== 'pending');
  const pendingMembers = (team?.members || []).filter((m) => m.status === 'pending');
  const existingMemberIds = new Set((team?.members || []).map((m) => String(m.userId)));
  const invitableFriends = friends.filter((f) => !existingMemberIds.has(String(f.id || f._id)));

  return (
    <div className="space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/app/times')}
          aria-label="Voltar para Times"
          className="inline-flex items-center justify-center gap-2 p-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-bold text-slate-200 transition-all"
        >
          <ArrowLeft className="w-4 h-4 text-neon" />
          <span className="hidden sm:inline">Voltar para Times</span>
        </button>

        {isCaptain && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenEdit}
              className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-display font-extrabold flex items-center gap-1.5 border transition-all ${
                isEditing
                  ? 'bg-white/15 border-white/30 text-white'
                  : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
              }`}
            >
              <Edit3 className="w-4 h-4 text-neon" />
              <span>Editar Time</span>
            </button>
            <button
              type="button"
              onClick={handleOpenInvite}
              className="px-3.5 py-2.5 rounded-xl bg-neon hover:bg-neon-400 text-dark-950 text-xs sm:text-sm font-display font-extrabold shadow-neon flex items-center gap-1.5 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Convidar</span>
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {feedback}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-400/40 text-red-300 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Team Hero Card */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/15 bg-gradient-to-br from-dark-900 via-dark-950 to-dark-900">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <TeamEmblem emblem={team.emblem} size="lg" />
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {team.emblem?.tag && (
                <span className="px-2.5 py-0.5 rounded-lg bg-neon/15 border border-neon/40 text-neon text-xs font-display font-black uppercase tracking-wider">
                  [{team.emblem.tag}]
                </span>
              )}
              <span className="px-2.5 py-0.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 text-xs font-bold">
                {team.sport}
              </span>
              {isCaptain && (
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-black uppercase flex items-center gap-1">
                  <Crown className="w-3 h-3" /> Você é o Capitão
                </span>
              )}
            </div>

            <h1 className="font-display font-black text-2xl sm:text-4xl text-white">
              {team.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Capitão: <strong className="text-slate-200">{team.captainName}</strong>
            </p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-center">
            <p className="font-display font-black text-xl sm:text-2xl text-neon">
              {acceptedMembers.length}
            </p>
            <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Jogadores</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-center">
            <p className="font-display font-black text-xl sm:text-2xl text-white">
              {matchesPlayed.length}
            </p>
            <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Partidas</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-center">
            <p className="font-display font-black text-xl sm:text-2xl text-amber-300">
              {pendingMembers.length}
            </p>
            <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Convocados</p>
          </div>
        </div>
      </div>

      {/* Painel Editar Time (Apenas Criador) */}
      {isCaptain && isEditing && (
        <form
          onSubmit={handleSaveEdit}
          className="glass-card rounded-3xl p-6 border-2 border-neon/40 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-black text-lg text-white flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-neon" />
              Editar Informações do Time
            </h2>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Nome do Time</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl bg-dark-950 border border-white/15 text-sm text-white focus:border-neon focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Abreviação (TAG)</label>
              <input
                type="text"
                maxLength={4}
                value={editTag}
                onChange={(e) => setEditTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="Ex: SPFC"
                className="w-full px-4 py-2.5 rounded-xl bg-dark-950 border border-white/15 text-sm font-display font-black uppercase text-neon focus:border-neon focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Modalidade Principal</label>
            <div className="flex flex-wrap gap-2">
              {SPORTS_LIST.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setEditSport(sp)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    editSport === sp
                      ? 'bg-neon text-dark-950 border-neon'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Cor do Escudo</label>
              <div className="flex flex-wrap gap-2">
                {EMBLEM_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setEditColorId(c.id)}
                    className={`w-8 h-8 rounded-full bg-gradient-to-br ${c.bg} border-2 transition-transform ${
                      editColorId === c.id ? 'border-white scale-110' : 'border-transparent opacity-70'
                    }`}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300">Ícone do Escudo</label>
              <div className="flex flex-wrap gap-2">
                {EMBLEM_ICONS.map(({ id, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setEditIconId(id)}
                    className={`p-2 rounded-xl border transition-all ${
                      editIconId === id
                        ? 'bg-neon/20 border-neon text-neon'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-5 py-2.5 rounded-xl bg-neon hover:bg-neon-400 text-dark-950 text-xs font-display font-extrabold shadow-neon flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {savingEdit ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      )}

      {/* Painel Convidar Mais Jogadores (Apenas Criador) */}
      {isCaptain && isInviting && (
        <div className="glass-card rounded-3xl p-6 border-2 border-neon/40 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-black text-lg text-white flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-neon" />
              Convidar Amigos para o Time
            </h2>
            <button
              type="button"
              onClick={() => setIsInviting(false)}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {loadingFriends ? (
            <p className="text-xs text-slate-400 py-4 text-center">Carregando seus amigos...</p>
          ) : invitableFriends.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Todos os seus amigos já fazem parte ou já foram convocados para este time.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {invitableFriends.map((f) => {
                  const fid = String(f.id || f._id);
                  const selected = selectedFriendIds.includes(fid);
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => toggleFriendSelection(fid)}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all ${
                        selected
                          ? 'bg-neon/15 border-neon text-white'
                          : 'bg-dark-950/80 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-white/10 overflow-hidden shrink-0 flex items-center justify-center font-bold text-xs text-neon">
                          {f.avatar ? (
                            <img src={f.avatar} alt={f.name} className="w-full h-full object-cover" />
                          ) : (
                            (f.name || 'A')[0].toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{f.name}</p>
                          <p className="text-[10px] text-slate-400">OVR {f.ovr ?? 0}</p>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${
                          selected
                            ? 'bg-neon border-neon text-dark-950'
                            : 'border-white/20 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsInviting(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={selectedFriendIds.length === 0 || sendingInvites}
                  onClick={handleSendInvites}
                  className="px-5 py-2.5 rounded-xl bg-neon hover:bg-neon-400 text-dark-950 text-xs font-display font-extrabold shadow-neon flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {sendingInvites
                    ? 'Enviando...'
                    : `Enviar Convocação (${selectedFriendIds.length})`}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Jogadores do Time */}
      <div className="glass-card rounded-3xl p-6 border border-white/15 space-y-4">
        <h2 className="font-display font-black text-lg text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-neon" />
          Elenco do Time ({acceptedMembers.length})
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {acceptedMembers.map((m) => (
            <button
              key={m.userId}
              type="button"
              onClick={() => navigate(`/jogador/${m.userId}`)}
              className="p-3.5 rounded-2xl bg-dark-950/80 border border-white/10 hover:border-neon/40 flex items-center justify-between gap-3 text-left transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/10 overflow-hidden shrink-0 flex items-center justify-center font-display font-black text-sm text-neon">
                  {m.avatar ? (
                    <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                  ) : (
                    (m.name || 'A')[0].toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                    {m.isCaptain && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                    <span className="truncate">{m.name}</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {m.isCaptain ? 'Capitão' : 'Jogador'} • OVR{' '}
                    <strong className="text-neon">{m.ovr ?? 0}</strong>
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-neon transition-colors shrink-0" />
            </button>
          ))}
        </div>

        {pendingMembers.length > 0 && (
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Aguardando aceite ({pendingMembers.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {pendingMembers.map((m) => (
                <span
                  key={m.userId}
                  className="px-3 py-1.5 rounded-xl bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-semibold"
                >
                  {m.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Partidas Disputadas */}
      <div className="glass-card rounded-3xl p-6 border border-white/15 space-y-4">
        <h2 className="font-display font-black text-lg text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-neon" />
          Partidas Disputadas ({matchesPlayed.length})
        </h2>

        {matchesPlayed.length === 0 ? (
          <div className="p-6 rounded-2xl bg-dark-950/60 border border-white/5 text-center text-xs text-slate-400">
            Nenhuma partida disputada registrada ainda para este time.
          </div>
        ) : (
          <div className="space-y-2.5">
            {matchesPlayed.map((match) => (
              <button
                key={match.id}
                type="button"
                onClick={() => navigate(`/app/partida/${match.id}`)}
                className="w-full p-4 rounded-2xl bg-dark-950/80 border border-white/10 hover:border-neon/40 flex items-center justify-between gap-3 text-left transition-all group"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-display font-bold text-sm text-white truncate">
                    {match.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-neon" /> {match.arenaName}
                    </span>
                    {match.date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" /> {match.date}
                      </span>
                    )}
                    {match.time && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" /> {match.time}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-neon transition-colors shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
