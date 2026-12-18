import React, { useState, useRef, useCallback, useEffect } from 'react';
import { User } from 'lucide-react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react';

function extractShortPosition(role = '') {
  const r = role.toLowerCase();
  if (r.includes('goleiro') || r.includes('gk')) return 'GOL';
  if (r.includes('zagueiro') || r.includes('fixo') || r.includes('def')) return 'ZAG';
  if (r.includes('meia') || r.includes('armador')) return 'MEI';
  if (r.includes('ala') || r.includes('ponta')) return 'ALA';
  if (r.includes('beach') || r.includes('bt')) return 'BT';
  if (r.includes('volei') || r.includes('vôlei')) return 'VOL';
  if (r.includes('futevolei') || r.includes('futevôlei')) return 'FTV';
  return 'ATA';
}

const SAPPHIRE_SNOWFLAKES_BACK = [
  { id: 'sb1', left: 12, size: 2.5, dur: 6.2, delay: -0.8, drift: 10, blur: 0.6, alpha: 0.55 },
  { id: 'sb2', left: 22, size: 3.0, dur: 7.1, delay: -3.4, drift: -12, blur: 0.8, alpha: 0.5 },
  { id: 'sb3', left: 33, size: 2.2, dur: 5.8, delay: -1.9, drift: 9, blur: 0.5, alpha: 0.5 },
  { id: 'sb4', left: 44, size: 3.2, dur: 6.8, delay: -4.7, drift: -10, blur: 0.8, alpha: 0.55 },
  { id: 'sb5', left: 55, size: 2.4, dur: 6.0, delay: -2.5, drift: 11, blur: 0.6, alpha: 0.48 },
  { id: 'sb6', left: 66, size: 2.8, dur: 7.4, delay: -5.2, drift: -9, blur: 0.7, alpha: 0.52 },
  { id: 'sb7', left: 76, size: 2.2, dur: 5.9, delay: -1.1, drift: 10, blur: 0.5, alpha: 0.5 },
  { id: 'sb8', left: 86, size: 3.0, dur: 6.6, delay: -3.9, drift: -11, blur: 0.8, alpha: 0.55 },
];

const SAPPHIRE_SNOWFLAKES_FRONT = [
  { id: 'sf1', left: 16, size: 4.2, dur: 4.8, delay: -1.4, drift: 14, blur: 0, alpha: 0.88 },
  { id: 'sf2', left: 28, size: 3.6, dur: 5.4, delay: -4.1, drift: -13, blur: 0, alpha: 0.82 },
  { id: 'sf3', left: 39, size: 4.8, dur: 4.5, delay: -2.7, drift: 15, blur: 0.3, alpha: 0.9 },
  { id: 'sf4', left: 50, size: 3.8, dur: 5.2, delay: -0.5, drift: -14, blur: 0, alpha: 0.85 },
  { id: 'sf5', left: 61, size: 4.5, dur: 4.9, delay: -3.3, drift: 12, blur: 0.2, alpha: 0.88 },
  { id: 'sf6', left: 72, size: 3.5, dur: 5.6, delay: -2.0, drift: -15, blur: 0, alpha: 0.8 },
  { id: 'sf7', left: 83, size: 4.4, dur: 4.7, delay: -4.4, drift: 11, blur: 0.2, alpha: 0.86 },
  { id: 'sf8', left: 24, size: 3.2, dur: 5.1, delay: -2.9, drift: 9, blur: 0, alpha: 0.76 },
  { id: 'sf9', left: 68, size: 3.4, dur: 5.3, delay: -0.9, drift: -10, blur: 0, alpha: 0.78 },
];

export default function PlayerCard({ player, theme, customTag, alwaysExpanded = false }) {
  const [isMobileExpandedState, setIsMobileExpandedState] = useState(alwaysExpanded);
  const isMobileExpanded = alwaysExpanded || isMobileExpandedState;
  const [isInteracting, setIsInteracting] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const cardSurfaceRef = useRef(null);
  const pointerStartRef = useRef({ x: 0, y: 0, time: 0, dragged: false });
  const isTouchHoldingRef = useRef(false);

  const isProCard = Boolean(theme?.isPremium);

  // Define a cor do efeito prismático por carta PRO (Bronze = sem brilho, apenas movimento 3D)
  const prismaticConfig = (() => {
    if (!isProCard) return { hasGlow: false };
    switch (theme?.id) {
      case 'card-bronze-pro':
      case 'card-midnight-gold-pro':
        return { hasGlow: false };
      case 'card-sportmaker-founder-pro':
        return {
          hasGlow: true,
          singleBeamOnly: true,
          holoClass: '',
          beamsClass: 'prismatic-sportmaker-founder-beam',
          auraGradient: 'from-neon/35 via-emerald-400/20 to-amber-300/25',
        };
      case 'card-ouro-pro':
      case 'card-prata-pro':
      case 'card-totw-black-gold-pro':
      case 'card-icon-pro':
      case 'card-fut-red-pro':
      case 'card-emerald-gold-pro':
      case 'card-carbon-ruby-pro':
      case 'card-sapphire-chrome-pro':
        return {
          hasGlow: true,
          singleBeamOnly: true,
          holoClass: '',
          beamsClass: 'prismatic-single-white-beam',
          auraGradient: '',
        };
      case 'card-holo-diamond-pro':
      case 'card-future-stars-pro':
      default:
        return {
          hasGlow: true,
          holoClass: 'prismatic-variant-rainbow',
          beamsClass: 'prismatic-beams-rainbow',
          auraGradient: 'from-fuchsia-500/35 via-amber-300/20 to-cyan-400/35',
        };
    }
  })();

  // Física 3D suave (60fps sem re-render) para inclinação prismática nos cards PRO
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 20, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 20, mass: 0.6 });

  const updatePrismaticPosition = useCallback(
    (clientX, clientY, boost = false) => {
      if (!isProCard || !cardSurfaceRef.current) return;
      const rect = cardSurfaceRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const relX = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const relY = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));

      const maxTilt = boost ? 18 : 13;
      const tiltY = (relX - 0.5) * 2 * maxTilt;
      const tiltX = (0.5 - relY) * 2 * maxTilt;

      rawRotateX.set(tiltX);
      rawRotateY.set(tiltY);

      const px = (relX * 100).toFixed(1);
      const py = (relY * 100).toFixed(1);
      const bgX = (20 + relX * 60).toFixed(1);
      const bgY = (20 + relY * 60).toFixed(1);
      const bgInvX = (80 - relX * 60).toFixed(1);
      const bgInvY = (80 - relY * 60).toFixed(1);

      const el = cardSurfaceRef.current;
      el.style.setProperty('--holo-x', `${px}%`);
      el.style.setProperty('--holo-y', `${py}%`);
      el.style.setProperty('--holo-bg-x', `${bgX}%`);
      el.style.setProperty('--holo-bg-y', `${bgY}%`);
      el.style.setProperty('--holo-bg-inv-x', `${bgInvX}%`);
      el.style.setProperty('--holo-bg-inv-y', `${bgInvY}%`);
    },
    [isProCard, rawRotateX, rawRotateY]
  );

  const unlockPageScroll = useCallback(() => {
    if (!isTouchHoldingRef.current) return;
    isTouchHoldingRef.current = false;
    document.body.style.overflow = '';
    document.documentElement.style.overscrollBehavior = '';
  }, []);

  const lockPageScroll = useCallback(() => {
    if (isTouchHoldingRef.current) return;
    isTouchHoldingRef.current = true;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
  }, []);

  // Bloqueia touchmove não-passivo na superfície do card PRO para impedir scroll/pull-to-refresh durante o tilt 3D no mobile
  useEffect(() => {
    const el = cardSurfaceRef.current;
    if (!el || !isProCard) return undefined;

    const handleTouchMove = (ev) => {
      if (isTouchHoldingRef.current || ev.cancelable) {
        ev.preventDefault();
      }
    };

    const handleTouchEnd = () => {
      unlockPageScroll();
    };

    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      unlockPageScroll();
    };
  }, [isProCard, unlockPageScroll]);

  const resetPrismatic = useCallback(() => {
    unlockPageScroll();
    rawRotateX.set(0);
    rawRotateY.set(0);
    setIsInteracting(false);
    setIsHolding(false);
  }, [rawRotateX, rawRotateY, unlockPageScroll]);

  const handlePointerDown = (e) => {
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
      dragged: false,
    };
    if (isProCard) {
      if (e.pointerType !== 'mouse') {
        lockPageScroll();
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId);
        } catch {
          // ignore if pointer capture unsupported
        }
      }
      setIsHolding(true);
      setIsInteracting(true);
      updatePrismaticPosition(e.clientX, e.clientY, true);
    }
  };

  const handlePointerMove = (e) => {
    if (isHolding) {
      const dx = Math.abs(e.clientX - pointerStartRef.current.x);
      const dy = Math.abs(e.clientY - pointerStartRef.current.y);
      if (dx > 8 || dy > 8) {
        pointerStartRef.current.dragged = true;
      }
    }
    if (isProCard && (isHolding || e.pointerType === 'mouse')) {
      setIsInteracting(true);
      updatePrismaticPosition(e.clientX, e.clientY, isHolding);
    }
  };

  const handlePointerUp = (e) => {
    if (e?.pointerType && e.pointerType !== 'mouse') {
      try {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
      resetPrismatic();
      return;
    }
    unlockPageScroll();
    if (isHolding) {
      setIsHolding(false);
    }
  };

  const handleCardClick = () => {
    if (alwaysExpanded) return;
    // Se o usuário segurou/arrastou para admirar o brilho prismático, não alterna o estado compacto no mobile
    const heldMs = Date.now() - pointerStartRef.current.time;
    if (pointerStartRef.current.dragged || (isProCard && heldMs > 260)) {
      return;
    }
    setIsMobileExpandedState((prev) => !prev);
  };

  const stats = player.stats || {
    ritmo: 0,
    finalizacao: 0,
    passe: 0,
    defesa: 0,
    fisico: 0,
    fairPlay: 0,
  };

  const effect = theme?.effect || 'none';
  const isLightCard = Boolean(theme?.isLightCard);
  const isPrismaticDiamondCard = theme?.id === 'card-holo-diamond-pro';
  const isFutureStarsCard = theme?.id === 'card-future-stars-pro';
  const isMidnightGoldCard = theme?.id === 'card-midnight-gold-pro';
  const isSapphireChromeCard = theme?.id === 'card-sapphire-chrome-pro';
  const isSportMakerFounderCard = theme?.id === 'card-sportmaker-founder-pro';
  const hasClockwiseOutline =
    isPrismaticDiamondCard ||
    isFutureStarsCard ||
    isMidnightGoldCard ||
    isSportMakerFounderCard;
  const clockwiseConicClass = isSportMakerFounderCard
    ? 'sm-green-fire-conic'
    : isFutureStarsCard
      ? 'prismatic-clockwise-conic-blue'
      : isMidnightGoldCard
        ? 'prismatic-clockwise-conic-fire'
        : 'prismatic-clockwise-conic';
  const isGold = effect === 'gold';
  const isLightning = effect === 'lightning';
  const isFire = effect === 'fire';
  const posCode = extractShortPosition(player.role);

  const initials = (player.name || 'SM')
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  const sixAttributesLeft = [
    { code: 'RIT', label: 'Ritmo', val: stats.ritmo ?? 0 },
    { code: 'FIN', label: 'Finalização', val: stats.finalizacao ?? 0 },
    { code: 'PAS', label: 'Passe', val: stats.passe ?? 0 },
  ];

  const sixAttributesRight = [
    { code: 'DEF', label: 'Defesa', val: stats.defesa ?? 0 },
    { code: 'FIS', label: 'Físico', val: stats.fisico ?? 0 },
    { code: 'FPL', label: 'Fair Play', val: stats.fairPlay ?? 0 },
  ];

  // Máscara pixel-perfect para que o brilho prismático siga o contorno exato da carta .webp
  const prismaticMaskStyle = theme.bgImage
    ? {
      WebkitMaskImage: `url(${theme.bgImage})`,
      maskImage: `url(${theme.bgImage})`,
      WebkitMaskSize: '100% 100%',
      maskSize: '100% 100%',
      WebkitMaskRepeat: 'no-repeat',
      maskRepeat: 'no-repeat',
      WebkitMaskPosition: 'center',
      maskPosition: 'center',
    }
    : undefined;

  const renderDetailsContent = () => (
    <>
      {/* FAIXA CENTRAL DE NOME DO JOGADOR (ESTILO EA SPORTS FC) */}
      <div
        className={`relative z-10 max-w-[88%] mx-auto rounded-lg text-center py-2 border-y backdrop-blur-sm my-1 ${
          isLightCard
            ? 'border-slate-900/20 bg-slate-900/75'
            : 'border-white/20 bg-black/35'
        }`}
      >
        <h3 className="font-display font-black text-xl sm:text-2xl uppercase tracking-wider text-white truncate px-2 drop-shadow">
          {player.nickname ? player.nickname : player.name}
        </h3>
      </div>

      {/* GRADE DE 6 ATRIBUTOS EM 2 COLUNAS (PAC, SHO, PAS | DRI/DEF, PHY, FPL) */}
      <div
        className={`relative z-10 max-w-[80%] mx-auto grid grid-cols-2 gap-3 py-1.5 px-3 border-b ${
          isLightCard ? 'border-slate-900/20' : 'border-white/15'
        }`}
      >
        <div
          className={`space-y-0.5 border-r pr-2.5 ${
            isLightCard ? 'border-slate-900/20' : 'border-white/15'
          }`}
        >
          {sixAttributesLeft.map((attr) => (
            <div
              key={attr.code}
              className="flex items-center justify-between text-xs"
              title={attr.label}
            >
              <span className={`font-display font-black text-sm ${theme.accentText}`}>
                {attr.val}
              </span>
              <span
                className={`font-display font-bold tracking-wider ${
                  isLightCard ? 'text-slate-700' : 'text-slate-200'
                }`}
              >
                {attr.code}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-0.5 pl-1">
          {sixAttributesRight.map((attr) => (
            <div
              key={attr.code}
              className="flex items-center justify-between text-xs"
              title={attr.label}
            >
              <span className={`font-display font-black text-sm ${theme.accentText}`}>
                {attr.val}
              </span>
              <span
                className={`font-display font-bold tracking-wider ${
                  isLightCard ? 'text-slate-700' : 'text-slate-200'
                }`}
              >
                {attr.code}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* RODAPÉ DA CARTINHA: APENAS MVPs */}
      <div className="relative z-10 pt-1.5 flex items-center justify-center text-center text-[11px]">
        <div>
          <span
            className={`block text-[9px] uppercase font-bold ${
              isLightCard ? 'text-slate-600' : 'text-slate-400'
            }`}
          >
            MVPs
          </span>
          <span className={`font-display font-black text-sm ${theme.accentText}`}>
            {player.mvpCount ?? 0} 🏆
          </span>
        </div>
      </div>
    </>
  );

  return (
    <motion.div
      layout
      ref={cardSurfaceRef}
      onClick={handleCardClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={resetPrismatic}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') {
          resetPrismatic();
        }
      }}
      onContextMenu={(e) => {
        if (isProCard) e.preventDefault();
      }}
      style={{
        perspective: 1000,
        touchAction: isProCard ? 'none' : 'pan-y',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
      }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className={`relative w-full mx-auto select-none group ${isProCard ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer md:cursor-default'
        } ${theme.bgImage
          ? `${isMobileExpanded ? 'max-w-[350px] scale-[1.02]' : 'max-w-[235px]'
          } md:scale-100 md:max-w-[400px]`
          : `${isMobileExpanded ? 'max-w-[330px] scale-[1.02]' : 'max-w-[220px]'
          } md:scale-100 md:max-w-[360px]`
        }`}
    >
      {/* Wrapper 3D com Inclinação Prismática (Cards PRO) */}
      <motion.div
        layout
        style={
          isProCard
            ? {
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
            : undefined
        }
        animate={
          isProCard
            ? {
              scale: isHolding ? 1.04 : 1,
            }
            : undefined
        }
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="relative"
      >
        {/* Aura Prismática Externa para Cards PRO (ativa apenas ao interagir/segurar) */}
        {prismaticConfig.hasGlow && prismaticConfig.auraGradient && (
          <div
            className={`absolute -inset-2.5 rounded-[40px] bg-gradient-to-tr ${prismaticConfig.auraGradient} blur-2xl pointer-events-none transition-opacity duration-300 ${isHolding
                ? 'opacity-65'
                : isInteracting
                  ? 'opacity-45'
                  : 'opacity-0'
              }`}
            style={{
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, black 18%, black 85%, transparent 100%)',
              maskImage:
                'linear-gradient(to bottom, transparent 0%, black 18%, black 85%, transparent 100%)',
            }}
          />
        )}

        {/* Borda de Acúmulo de Neve & Geada — Exclusiva Card Safira Cromada PRO */}
        {isSapphireChromeCard && prismaticMaskStyle && (
          <>
            {/* Filtro SVG de relevo macio para simular montinhos naturais de neve acumulada */}
            <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
              <defs>
                <filter id="sapphire-snow-cap-filter" x="-15%" y="-15%" width="130%" height="130%">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.042 0.055"
                    numOctaves="2"
                    seed="11"
                    result="snowBump"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="snowBump"
                    scale="5"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              </defs>
            </svg>

            {/* Halo frio de névoa gelada ao redor da neve */}
            <div
              className="absolute -top-[11px] -inset-x-[6px] -bottom-[3px] z-0 overflow-hidden blur-[7px] opacity-60 pointer-events-none"
              style={prismaticMaskStyle}
            >
              <div className="absolute inset-0 bg-sky-100" />
            </div>

            {/* Camada espessa de neve acumulada por gravidade no topo, ombros e abas laterais do escudo */}
            <div
              className="absolute -top-[9px] -inset-x-[4px] bottom-[2px] z-0 pointer-events-none drop-shadow-[0_2px_4px_rgba(186,230,253,0.75)]"
              style={{ filter: 'url(#sapphire-snow-cap-filter)' }}
            >
              <div className="w-full h-full overflow-hidden" style={prismaticMaskStyle}>
                <div className="absolute inset-0 sapphire-snow-cap-fill" />
              </div>
            </div>

            {/* Filete fino de geada cristalina contornando toda a borda da carta */}
            <div
              className="absolute -inset-[2.5px] z-0 overflow-hidden pointer-events-none"
              style={prismaticMaskStyle}
            >
              <div className="absolute inset-0 sapphire-frost-rim-fill" />
            </div>
          </>
        )}

        {/* Contorno Contínuo no Sentido Horário (Sport Maker = verde | Card Prismático = multicor fria | Future Stars = gradiente azul) */}
        {hasClockwiseOutline && prismaticMaskStyle && (
          <>
            {/* Halo suave externo acompanhando o giro horário */}
            <div
              className="absolute -inset-[5px] z-0 overflow-hidden blur-[6px] opacity-65 pointer-events-none"
              style={prismaticMaskStyle}
            >
              <div className={`absolute -inset-[45%] ${clockwiseConicClass}`} />
            </div>
            {/* Borda nítida de contorno do escudo girando no sentido horário */}
            <div
              className="absolute -inset-[3.5px] z-0 overflow-hidden pointer-events-none"
              style={prismaticMaskStyle}
            >
              <div className={`absolute -inset-[45%] ${clockwiseConicClass}`} />
            </div>
          </>
        )}

        {/* Moldura Externa em Formato de Escudo EA Sports FC (Ultimate Team) */}
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          className={
            theme.bgImage
              ? 'relative z-10 transition-all duration-300'
              : `fc-card-shield p-[3px] transition-all duration-300 ${isGold
                ? 'bg-gradient-to-b from-amber-200 via-yellow-500 to-amber-700'
                : isLightning
                  ? 'bg-gradient-to-b from-cyan-200 via-sky-400 to-blue-700 fc-electric-card'
                  : isFire
                    ? 'bg-gradient-to-b from-amber-300 via-orange-500 to-red-700 fc-fire-card'
                    : theme.id === 'emerald-pro'
                      ? 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-teal-900'
                      : theme.id === 'silver-slate'
                        ? 'bg-gradient-to-b from-slate-200 via-slate-400 to-slate-800'
                        : 'bg-gradient-to-b from-neon via-lime-500 to-emerald-900'
              } ${theme.glow}`
          }
        >
          {/* Interior do Escudo EA FC */}
          <motion.div
            layout
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            className={
              theme.bgImage
                ? `relative overflow-hidden text-white flex flex-col justify-between ${isMobileExpanded
                  ? 'pt-9 pb-14 px-7 min-h-[480px]'
                  : 'pt-6 pb-8 px-5 min-h-[250px]'
                } md:pt-10 md:pb-16 md:px-9 md:min-h-[540px]`
                : `fc-card-shield relative overflow-hidden bg-gradient-to-b ${theme.gradient} ${isMobileExpanded ? 'pt-6 pb-10 px-5' : 'pt-4 pb-6 px-4'
                } md:pt-6 md:pb-11 md:px-6 text-white`
            }
            style={
              theme.bgImage
                ? {
                  backgroundImage: `url(${theme.bgImage})`,
                  backgroundSize: '100% 100%',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                }
                : undefined
            }
          >
            {/* Textura Geométrica Interna Estilo FUT (apenas nos cards sem imagem) */}
            {!theme.bgImage && (
              <div className="absolute inset-0 bg-grid-pattern opacity-35 pointer-events-none" />
            )}

            {/* Efeito 1: Brilho Holográfico Dourado (Ouro Imperial PRO) */}
            {isGold && (
              <>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(251,191,36,0.32),transparent_65%)] pointer-events-none" />
                <div className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-amber-200/35 to-transparent fc-shimmer-sweep pointer-events-none" />
              </>
            )}

            {/* Efeito Exclusivo Card Safira Cromada PRO: Neve Caindo (Camada de Fundo atrás do jogador) */}
            {isSapphireChromeCard && (
              <div
                className="absolute inset-0 z-[5] overflow-hidden pointer-events-none"
                style={prismaticMaskStyle}
              >
                {SAPPHIRE_SNOWFLAKES_BACK.map((flake) => (
                  <span
                    key={flake.id}
                    className="sapphire-snow-track"
                    style={{
                      left: `${flake.left}%`,
                      animationDuration: `${flake.dur}s`,
                      animationDelay: `${flake.delay}s`,
                      '--snow-drift': `${flake.drift}px`,
                    }}
                  >
                    <span
                      className="sapphire-snowflake"
                      style={{
                        width: `${flake.size}px`,
                        height: `${flake.size}px`,
                        opacity: flake.alpha,
                        filter: flake.blur ? `blur(${flake.blur}px)` : undefined,
                      }}
                    />
                  </span>
                ))}
                {/* Acúmulo suave de neve depositada na base interna do escudo */}
                <div
                  className="absolute inset-x-0 bottom-0 h-7 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(85% 100% at 50% 105%, rgba(255,255,255,0.72) 0%, rgba(224,242,254,0.38) 48%, rgba(186,230,253,0) 100%)',
                  }}
                />
              </div>
            )}

            {/* Efeito Exclusivo Card Meia-Noite & Ouro: Feixe de Luz do Sol Reativo ao Movimento 3D */}
            {isMidnightGoldCard && (
              <div
                className="absolute inset-0 z-[15] overflow-hidden pointer-events-none"
                style={prismaticMaskStyle}
              >
                <div
                  className="absolute inset-0 midnight-sunbeam-rays"
                  style={{
                    opacity: isHolding ? 0.95 : isInteracting ? 0.72 : 0,
                  }}
                />
                <div
                  className="absolute inset-0 midnight-sunbeam-flare"
                  style={{
                    opacity: isHolding ? 0.85 : isInteracting ? 0.62 : 0,
                  }}
                />
              </div>
            )}

            {/* UPPER SECTION EA FC: Coluna Esquerda (OVR + Posição + Bandeira/Clube) + Retrato à Direita */}
            <motion.div
              layout
              className="relative z-10 grid grid-cols-12 items-center gap-2 pt-1 pb-2 md:pb-3"
            >
              {/* Coluna Esquerda Estilo FUT */}
              <div
                className={`col-span-4 flex flex-col items-center text-center border-r pr-2 space-y-1 md:space-y-1.5 ${
                  isLightCard ? 'border-slate-900/20' : 'border-white/15'
                }`}
              >
                <span
                  className={`font-display font-black ${isMobileExpanded ? 'text-4xl' : 'text-3xl'
                    } md:text-5xl leading-none tracking-tighter ${
                    isPrismaticDiamondCard
                      ? 'prismatic-ovr-gradient'
                      : isLightCard
                        ? `drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)] ${theme.accentText}`
                        : `drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] ${theme.accentText}`
                  }`}
                >
                  {player.ovr > 0 ? player.ovr : '—'}
                </span>
                <span
                  className={`font-display font-extrabold text-xs md:text-sm tracking-widest uppercase ${
                    isLightCard ? 'text-slate-800' : 'text-white'
                  }`}
                >
                  {posCode}
                </span>

                <div
                  className={`w-7 md:w-8 h-[1px] my-0.5 ${
                    isLightCard ? 'bg-slate-900/25' : 'bg-white/20'
                  }`}
                />

                {/* Bandeira Brasil + Emblema Sport Maker */}
                <div className="flex flex-col items-center gap-1 md:gap-1.5">
                  <img
                    src="/flags/br.png"
                    alt="Brasil"
                    className="w-7 h-5 md:w-9 md:h-6 rounded-[4px] object-cover shadow-md border border-white/25"
                  />
                  <div
                    className={`w-6 h-6 md:w-7 md:h-7 rounded-lg flex items-center justify-center font-display font-black text-[9px] md:text-[10px] shadow-md ${theme.accentBg}`}
                  >
                    SM
                  </div>
                </div>
              </div>

              {/* Retrato do Jogador Estilo Cartinha EA FC (Tamanho Máximo) */}
              <div className="col-span-8 flex flex-col items-center justify-center relative">
                <div className="relative w-full flex items-center justify-center">
                  {player.avatar && !avatarError ? (
                    <img
                      src={player.avatar}
                      alt={player.name}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className={
                        theme.bgImage
                          ? `w-full ${isMobileExpanded ? 'h-52' : 'h-40'
                          } md:h-60 object-contain object-bottom scale-110 transition-all duration-300 drop-shadow-[0_12px_20px_rgba(0,0,0,0.7)]`
                          : `w-full ${isMobileExpanded ? 'h-44' : 'h-32'
                          } md:h-48 rounded-2xl object-cover object-top border-2 shadow-2xl transition-all duration-300 ${isGold
                            ? 'border-amber-300'
                            : isLightning
                              ? 'border-cyan-300'
                              : isFire
                                ? 'border-orange-400'
                                : 'border-white/25'
                          }`
                      }
                      style={{
                        transform: `scale(${(player.avatarScale || 100) / 100})`,
                        transformOrigin: 'center bottom',
                        ...(theme.bgImage
                          ? {
                            WebkitMaskImage:
                              'linear-gradient(to bottom, black 70%, transparent 100%)',
                            maskImage:
                              'linear-gradient(to bottom, black 70%, transparent 100%)',
                          }
                          : {}),
                      }}
                    />
                  ) : (
                    <div
                      className={`${isMobileExpanded ? 'w-28 h-28' : 'w-24 h-24'
                        } md:w-32 md:h-32 rounded-2xl bg-dark-950/90 border-2 flex flex-col items-center justify-center shadow-2xl transition-all duration-300 ${isGold
                          ? 'border-amber-300 text-amber-300'
                          : isLightning
                            ? 'border-cyan-300 text-cyan-300'
                            : isFire
                              ? 'border-orange-400 text-orange-400'
                              : 'border-white/25 text-neon'
                        }`}
                    >
                      <span className="font-display font-black text-2xl md:text-3xl">
                        {player.name ? initials : <User className="w-8 h-8 md:w-10 md:h-10" />}
                      </span>
                      <span className="text-[9px] uppercase tracking-widest text-slate-400 mt-1">
                        Sem Foto
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>

            {/* DESKTOP: Sempre exibe Faixa de Nome + Grade de Atributos + Rodapé */}
            <div className="hidden md:block">{renderDetailsContent()}</div>

            {/* MOBILE: Animação ao tocar no card (expande e revela Nome + Grade de Estatísticas + Rodapé) */}
            <div className="md:hidden">
              <AnimatePresence initial={false}>
                {isMobileExpanded && (
                  <motion.div
                    key="mobile-expanded-details"
                    initial={{ opacity: 0, height: 0, y: -8 }}
                    animate={{ opacity: 1, height: 'auto', y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -8 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="overflow-hidden"
                  >
                    {renderDetailsContent()}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Efeito Exclusivo Card Safira Cromada PRO: Neve Caindo (Camada Frontal suave) */}
            {isSapphireChromeCard && (
              <div
                className="absolute inset-0 z-[15] overflow-hidden pointer-events-none"
                style={prismaticMaskStyle}
              >
                {SAPPHIRE_SNOWFLAKES_FRONT.map((flake) => (
                  <span
                    key={flake.id}
                    className="sapphire-snow-track"
                    style={{
                      left: `${flake.left}%`,
                      animationDuration: `${flake.dur}s`,
                      animationDelay: `${flake.delay}s`,
                      '--snow-drift': `${flake.drift}px`,
                    }}
                  >
                    <span
                      className="sapphire-snowflake"
                      style={{
                        width: `${flake.size}px`,
                        height: `${flake.size}px`,
                        opacity: flake.alpha,
                        filter: flake.blur ? `blur(${flake.blur}px)` : undefined,
                      }}
                    />
                  </span>
                ))}
              </div>
            )}

            {/* =================================================================
                CAMADAS PRISMÁTICAS HOLOGRÁFICAS (ATIVAS APENAS AO INTERAGIR/SEGURAR)
                Enquanto estática, opacidade = 0 para manter a foto 100% nítida
               ================================================================= */}
            {prismaticConfig.hasGlow && (
              <div
                className="absolute inset-0 z-20 pointer-events-none"
                style={prismaticMaskStyle}
              >
                {!prismaticConfig.singleBeamOnly && (
                  /* Camada 1: Refração Prismática Customizada (Color-Dodge suave) */
                  <div
                    className={`absolute inset-0 prismatic-holo-layer ${prismaticConfig.holoClass}`}
                    style={{
                      opacity: isHolding ? 0.56 : isInteracting ? 0.4 : 0,
                    }}
                  />
                )}

                {/* Camada 2: Feixe de Luz Diagonal (Foil TCG / Feixe Único) */}
                <div
                  className={`absolute inset-0 prismatic-foil-beams ${prismaticConfig.beamsClass}`}
                  style={{
                    opacity: prismaticConfig.singleBeamOnly
                      ? isHolding
                        ? 0.85
                        : isInteracting
                        ? 0.65
                        : 0
                      : isHolding
                      ? 0.48
                      : isInteracting
                      ? 0.32
                      : 0,
                  }}
                />

                {!prismaticConfig.singleBeamOnly && (
                  /* Camada 3: Ponto de Luz Especular Dinâmico seguindo o dedo/mouse */
                  <div
                    className="absolute inset-0 prismatic-glare-spot"
                    style={{
                      opacity: isHolding ? 0.58 : isInteracting ? 0.42 : 0,
                    }}
                  />
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
