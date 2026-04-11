-- AlterTable
ALTER TABLE "Producto" ADD COLUMN     "descripcion" TEXT,
ADD COLUMN     "enMenu" BOOLEAN NOT NULL DEFAULT false;
