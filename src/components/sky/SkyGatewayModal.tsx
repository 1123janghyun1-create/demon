import React from 'react';
import { ArrowRight, Sparkles, CloudSun, Compass, Orbit, Bot, X } from 'lucide-react';

interface SkyGatewayModalProps {
  onGoToSky: () => void;
  onContinueDemonst: () => void;
}

export const SkyGatewayModal: React.FC<SkyGatewayModalProps> = ({
  onGoToSky,
  onContinueDemonst,
}) => {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-sky-400/40 bg-[#050a1b] text-white shadow-2xl">
        {/* Subtle starry radial backdrop */}
        <div
          className="pointer-events-none absolute inset-0 opacity-75"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(56,189,248,0.22), transparent 45%), radial-gradient(circle at 82% 28%, rgba(250,204,21,0.16), transparent 42%), radial-gradient(circle at 50% 90%, rgba(99,102,241,0.22), transparent 55%)',
          }}
        />

        <button
          type="button"
          onClick={onContinueDemonst}
          aria-label="닫고 demonst로 계속"
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative p-6 sm:p-8 flex flex-col items-center text-center gap-5">
          {/* Logo visual */}
          <div className="relative">
            <div className="absolute -inset-3 rounded-full bg-sky-400/20 blur-xl animate-pulse" />
            <img
              src="/demonst-sky-logo.png"
              alt="demonstSKY 공식 로고"
              className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover ring-2 ring-sky-300/50 shadow-2xl"
            />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-[11px] font-bold text-sky-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>NEW · 실시간 웹 플라네타리움</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              demonst<span className="text-sky-300">SKY</span> 바로가기
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md mx-auto">
              오늘 밤하늘의 별자리, 태양계 행성, 달의 위상, 은하수, 성운·은하(DSO), 인공위성을 실시간 날씨·광해·AI 도우미와 함께 한 화면에서 관측하세요.
            </p>
          </div>

          {/* Feature preview pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full text-[11px]">
            {[
              { icon: <CloudSun className="w-3.5 h-3.5 text-sky-300" />, label: '실시간 날씨·구름' },
              { icon: <Compass className="w-3.5 h-3.5 text-amber-300" />, label: '관측 플래너·AR' },
              { icon: <Orbit className="w-3.5 h-3.5 text-indigo-300" />, label: '3D 우주 탐색' },
              { icon: <Bot className="w-3.5 h-3.5 text-emerald-300" />, label: 'AI 하늘 도우미' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col items-center gap-1 rounded-xl bg-white/5 border border-white/10 py-2.5 px-2 text-slate-200 font-semibold"
              >
                {item.icon}
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 w-full pt-1">
            <button
              type="button"
              onClick={onGoToSky}
              className="flex-1 py-3.5 px-5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/25 transition-all cursor-pointer"
            >
              <span>demonstSKY 바로가기</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onContinueDemonst}
              className="py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/20 text-slate-200 font-bold text-sm transition-colors cursor-pointer"
            >
              demonst 들어가기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
