"use client"

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts"

type Producto = { nombre: string; cantidad: number; ingresos: number }

export function TopProductosChart({ data }: { data: Producto[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-8">Sin datos</p>
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(200, data.length * 36)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 48, left: 0, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis
          dataKey="nombre"
          type="category"
          width={140}
          tick={{ fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          formatter={(v, name) => [
            name === "cantidad" ? `${Number(v)} unid.` : `$${Number(v).toFixed(2)}`,
            name === "cantidad" ? "Vendidos" : "Ingresos",
          ]}
          contentStyle={{ borderRadius: 8, fontSize: 13 }}
        />
        <Bar dataKey="cantidad" fill="#2563eb" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
