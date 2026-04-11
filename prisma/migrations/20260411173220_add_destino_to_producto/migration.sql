-- CreateEnum
CREATE TYPE "Destino" AS ENUM ('COCINA', 'BARRA');

-- AlterTable
ALTER TABLE "Producto" ADD COLUMN     "destino" "Destino" NOT NULL DEFAULT 'COCINA';
