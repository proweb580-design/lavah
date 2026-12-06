-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "number" SERIAL NOT NULL,
ADD COLUMN     "providerTime" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Payment_number_key" ON "Payment"("number");
