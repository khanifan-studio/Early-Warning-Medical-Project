import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  fetchTopDiseases,
  fetchTopDiseasesByDivision,
  type TopDisease,
  type DivisionBucket,
} from "../../services/dashboardApi";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  CartesianGrid,
  LabelList,
} from "recharts";

interface Props {
  limit?: number;
  height?: number;
}

/* ===== Palet warna ===== */
function hslToHex(h: number, s: number, l: number): string {
  const _s = s / 100, _l = l / 100;
  const c = (1 - Math.abs(2 * _l - 1)) * _s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = _l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
function makeGreenShades(n: number): string[] {
  if (n <= 0) return [];
  const H = 150, S = 45, L_START = 22, L_END = 68;
  if (n === 1) return [hslToHex(H, S, L_START)];
  return Array.from({ length: n }, (_ , i) => {
    const t = i / (n - 1);
    const l = L_START + t * (L_END - L_START);
    return hslToHex(H, S, l);
  });
}
function ellipsis(s: string, max = 26) {
  if (!s) return s;
  return s.length <= max ? s : s.slice(0, max - 1) + "…";
}

/* ===== Tipe lokal ===== */
type Mode = "all" | "pak";

/** BE menambahkan disease_label, jadi extend tipe TopDisease di lokal */
type TopDiseaseWithLabel = TopDisease & {
  disease_label?: string | null;
};

const TopDiseasesChart: React.FC<Props> = ({ limit = 10, height = 180 }) => {
  const [mode, setMode] = useState<Mode>("all");
  const [data, setData] = useState<TopDiseaseWithLabel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // tooltip
  const [barTip, setBarTip] = useState<{ x: number; y: number; name: string; value: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const seqRef = useRef(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const clearTip = () => {
    seqRef.current++;
    setBarTip(null);
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  // tinggi chart
  const H = Math.max(height ?? 180, 460);

  /* ===== Fetch ===== */
  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        if (mode === "pak") {
          // Ambil lebar lalu merge supaya filter PAK cukup data
          const cap = 50;
          const [overall, byDivBuckets] = await Promise.all([
            fetchTopDiseases(cap),              // TopDisease[] (tanpa division)
            fetchTopDiseasesByDivision(cap),    // DivisionBucket[]
          ]);

          // gabungkan count per disease_id
          const map = new Map<number, TopDiseaseWithLabel>();

          const addOverall = (r: TopDiseaseWithLabel) => {
            const id = Number(r?.disease_id);
            if (!id) return;
            const prev = map.get(id);
            map.set(id, {
              disease_id: id,
              disease_name: r?.disease_name ?? prev?.disease_name ?? "",
              disease_label: r?.disease_label ?? prev?.disease_label ?? null,
              count: (prev?.count ?? 0) + (Number(r?.count) || 0),
            });
          };

          const addBucket = (bucket: DivisionBucket) => {
            (bucket?.top_diseases ?? []).forEach((r) => {
              // r kemungkinan punya disease_label dari BE; kita treat sebagai unknown & merge aman:
              const entry = r as unknown as TopDiseaseWithLabel;
              addOverall(entry);
            });
          };

          overall.forEach(addOverall);
          byDivBuckets.forEach(addBucket);

          const merged = Array.from(map.values());
          if (alive) setData(merged);
        } else {
          const res = await fetchTopDiseases(limit);
          // cast aman: BE bisa mengirim disease_label, kalau tidak ada tetap ok
          const casted = (res as TopDisease[]).map((r) => r as TopDiseaseWithLabel);
          if (alive) setData(casted);
        }
      } catch (e: unknown) {
        if (axios.isAxiosError(e)) setError(e.response?.data?.error ?? e.message);
        else setError("Gagal memuat data");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [limit, mode]);

  /* ===== Lifecycle untuk tooltip ===== */
  useEffect(() => {
    const clear = () => clearTip();
    window.addEventListener("scroll", clear, true);
    window.addEventListener("resize", clear);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("scroll", clear, true);
      window.removeEventListener("resize", clear);
      window.removeEventListener("blur", clear);
    };
  }, []);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const { clientX: x, clientY: y } = e;
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) {
        clearTip();
      }
    };
    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  useEffect(() => () => { if (rafRef.current != null) cancelAnimationFrame(rafRef.current); }, []);
  useEffect(() => { setBarTip(null); }, [data]);

  /* ===== Data untuk chart ===== */
  const filteredData = useMemo<TopDiseaseWithLabel[]>(() => {
    if (mode === "all") {
      return data.slice(0, limit);
    }
    const pakOnly = data.filter(
      (d) => String(d?.disease_label ?? "").trim().toUpperCase() === "PAK"
    );
    pakOnly.sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
    return pakOnly.slice(0, limit);
  }, [data, mode, limit]);

  const PALETTE = useMemo(() => makeGreenShades(filteredData.length), [filteredData.length]);

  // Button style helper: aktif = hijau (sama seperti PAK), non-aktif = putih — tombol dirapatkan (gap-1)
  const btnCls = (active: boolean) =>
    `px-3 py-1 rounded-md text-sm border transition ${
      active ? "bg-emerald-600 text-white border-emerald-600" : "bg-white border-gray-200"
    }`;

  /* ===== Render ===== */
  return (
    <div className="rounded-xl bg-white shadow-sm ring-1 ring-black/5 p-4 w-full h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-lg sm:text-xl font-semibold tracking-wide" style={{ color: "#000000" }}>
          {mode === "pak" ? "Frequent PAK" : "Top 10 Diseases"}
        </h1>

        {/* Switch All / PAK — dirapatkan dengan gap-1 */}
        <div className="flex gap-1">
          <button className={btnCls(mode === "all")} onClick={() => setMode("all")}>
            All
          </button>
          <button className={btnCls(mode === "pak")} onClick={() => setMode("pak")}>
            PAK
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 relative"
        onMouseLeave={clearTip}
        onPointerLeave={clearTip}
        onMouseMoveCapture={clearTip}
      >
        {loading && <div className="text-xs text-gray-600">Loading chart…</div>}
        {error && !loading && <div className="text-xs text-red-600">{error}</div>}
        {!loading && !error && filteredData.length === 0 && (
          <div className="text-xs text-gray-600">Belum ada data.</div>
        )}

        {!loading && !error && filteredData.length > 0 && (
          <ResponsiveContainer width="100%" height={H}>
            <BarChart
              data={filteredData}
              margin={{ top: 32, right: 16, left: 8, bottom: 84 }}
              barCategoryGap="0%"
              onMouseLeave={clearTip}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.22} />
              <XAxis
                dataKey="disease_name"
                tick={{ fontSize: 12 }}
                interval={0}
                angle={-30}
                textAnchor="end"
                height={72}
                tickMargin={12}
                tickFormatter={(v) => ellipsis(String(v), 26)}
              />
              <YAxis domain={[0, (max: number) => Math.ceil(max * 1.25)]} allowDecimals={false} />

              <Bar
                dataKey="count"
                barSize={70}
                radius={[8, 8, 0, 0]}
                isAnimationActive={false}
                style={{ cursor: "default" }}
                onMouseMove={(entry, _index, e) => {
                  // Hindari 'any': gunakan payload strong-typed & ambil clientX/Y dari MouseEvent/React mouse event
                  const native = (e as React.MouseEvent)?.nativeEvent as MouseEvent | undefined;
                  const mx = native?.clientX ?? 0;
                  const my = native?.clientY ?? 0;

                  if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
                  const mySeq = ++seqRef.current;
                  rafRef.current = requestAnimationFrame(() => {
                    if (mySeq !== seqRef.current) return;
                    const payload = entry?.payload as TopDiseaseWithLabel | undefined;
                    setBarTip({
                      x: mx,
                      y: my,
                      name: payload?.disease_name ?? "",
                      value: payload?.count ?? 0,
                    });
                  });
                }}
                onMouseLeave={clearTip}
              >
                {filteredData.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i]} />
                ))}
                <LabelList dataKey="count" position="top" offset={12} className="text-[11px]" />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}

        {barTip && (
          <div
            className="pointer-events-none fixed z-50 rounded border border-gray-200 bg-white/95 px-2 py-1 text-xs shadow"
            style={{ left: barTip.x + 12, top: barTip.y + 12 }}
          >
            <div className="font-medium">{barTip.name}</div>
            <div>Count: {barTip.value}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TopDiseasesChart;
