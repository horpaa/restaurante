import { cn } from "@/lib/utils"

type Props = { stock: number; stockMinimo: number }

export function StockBadge({ stock, stockMinimo }: Props) {
  const agotado = stock === 0
  const bajo = stock > 0 && stock <= stockMinimo
  const ok = stock > stockMinimo

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        agotado && "bg-red-100 text-red-700",
        bajo && "bg-yellow-100 text-yellow-700",
        ok && "bg-green-100 text-green-700"
      )}
    >
      {agotado ? "Agotado" : bajo ? `Bajo (${stock})` : stock}
    </span>
  )
}
