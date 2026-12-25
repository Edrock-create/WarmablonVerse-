import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Package,
  ShoppingBag,
  Sparkles,
  Store,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { gameStore, type GameSnapshot } from '../store/gameStore';
import { SHOP_ITEMS, type ShopCategory } from '../store/shopCatalog';
import { soundEngine } from '../audio/soundEngine';

export const ShopPanel: React.FC = () => {
  const [snap, setSnap] = useState<GameSnapshot>(() => gameStore.getSnapshot());
  const [tab, setTab] = useState<ShopCategory>('GOODS');

  useEffect(() => {
    return gameStore.subscribe(() => {
      setSnap(gameStore.getSnapshot());
    });
  }, []);

  useEffect(() => {
    if (!snap.shopOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') gameStore.closeShop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap.shopOpen]);

  if (!snap.shopOpen) return null;

  const filtered = SHOP_ITEMS.filter((it) => it.category === tab);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#070b11]/72 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[84vh] flex flex-col rounded-xl border border-emerald-400/25 bg-[#0c121a] text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#0a231c] border-b border-emerald-400/20">
          <div className="flex items-center gap-2.5 min-w-0">
            <Store className="w-5 h-5 text-emerald-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">Lusaka Mart — Corner Shop</h2>
              <p className="text-[10.5px] text-emerald-200/80 truncate">
                Fresh goods, rain gear &amp; neighborhood services
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#061511] border border-amber-400/35 text-amber-300 text-xs font-bold tabular-nums">
              <Wallet className="w-3.5 h-3.5" />
              <span>K {snap.walletK}</span>
            </div>
            <button
              title="Close Shop (Esc)"
              onClick={() => gameStore.closeShop()}
              className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#0e1520] border-b border-white/10">
          <button
            onClick={() => {
              soundEngine.playUiClick(580);
              setTab('GOODS');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              tab === 'GOODS'
                ? 'bg-emerald-500/25 border-emerald-400/45 text-emerald-200'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Goods</span>
          </button>
          <button
            onClick={() => {
              soundEngine.playUiClick(620);
              setTab('SERVICES');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              tab === 'SERVICES'
                ? 'bg-cyan-500/25 border-cyan-400/45 text-cyan-200'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Services</span>
          </button>
          <span className="ml-auto text-[10px] text-slate-400 hidden sm:inline">
            Earn Kwacha via daily goals, push-ups &amp; audits
          </span>
        </div>

        {/* Item Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filtered.map((item) => {
            const ownedCount = snap.inventory[item.id] ?? 0;
            const isPermanentOwned =
              !item.repeatable && item.unlockKey ? snap.ownedUpgrades[item.unlockKey] : false;
            const canAfford = snap.walletK >= item.priceK;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-[#101824] p-3 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-white truncate">{item.name}</h3>
                      <span className="text-[10px] text-slate-400">{item.tag}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-amber-300 tabular-nums shrink-0">
                    K {item.priceK}
                  </span>
                </div>

                <p className="text-[11px] leading-snug text-slate-300 flex-1">{item.effectText}</p>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/8">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    {isPermanentOwned ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300 font-medium">Owned</span>
                      </>
                    ) : ownedCount > 0 ? (
                      <>
                        <Package className="w-3 h-3 text-cyan-300" />
                        <span>Bought {ownedCount}×</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 text-slate-500" />
                        <span>{item.repeatable ? 'In stock' : 'Permanent'}</span>
                      </>
                    )}
                  </span>

                  <button
                    disabled={isPermanentOwned || !canAfford}
                    onClick={() => {
                      soundEngine.unlock();
                      gameStore.buyShopItem(item.id);
                    }}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      isPermanentOwned
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 cursor-default'
                        : canAfford
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95'
                          : 'bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {isPermanentOwned ? 'Equipped' : canAfford ? 'Buy' : 'Low K'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
