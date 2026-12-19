import React, { useState, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Users,
  Calendar,
  HeartHandshake,
  User,
} from 'lucide-react';
import StadiumIcon from '../ui/StadiumIcon';

const ACTIVE_ICON_PULSE = {
  scale: [1, 1.16, 1],
  transition: { duration: 0.35, ease: 'easeOut' },
};

export default function MobileBottomNav({
  myMatchesCount = 0,
}) {
  const [isCompact, setIsCompact] = useState(false);
  const [navPulse, setNavPulse] = useState(false);
  const lastScrollYRef = useRef(0);
  const pulseTimerRef = useRef(null);

  const triggerNavPulse = () => {
    setNavPulse(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => {
      setNavPulse(false);
    }, 150);
  };

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const currentY = window.scrollY || 0;
        if (currentY <= 24) {
          setIsCompact(false);
          lastScrollYRef.current = currentY;
          return;
        }
        const delta = currentY - lastScrollYRef.current;
        if (delta > 10) {
          setIsCompact(true);
          lastScrollYRef.current = currentY;
        } else if (delta < -10) {
          setIsCompact(false);
          lastScrollYRef.current = currentY;
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const navItems = [
    { id: 'arenas', path: '/app/arenas', label: 'Arenas', icon: StadiumIcon },
    {
      id: 'my-matches',
      path: '/app/minhas-partidas',
      label: 'Partidas',
      icon: Calendar,
      badge: myMatchesCount,
    },
    { id: 'lobbies', path: '/app/lobbies', label: 'Lobby', icon: Users },
    { id: 'friends', path: '/app/amigos', label: 'Amigos', icon: HeartHandshake },
    { id: 'profile', path: '/app/perfil', label: 'Perfil', icon: User },
  ];

  const baseScale = isCompact ? 0.94 : 1;

  return (
    <div className="md:hidden fixed bottom-3 left-0 right-0 z-40 px-3 pointer-events-none flex justify-center">
      <motion.nav
        animate={{
          y: isCompact ? 4 : 0,
          scale: navPulse ? baseScale * 1.035 : baseScale,
        }}
        transition={{ type: 'spring', stiffness: 440, damping: 24 }}
        className={`pointer-events-auto w-full bg-dark-950/60 backdrop-blur-xl border border-white/15 shadow-[0_14px_36px_rgba(0,0,0,0.5)] will-change-transform transition-[max-width,padding,border-radius] duration-250 ease-out ${
          isCompact
            ? 'max-w-[280px] rounded-full px-2.5 py-1.5'
            : 'max-w-[420px] rounded-[28px] px-2 py-2'
        }`}
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={triggerNavPulse}
                aria-label={item.label}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center font-semibold text-[10px] transition-all duration-200 ${
                    isCompact
                      ? 'rounded-full py-2 px-1 gap-0'
                      : 'rounded-[20px] py-1.5 px-1 gap-1'
                  } ${isActive ? 'text-neon' : 'text-slate-400 hover:text-white'}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="mobileNavActivePill"
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className={`absolute inset-0 bg-white/15 border border-white/45 -z-10 ${
                          isCompact ? 'rounded-full' : 'rounded-[20px]'
                        }`}
                      />
                    )}

                    <motion.div
                      whileTap={{ scale: 0.88 }}
                      animate={isActive ? ACTIVE_ICON_PULSE : { scale: 1 }}
                      className="relative flex items-center justify-center"
                    >
                      <Icon
                        className={`${isCompact ? 'w-[19px] h-[19px]' : 'w-5 h-5'} transition-all duration-200 ${
                          isActive ? 'text-neon' : ''
                        }`}
                        strokeWidth={isActive ? 2.3 : 1.9}
                      />
                    </motion.div>

                    <motion.span
                      initial={false}
                      animate={{
                        height: isCompact ? 0 : 'auto',
                        opacity: isCompact ? 0 : 1,
                        marginTop: isCompact ? 0 : 1,
                      }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className="overflow-hidden truncate max-w-full leading-tight"
                    >
                      {item.label}
                    </motion.span>

                    {item.badge > 0 && (
                      <motion.span
                        key={item.badge}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                        className={`absolute w-4 h-4 rounded-full bg-neon text-dark-950 text-[9px] font-black flex items-center justify-center shadow-[0_0_8px_rgba(204,255,0,0.5)] ${
                          isCompact ? 'top-0.5 right-1' : 'top-0.5 right-1.5'
                        }`}
                      >
                        {item.badge}
                      </motion.span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </motion.nav>
    </div>
  );
}
