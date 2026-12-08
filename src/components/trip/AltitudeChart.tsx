import { Area, AreaChart, CartesianGrid, ReferenceDot, XAxis, YAxis } from 'recharts';
import { translator } from '@/lib/i18n';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';

/**
 * The altitude profile (shadcn Chart on Recharts): one series, the stops in order along
 * the bottom, metres up the side, the highest point marked. Hover shows each stop.
 * The page keeps a table of the same numbers for screen readers and print.
 */
export type Stop = { location: string; altitude: number };


export default function AltitudeChart({ stops, lang }: { stops: Stop[]; lang?: string }) {
  const t = translator(lang);
  const num = lang && lang !== 'en' ? lang : 'en-US';
  const m = (n: number) => `${n.toLocaleString(num)} m`;
  const config = { altitude: { label: t('Altitude'), color: 'var(--color-brand)' } } satisfies ChartConfig;
  // Index as the x key: a route can pass the same place twice (Kathmandu … Kathmandu).
  const data = stops.map((s, i) => ({ ...s, i }));
  const top = data.reduce((a, b) => (b.altitude > a.altitude ? b : a));
  const low = Math.min(...data.map((d) => d.altitude));
  const pad = Math.max(100, (top.altitude - low) * 0.15);
  const domain = [Math.max(0, Math.floor((low - pad) / 100) * 100), Math.ceil((top.altitude + pad) / 100) * 100];

  return (
    <ChartContainer config={config} className="aspect-auto h-[260px] w-full md:h-[300px]" aria-hidden="true">
      <AreaChart data={data} margin={{ top: 28, right: 12, left: 4, bottom: 4 }}>
        <defs>
          <linearGradient id="alt-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-altitude)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--color-altitude)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="0" />
        <XAxis
          dataKey="i"
          type="number"
          domain={[0, data.length - 1]}
          ticks={data.map((d) => d.i)}
          tickFormatter={(i: number) => {
            const name = data[i]?.location ?? '';
            return name.length > 12 ? `${name.slice(0, 11)}…` : name;
          }}
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          interval="preserveStartEnd"
          minTickGap={12}
          fontSize={12}
        />
        <YAxis domain={domain} tickFormatter={(v: number) => `${(v / 1000).toLocaleString(num, { maximumFractionDigits: 1 })}k`} tickLine={false} axisLine={false} width={36} fontSize={12} />
        <ChartTooltip
          cursor={{ stroke: 'var(--color-ink-2)', strokeDasharray: '3 3' }}
          content={({ active, payload }) => {
            const p = active && payload?.[0]?.payload as (Stop & { i: number }) | undefined;
            if (!p) return null;
            return (
              <div className="rounded-xl bg-background px-3 py-2 text-[13px] shadow-[0_8px_24px_-8px_rgb(27_23_18/0.3)] ring-1 ring-foreground/8">
                <p className="font-semibold text-ink">{p.location}</p>
                <p className="text-ink-2 tabular-nums">{m(p.altitude)}</p>
              </div>
            );
          }}
        />
        <Area dataKey="altitude" type="monotone" stroke="var(--color-altitude)" strokeWidth={2} fill="url(#alt-fill)" dot={{ r: 3.5, fill: 'var(--color-background)', strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
        <ReferenceDot
          x={top.i}
          y={top.altitude}
          r={5}
          fill="var(--color-altitude)"
          stroke="var(--color-background)"
          strokeWidth={2}
          label={{ value: `${top.location} ${m(top.altitude)}`, position: top.i === 0 ? 'right' : top.i === data.length - 1 ? 'left' : 'top', offset: 10, fontSize: 12, fontWeight: 600, fill: 'var(--color-ink)' }}
        />
      </AreaChart>
    </ChartContainer>
  );
}
