import React, { useMemo, useState } from "react";
import { Info, Settings2, Calculator, LampDesk, Ruler, Monitor, Layers } from "lucide-react";

/**
 * Projection Blend Assistant (single-file React)
 * - Inputs: total screen width (m), projector count, overlap (%), per-projector resolution (px), lumens
 * - Outputs: per-projector image width/height (m), overlap pixels (px), unit brightness (lux), unit pixel size (mm/px)
 * - Includes a simple visual simulation.
 */

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function fmt(n, digits = 2) {
  if (!isFinite(n)) return "—";
  return Number(n).toFixed(digits);
}

function fmtInt(n) {
  if (!isFinite(n)) return "—";
  return String(Math.round(n));
}

function parseNum(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function Card({ title, icon: Icon, children, right }) {
  return (
    <div className="rounded-2xl bg-slate-900/40 border border-slate-700/40 shadow-sm p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          {Icon ? (
            <div className="h-9 w-9 rounded-xl bg-slate-800/60 border border-slate-700/40 flex items-center justify-center">
              <Icon className="h-5 w-5 text-slate-200" />
            </div>
          ) : null}
          <div className="text-slate-200 font-semibold">{title}</div>
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <div className="text-sm text-slate-200">{label}</div>
        {hint ? (
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <Info className="h-3.5 w-3.5" />
            <span>{hint}</span>
          </div>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function Input({ value, onChange, suffix, ...props }) {
  return (
    <div className="relative">
      <input
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="w-full rounded-xl bg-slate-950/40 border border-slate-700/50 px-3 py-2 text-slate-100 outline-none focus:ring-2 focus:ring-sky-500/40"
        {...props}
      />
      {suffix ? (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
          {suffix}
        </div>
      ) : null}
    </div>
  );
}

function Select({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      className="w-full rounded-xl bg-slate-950/40 border border-slate-700/50 px-3 py-2 text-slate-100 outline-none focus:ring-2 focus:ring-sky-500/40"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-slate-950">
          {o.label}
        </option>
      ))}
    </select>
  );
}

function Slider({ value, onChange, min = 0, max = 1, step = 0.01 }) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange?.(parseFloat(e.target.value))}
      className="w-full accent-sky-500"
    />
  );
}

export default function ProjectionBlendAssistant() {
  // Defaults similar to the screenshot
  const presets = [
    { value: "1920x1200", label: "WUXGA (1920×1200)", w: 1920, h: 1200 },
    { value: "1920x1080", label: "FHD (1920×1080)", w: 1920, h: 1080 },
    { value: "2560x1600", label: "WQXGA (2560×1600)", w: 2560, h: 1600 },
    { value: "3840x2160", label: "4K UHD (3840×2160)", w: 3840, h: 2160 },
    { value: "custom", label: "自定义 (手动输入)", w: 1920, h: 1200 },
  ];

  const [preset, setPreset] = useState("1920x1200");
  const [customW, setCustomW] = useState("1920");
  const [customH, setCustomH] = useState("1200");

  const [totalWidthM, setTotalWidthM] = useState("12");
  const [projectorCount, setProjectorCount] = useState("3");
  const [overlap, setOverlap] = useState(0.2);
  const [lumens, setLumens] = useState("10000");

  const res = useMemo(() => {
    const found = presets.find((p) => p.value === preset) || presets[0];
    const w = preset === "custom" ? clamp(parseNum(customW, found.w), 1, 20000) : found.w;
    const h = preset === "custom" ? clamp(parseNum(customH, found.h), 1, 20000) : found.h;
    return { w, h, label: found.label };
  }, [preset, customW, customH]);

  const computed = useMemo(() => {
    const L = clamp(parseNum(totalWidthM, 12), 0.01, 999999);
    const n = Math.floor(clamp(parseNum(projectorCount, 3), 1, 50));
    const o = clamp(parseNum(overlap, 0.2), 0, 0.8);
    const lm = clamp(parseNum(lumens, 10000), 0, 10000000);

    // Solve for per-projector physical width W given total width L with overlap ratio o
    // Total = n*W - (n-1)*(o*W) = W*(n - (n-1)*o)
    const denom = n - (n - 1) * o;
    const singleWm = denom > 0 ? L / denom : NaN;
    const aspect = res.h / res.w;
    const singleHm = singleWm * aspect;

    const overlapM = singleWm * o;
    const overlapPx = res.w * o;

    // Total pixel width after overlap (matches many blend setups)
    const totalPx = n * res.w - (n - 1) * Math.round(overlapPx);

    // Unit illuminance (lux) per projector assuming even distribution on its own footprint area
    const area = singleWm * singleHm;
    const lux = area > 0 ? lm / area : NaN;

    // Pixel pitch (mm/px) based on per-projector width
    const mmPerPx = res.w > 0 ? (singleWm / res.w) * 1000 : NaN;

    return {
      L,
      n,
      o,
      lm,
      singleWm,
      singleHm,
      overlapM,
      overlapPx,
      overlapPxRounded: Math.round(overlapPx),
      totalPx,
      lux,
      mmPerPx,
      aspectText: `${res.w}:${res.h}`,
    };
  }, [totalWidthM, projectorCount, overlap, lumens, res.w, res.h]);

  const sim = useMemo(() => {
    // Build a simple normalized layout for the visual representation
    const n = computed.n;
    const o = computed.o;
    const base = 100; // base width unit per projector
    const single = base;
    const overlap = single * o;
    const total = n * single - (n - 1) * overlap;

    const segments = Array.from({ length: n }, (_, i) => {
      const left = i * (single - overlap);
      return {
        idx: i + 1,
        leftPct: (left / total) * 100,
        widthPct: (single / total) * 100,
        overlapPct: (overlap / total) * 100,
      };
    });

    const overlaps = Array.from({ length: Math.max(0, n - 1) }, (_, i) => {
      const left = (i + 1) * (single - overlap);
      return {
        leftPct: (left / total) * 100,
        widthPct: (overlap / total) * 100,
      };
    });

    return { segments, overlaps };
  }, [computed.n, computed.o]);

  const totalWidthPxText = `${fmtInt(computed.totalPx)}px`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 text-slate-100">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center">
                <Layers className="h-6 w-6 text-sky-200" />
              </div>
              <div>
                <div className="text-2xl font-bold tracking-tight">投影融合计算助手</div>
                <div className="text-sm text-slate-400">输入总长 / 台数 / 融合带，快速得到单台画面与融合参数。</div>
              </div>
            </div>
          </div>
          <div className="text-xs text-slate-500">单文件 React 可视化模拟 · 本地计算</div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Parameters */}
          <div className="lg:col-span-4 space-y-4">
            <Card title="参数设置" icon={Settings2}>
              <div className="space-y-4">
                <Field label="单机分辨率 (Resolution)">
                  <Select
                    value={preset}
                    onChange={(v) => setPreset(v)}
                    options={presets.map((p) => ({ value: p.value, label: p.label }))}
                  />
                </Field>

                {preset === "custom" ? (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="宽 (px)">
                      <Input value={customW} onChange={setCustomW} inputMode="numeric" />
                    </Field>
                    <Field label="高 (px)">
                      <Input value={customH} onChange={setCustomH} inputMode="numeric" />
                    </Field>
                  </div>
                ) : null}

                <Field label="画面总宽度 (Total Width)" hint="整幅融合后的总宽 (米)">
                  <Input value={totalWidthM} onChange={setTotalWidthM} inputMode="decimal" suffix="m" />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="投影机数量">
                    <Input value={projectorCount} onChange={setProjectorCount} inputMode="numeric" />
                  </Field>
                  <Field label="单机亮度 (Lumens)">
                    <Input value={lumens} onChange={setLumens} inputMode="numeric" suffix="lm" />
                  </Field>
                </div>

                <Field label={`融合带覆盖率 (Overlap) · ${Math.round(computed.o * 100)}%`} hint="按单机画面宽度的百分比">
                  <Slider value={computed.o} onChange={setOverlap} min={0} max={0.5} step={0.01} />
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>0%</span>
                    <span>50%</span>
                  </div>
                </Field>

                <div className="rounded-xl bg-slate-950/30 border border-slate-700/40 p-3 text-xs text-slate-400 leading-relaxed">
                  <div className="flex items-center gap-2 mb-1 text-slate-300">
                    <Calculator className="h-4 w-4" />
                    <span className="font-medium">计算假设</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>各投影机画面宽度相同，融合带为相邻两台的重叠宽度。</li>
                    <li>单位亮度按“单机流明 ÷ 单机画面面积”估算 (lux)。</li>
                    <li>单位像素大小按“单机画面宽 ÷ 单机水平像素”计算 (mm/px)。</li>
                  </ul>
                </div>
              </div>
            </Card>
          </div>

          {/* Right: Visual + KPIs */}
          <div className="lg:col-span-8 space-y-4">
            <Card
              title="融合带示意图 (Visual Representation)"
              icon={Monitor}
              right={
                <div className="text-xs text-slate-400">
                  总宽度：<span className="text-slate-200 font-medium">{fmt(computed.L, 2)}m</span>（像素：
                  <span className="text-slate-200 font-medium">{totalWidthPxText}</span>）
                </div>
              }
            >
              <div className="space-y-3">
                <div className="rounded-2xl bg-slate-950/40 border border-slate-700/40 p-4">
                  <div className="text-center text-slate-400 text-sm mb-2">
                    单机画面宽：<span className="text-slate-200 font-medium">{fmt(computed.singleWm, 2)}m</span>
                  </div>

                  <div className="relative h-28 rounded-2xl overflow-hidden border border-slate-700/50 bg-slate-900/30">
                    {/* segments */}
                    {sim.segments.map((s) => (
                      <div
                        key={s.idx}
                        className="absolute top-0 bottom-0 rounded-xl"
                        style={{ left: `${s.leftPct}%`, width: `${s.widthPct}%` }}
                      >
                        <div className="h-full w-full bg-sky-500/20 border border-sky-400/20 flex items-center justify-center">
                          <div className="text-slate-200 font-semibold">#{s.idx}</div>
                        </div>
                      </div>
                    ))}
                    {/* overlap bands */}
                    {sim.overlaps.map((o, i) => (
                      <div
                        key={i}
                        className="absolute top-0 bottom-0"
                        style={{ left: `${o.leftPct}%`, width: `${o.widthPct}%` }}
                      >
                        <div className="h-full w-full bg-fuchsia-500/20 border-x border-fuchsia-400/30" />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-500/30 border border-sky-400/30" />
                      <span>单机画面</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 rounded-sm bg-fuchsia-500/30 border border-fuchsia-400/30" />
                      <span>融合带（{Math.round(computed.o * 100)}%｜{fmt(computed.overlapM, 2)}m｜{fmtInt(computed.overlapPxRounded)}px）</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <Card title="单机画面尺寸" icon={Ruler}>
                    <div className="text-2xl font-bold">{fmt(computed.singleWm, 2)} × {fmt(computed.singleHm, 2)}<span className="text-base font-medium text-slate-300"> m</span></div>
                    <div className="text-xs text-slate-400 mt-1">
                      分辨率：{res.w} × {res.h}（{computed.aspectText}）
                    </div>
                  </Card>

                  <Card title="叠加像素（融合带）" icon={Layers}>
                    <div className="text-2xl font-bold">{fmtInt(computed.overlapPxRounded)}<span className="text-base font-medium text-slate-300"> px</span></div>
                    <div className="text-xs text-slate-400 mt-1">相邻两台重叠的水平像素宽度</div>
                  </Card>

                  <Card title="单位亮度（照度）" icon={LampDesk}>
                    <div className="text-2xl font-bold">{fmt(computed.lux, 0)}<span className="text-base font-medium text-slate-300"> lux</span></div>
                    <div className="text-xs text-slate-400 mt-1">单机 {fmtInt(computed.lm)} lm ÷ 单机面积</div>
                  </Card>

                  <Card title="单位像素大小" icon={Ruler}>
                    <div className="text-2xl font-bold">{fmt(computed.mmPerPx, 2)}<span className="text-base font-medium text-slate-300"> mm</span></div>
                    <div className="text-xs text-slate-400 mt-1">基于单机画面宽度的像素间距</div>
                  </Card>

                  <Card title="融合后总像素宽" icon={Monitor}>
                    <div className="text-2xl font-bold">{fmtInt(computed.totalPx)}<span className="text-base font-medium text-slate-300"> px</span></div>
                    <div className="text-xs text-slate-400 mt-1">n·W − (n−1)·OverlapPx</div>
                  </Card>

                  <Card title="实际宽高比" icon={Info}>
                    <div className="text-2xl font-bold">{fmt(computed.L / computed.singleHm, 2)}<span className="text-base font-medium text-slate-300"> : 1</span></div>
                    <div className="text-xs text-slate-400 mt-1">总宽 ÷ 单机高（用于直观看屏幕比例）</div>
                  </Card>
                </div>
              </div>
            </Card>

            <Card title="公式预览" icon={Calculator}>
              <div className="text-sm text-slate-300 leading-7">
                <div className="rounded-xl bg-slate-950/30 border border-slate-700/40 p-3">
                  <div className="font-medium text-slate-200 mb-2">核心公式</div>
                  <div className="space-y-1 text-slate-300">
                    <div>单机宽 W = L / ( n − (n−1)·o )</div>
                    <div>单机高 H = W · (h_px / w_px)</div>
                    <div>融合带宽（米）= W · o</div>
                    <div>融合带像素（px）≈ w_px · o（取整用于拼接宽度）</div>
                    <div>单位亮度（lux）≈ lumens / (W·H)</div>
                    <div>单位像素大小（mm/px）= (W / w_px) · 1000</div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>

        <div className="mt-6 text-xs text-slate-500">
          提示：如果你还想加入“投射比/投射距离、屏幕增益、融合区域亮度叠加（双台/三台）”等扩展，我也可以直接在这个单文件里继续完善。
        </div>
      </div>
    </div>
  );
}
