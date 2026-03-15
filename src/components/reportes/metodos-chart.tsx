"use client"

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts"

type MetodoDato = { metodo: string; total: number; ordenes: number }

const COLORS = ["#16a34a", "#2563eb", "#d97706"]
const LABELS: Record<string, string> = {
  EFECTIVO: "Efectivo",
  TARJETA: "Tarjeta",
  MIXTO: "Mixto",
}

export function MetodosChart({ data }: { data: MetodoDato[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-8">Sin datos</p>
  }

  const chartData = data.map((d) => ({ ...d, name: LABELS[d.metodo] ?? d.metodo }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={chartData}
          dataKey="total"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={80}
          label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
          labelLine={false}
        >
          {chartData.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(v) => [`$${Number(v).toFixed(2)}`, "Total"]}
          contentStyle={{ borderRadius: 8, fontSize: 13 }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
