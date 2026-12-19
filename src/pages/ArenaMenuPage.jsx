import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, UtensilsCrossed, ShieldCheck } from 'lucide-react';
import { ARENAS_DATA } from '../data/mockData';
import { ownerService } from '../services/ownerService';

export default function ArenaMenuPage({ arenas = [] }) {
  const { arenaId } = useParams();
  const navigate = useNavigate();
  const [fetchedArenas, setFetchedArenas] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [arenaId]);

  useEffect(() => {
    if (!arenas || arenas.length === 0) {
      ownerService
        .getPublicArenas()
        .then((list) => {
          if (Array.isArray(list)) {
            setFetchedArenas(list.map((a) => ({ ...a, id: a._id })));
          }
        })
        .catch(() => {});
    }
  }, [arenas]);

  const activeList = arenas && arenas.length > 0 ? arenas : fetchedArenas;
  const arena =
    activeList.find(
      (a) => String(a.id) === String(arenaId) || String(a._id) === String(arenaId)
    ) ||
    ARENAS_DATA.find((a) => String(a.id) === String(arenaId)) ||
    activeList[0] ||
    ARENAS_DATA[0];

  const menuItems = useMemo(
    () => (Array.isArray(arena?.menuItems) ? arena.menuItems : []),
    [arena?.menuItems]
  );

  const categories = useMemo(() => {
    const cats = Array.from(
      new Set(menuItems.map((i) => i.category || 'Outros').filter(Boolean))
    );
    return ['Todos', ...cats];
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    return menuItems.filter(
      (item) =>
        selectedCategory === 'Todos' || (item.category || 'Outros') === selectedCategory
    );
  }, [menuItems, selectedCategory]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6 pb-12"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Voltar para Arena"
          className="inline-flex items-center justify-center gap-2 p-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm font-bold text-slate-200 transition-all"
        >
          <ArrowLeft className="w-4 h-4 text-neon" />
          <span className="hidden sm:inline">Voltar para Arena</span>
        </button>
      </div>

      {/* Título do Cardápio */}
      <h1 className="font-display font-black text-2xl sm:text-4xl text-white flex items-center gap-2">
        <span>Cardápio • {arena?.name}</span>
        {arena?.verified && <ShieldCheck className="w-6 h-6 text-neon shrink-0" />}
      </h1>

      {/* Category Filter Pills com animação deslizante Motion + fade shadow nas bordas */}
      {categories.length > 1 && (
        <div className="relative min-w-0">
          <div className="pointer-events-none absolute left-0 top-0 bottom-1 w-5 bg-gradient-to-r from-dark-950/90 to-transparent z-20" />
          <div className="pointer-events-none absolute right-0 top-0 bottom-1 w-5 bg-gradient-to-l from-dark-950/90 to-transparent z-20" />
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1 px-4">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <motion.button
                  key={cat}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedCategory(cat)}
                  className={`relative shrink-0 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors flex items-center gap-2 ${
                    active
                      ? 'z-10 text-dark-950 border-transparent'
                      : 'z-0 bg-dark-900/90 text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="arenaMenuCategoryPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-neon shadow-neon"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Menu Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 border border-white/10 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-neon/10 border border-neon/30 text-neon mx-auto flex items-center justify-center">
            <UtensilsCrossed className="w-7 h-7" />
          </div>
          <p className="font-display font-bold text-lg text-white">
            {menuItems.length === 0
              ? 'Esta arena ainda não cadastrou itens no cardápio.'
              : 'Nenhum item encontrado para este filtro.'}
          </p>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            {menuItems.length === 0
              ? 'O proprietário da arena pode adicionar bebidas, porções e lanches com foto e preço direto pelo Painel do Proprietário.'
              : 'Tente outra categoria ou limpe o campo de busca.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.id || item._id || item.name}
              className="glass-card rounded-3xl overflow-hidden border border-white/15 hover:border-neon/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="h-44 sm:h-48 w-full bg-dark-950 relative overflow-hidden flex items-center justify-center">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UtensilsCrossed className="w-10 h-10 text-slate-700" />
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-dark-950/85 backdrop-blur-md border border-white/15 text-[10px] font-bold uppercase tracking-wider text-neon">
                    {item.category || 'Cardápio'}
                  </span>
                </div>

                <div className="p-5 space-y-1.5">
                  <h3 className="font-display font-extrabold text-base sm:text-lg text-white">
                    {item.name}
                  </h3>
                  {item.description && (
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 bg-dark-950/80 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-semibold">Valor no local</span>
                <span className="font-display font-black text-lg text-neon">
                  R$ {Number(item.price || 0).toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
