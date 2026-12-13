ALTER TABLE "Contest"
RENAME COLUMN "creationTxSignature" TO "onChainAddress";

ALTER INDEX "Contest_creationTxSignature_key"
RENAME TO "Contest_onChainAddress_key";