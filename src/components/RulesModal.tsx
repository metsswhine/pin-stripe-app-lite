import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Shield, Swords, Target, Trophy, X } from 'lucide-react';
import { soundFx } from '../audio/soundFx';

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  const [page, setPage] = useState(0);
  const swipeStartX = useRef<number | null>(null);

  const totalPages = 3;

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, next));
    if (clamped !== page) {
      soundFx.playTap();
      setPage(clamped);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    swipeStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (swipeStartX.current === null) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (dx < -40) goTo(page + 1);
    else if (dx > 40) goTo(page - 1);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 text-white border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Top Modal Header */}
        <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <p className="font-display text-[11px] font-bold tracking-wider text-sky-400">
              MATCH RULES · {page + 1} / {totalPages}
            </p>
            <h2 className="text-base font-bold text-white">試合ルール</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playTap();
              onClose();
            }}
            aria-label="閉じる"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Slideable 3-Page Carousel */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="overflow-hidden touch-pan-y select-none"
        >
          <div
            className="flex transition-transform duration-300 ease-out"
            style={{ transform: `translateX(-${page * 100}%)` }}
          >
            {/* Page 1: Basic Match & Victory */}
            <div className="w-full shrink-0 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">1. 基本ルール・勝利条件</h3>
                  <p className="text-xs text-slate-400">最大5ラウンド・3勝先取バトル</p>
                </div>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/70 rounded-2xl p-4 space-y-2.5 text-xs text-slate-200 leading-relaxed">
                <p>
                  <strong className="text-white">・交互攻撃（表・裏）：</strong>
                  各ラウンドでプレイヤー（表）とCPU（裏）が1回ずつ投球します。
                </p>
                <p>
                  <strong className="text-white">・ラウンド勝敗：</strong>
                  1投で倒したピンが多い方が勝利（同数なら引き分け）。先に<span className="text-amber-300 font-bold">3勝</span>、または5ラウンド終了時に勝利数が多い方が勝ちです。
                </p>
                <p>
                  <strong className="text-sky-300">・同勝数＆総倒ピンも同じ場合：</strong>
                  まず総倒ピン数で比較し、それも同じなら5ゲームの各倒ピン数を<span className="text-amber-300 font-bold">10本から順に比較</span>します（例：自分が「7・4・8・9・9」、相手が「8・4・8・9・8」なら9本が2回の自分が勝ち）。
                </p>
                <p>
                  <strong className="text-amber-300">・完全同点の最終決着：</strong>
                  倒ピン数の内訳まで全て同じ場合、<span className="text-slate-300 font-bold">トレーニング戦</span>は引き分け終了、<span className="text-rose-300 font-bold">トーナメント大会</span>は決着がつくまで1ゲームずつ<span className="text-amber-300 font-bold">サドンデス</span>を行います。
                </p>
              </div>
            </div>

            {/* Page 2: Pin Stats & Soccer Formations */}
            <div className="w-full shrink-0 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">2. ピン能力とフォーメーション</h3>
                  <p className="text-xs text-slate-400">F〜Sの7段階能力 · 自由配置</p>
                </div>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/70 rounded-2xl p-4 space-y-2.5 text-xs text-slate-200 leading-relaxed">
                <p>
                  <strong className="text-sky-300 font-display">SIZE：</strong>
                  大きいほど当たりやすく、弾道に角度がつきやすい。小さいとすり抜けに強い。
                </p>
                <p>
                  <strong className="text-amber-300 font-display">WEIGHT：</strong>
                  重いほど衝撃に耐えて倒れにくい守備の要。
                </p>
                <p>
                  <strong className="text-emerald-300 font-display">STABILITY：</strong>
                  高いほど衝撃を吸収し、周囲の味方ピンへの連鎖転倒を防ぎます。
                </p>
                <p className="pt-1 border-t border-slate-700/80">
                  基本の三角形に加え、<strong className="text-white">4-3-3 / 4-2-3-1 / 3-4-2-1 / 4-4-2</strong> の陣形ベースから10本を自由にドラッグ配置できます。
                </p>
              </div>
            </div>

            {/* Page 3: Ball Selection & Curve Throwing */}
            <div className="w-full shrink-0 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
                  <Target className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">3. 装備強化＆カーブ投球</h3>
                  <p className="text-xs text-slate-400">ギア装備で能力アップ · ボールで演出変化</p>
                </div>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/70 rounded-2xl p-4 space-y-3 text-xs text-slate-200 leading-relaxed">
                <p>
                  <strong className="text-white">・装備で能力カスタマイズ（0〜100）：</strong>
                  <span className="text-rose-300">アームサポーター</span>でPOWER、
                  <span className="text-purple-300">グローブ</span>でCURVE、
                  <span className="text-sky-300">シューズ</span>でSPEEDが上昇！ボールは軌道エフェクトを自由に選べます。
                </p>
                <p>
                  <strong className="text-white">・カーブ投球操作：</strong>
                  下の立ち位置を調整し、ボールを<span className="text-amber-300 font-bold">下方向へドラッグ</span>してパワーをチャージ！そのまま<span className="text-amber-300 font-bold">左右へスライド</span>するとグローブ性能に応じてカーブします。
                </p>
                <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
                  <Swords className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>攻撃時に相手ピンをタップすると能力を偵察できます。</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Pagination & Navigation */}
        <div className="px-4 py-3.5 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => goTo(page - 1)}
            disabled={page === 0}
            className="min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>前へ</span>
          </button>

          <div className="flex items-center gap-2">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`ページ ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  page === idx ? 'w-7 bg-blue-500' : 'w-2.5 bg-slate-700 hover:bg-slate-600'
                }`}
              />
            ))}
          </div>

          {page < totalPages - 1 ? (
            <button
              type="button"
              onClick={() => goTo(page + 1)}
              className="min-h-[42px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
            >
              <span>次へ</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onClose();
              }}
              className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
            >
              閉じる
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
