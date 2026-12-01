/**
 * Faz o parse da data/horário de início de uma partida (ex.: "Hoje (19/11), 20:00",
 * "Amanhã (20/11), 19:00", "22/11/2026, 21:00", "Hoje, 20:00").
 * Se a string contiver apenas "Hoje" ou "Amanhã" sem dia/mês explícito,
 * utiliza `referenceDate` (ex.: `match.createdAt`) como data-base para evitar que
 * partidas criadas em dias anteriores pareçam ser de hoje.
 */
export function parseMatchStartDate(dateTimeStr, referenceDate = null) {
  if (!dateTimeStr) return null;
  const raw = String(dateTimeStr).trim();

  // Extrai horário HH:mm
  const timeMatch = raw.match(/(\d{1,2}):(\d{2})/);
  if (!timeMatch) return null;
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;

  const baseDate =
    referenceDate && !Number.isNaN(new Date(referenceDate).getTime())
      ? new Date(referenceDate)
      : new Date();

  // 1. Formato dd/mm/yyyy
  const fullBrMatch = raw.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (fullBrMatch) {
    const [, dd, mm, yyyy] = fullBrMatch;
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd), hours, minutes, 0, 0);
  }

  // 2. Formato ISO yyyy-mm-dd
  const isoMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, yyyy, mm, dd] = isoMatch;
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd), hours, minutes, 0, 0);
  }

  // 3. Formato dd/mm (ex.: "Hoje (19/11), 20:00" ou "Amanhã (20/11), 19:00")
  const shortBrMatch = raw.match(/(\d{2})\/(\d{2})/);
  if (shortBrMatch) {
    const [, dd, mm] = shortBrMatch;
    return new Date(baseDate.getFullYear(), Number(mm) - 1, Number(dd), hours, minutes, 0, 0);
  }

  // 4. Palavras-chave "Amanhã" ou "Hoje" ancoradas na data de criação da partida
  const lower = raw.toLowerCase();
  if (lower.includes('amanh')) {
    return new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() + 1,
      hours,
      minutes,
      0,
      0
    );
  }
  if (lower.includes('hoje')) {
    return new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate(),
      hours,
      minutes,
      0,
      0
    );
  }

  return null;
}

/**
 * Retorna true assim que já se passou pelo menos 1 hora (60 minutos)
 * após o horário de início da partida (momento em que a partida se encerra e libera a avaliação).
 */
export function isEvaluationUnlocked(match) {
  if (!match) return false;
  const startDate = parseMatchStartDate(match.date || match.time, match.createdAt);
  if (!startDate) return false;
  const unlockTimestamp = startDate.getTime() + 60 * 60 * 1000;
  return Date.now() >= unlockTimestamp;
}

/**
 * Determina a partida como encerrada assim que liberar a avaliação da partida
 * (ou se já estiver avaliada / marcada como encerrada/concluída).
 */
export function isMatchEnded(match) {
  if (!match) return false;
  const statusLower = String(match.status || '').toLowerCase();
  if (statusLower.includes('cancelad')) return false;
  if (
    Boolean(match.evaluated) ||
    isEvaluationUnlocked(match) ||
    statusLower.includes('encerrad') ||
    statusLower.includes('conclu') ||
    statusLower.includes('finaliz') ||
    statusLower.includes('jogad')
  ) {
    return true;
  }
  return false;
}

/**
 * Retorna true quando a janela de avaliação da partida já se encerrou:
 * - Quando todos os jogadores confirmados já avaliaram, OU
 * - 1 hora após o encerramento da partida (ou seja, 2 horas após o horário de início).
 */
export function isEvaluationClosed(match) {
  if (!match) return true;
  const statusLower = String(match.status || '').toLowerCase();
  if (statusLower.includes('avaliações concluídas') || Boolean(match.allPlayersEvaluated)) {
    return true;
  }

  const participants = Array.isArray(match.participants) ? match.participants : [];
  const approvedParticipants = participants.filter(
    (p) =>
      (p.requestStatus || 'approved') === 'approved' &&
      !String(p.status || '').toLowerCase().includes('aguardando host')
  );
  if (
    approvedParticipants.length > 0 &&
    approvedParticipants.every((p) => Boolean(p.evaluated))
  ) {
    return true;
  }

  const startDate = parseMatchStartDate(match.date || match.time, match.createdAt);
  if (!startDate) return false;
  const matchEndTimestamp = startDate.getTime() + 60 * 60 * 1000;
  const evaluationCloseTimestamp = matchEndTimestamp + 60 * 60 * 1000;
  return Date.now() >= evaluationCloseTimestamp;
}

/**
 * Verifica se uma partida pode aparecer no Lobby Público:
 * - Não pode estar cancelada nem encerrada
 * - Deve ser somente do dia atual (hoje) ou de 1 dia futuro (amanhã)
 */
export function isEligibleForPublicLobby(match) {
  if (!match) return false;
  const statusLower = String(match.status || '').toLowerCase();
  if (statusLower.includes('cancelad')) return false;
  if (isMatchEnded(match)) return false;

  const startDate = parseMatchStartDate(match.time || match.date, match.createdAt);
  if (!startDate) return false;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const matchDayStart = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  ).getTime();

  const dayDiff = Math.round((matchDayStart - todayStart) / (24 * 60 * 60 * 1000));
  return dayDiff === 0 || dayDiff === 1;
}

/**
 * Formata o rótulo de data/hora do lobby garantindo exibição precisa ("Hoje (DD/MM), HH:mm" ou "Amanhã (DD/MM), HH:mm").
 */
export function formatLobbyDateLabel(match) {
  const raw = match?.time || match?.date || '';
  const startDate = parseMatchStartDate(raw, match?.createdAt);
  if (!startDate) return raw;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const matchDayStart = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate()
  ).getTime();
  const dayDiff = Math.round((matchDayStart - todayStart) / (24 * 60 * 60 * 1000));

  const dd = String(startDate.getDate()).padStart(2, '0');
  const mm = String(startDate.getMonth() + 1).padStart(2, '0');
  const hh = String(startDate.getHours()).padStart(2, '0');
  const min = String(startDate.getMinutes()).padStart(2, '0');

  if (dayDiff === 0) return `Hoje (${dd}/${mm}), ${hh}:${min}`;
  if (dayDiff === 1) return `Amanhã (${dd}/${mm}), ${hh}:${min}`;
  return `${dd}/${mm}, ${hh}:${min}`;
}

/**
 * Resolve a data ISO exata (YYYY-MM-DD) a partir de qualquer string de data ("Hoje (01/12/2026)",
 * "Amanhã (02/12)", "01/12/2026", "Hoje") usando `referenceDate` (ex.: createdAt) como âncora.
 */
export function resolveClientIsoDate(dateStr = '', referenceDate = null) {
  const raw = String(dateStr || '').trim();
  const base =
    referenceDate && !Number.isNaN(new Date(referenceDate).getTime())
      ? new Date(referenceDate)
      : new Date();

  const fullBr = raw.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (fullBr) return `${fullBr[3]}-${fullBr[2]}-${fullBr[1]}`;

  const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const shortBr = raw.match(/(\d{2})\/(\d{2})/);
  if (shortBr) return `${base.getFullYear()}-${shortBr[2]}-${shortBr[1]}`;

  const target = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  if (raw.toLowerCase().includes('amanh')) {
    target.setDate(target.getDate() + 1);
  }
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formata apenas a data: mostra "Hoje (DD/MM/YYYY)" ou "Amanhã (DD/MM/YYYY)" somente se
 * corresponder ao dia atual/seguinte real; caso o dia já tenha passado (ou seja outro dia),
 * remove "Hoje"/"Amanhã" e retorna apenas "DD/MM/YYYY".
 */
export function formatDisplayDateOnly(dateStr = '', referenceDate = null) {
  if (!dateStr) return '';
  const isoDate = resolveClientIsoDate(dateStr, referenceDate);
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateStr;
  const [, yyyy, mm, dd] = m;
  const brDate = `${dd}/${mm}/${yyyy}`;

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const tmr = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrowIso = `${tmr.getFullYear()}-${String(tmr.getMonth() + 1).padStart(2, '0')}-${String(
    tmr.getDate()
  ).padStart(2, '0')}`;

  if (isoDate === todayIso) return `Hoje (${brDate})`;
  if (isoDate === tomorrowIso) return `Amanhã (${brDate})`;
  return brDate;
}

/**
 * Formata data + horário da partida removendo "Hoje"/"Amanhã" assim que o dia passa.
 */
export function formatDisplayMatchDateTime(dateTimeStr = '', referenceDate = null) {
  const raw = String(dateTimeStr || '').trim();
  if (!raw) return '';
  const hm = raw.match(/(\d{1,2}):(\d{2})/);
  const timePart = hm ? `${String(hm[1]).padStart(2, '0')}:${hm[2]}` : '';
  const datePart = formatDisplayDateOnly(raw, referenceDate);
  return timePart ? `${datePart}, ${timePart}` : datePart;
}
