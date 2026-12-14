import z from "zod";
import type { TTeamFormat } from "./teams";

export type TContestStatus = "UPCOMING" | "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface IContest {
  id: string;
  name: string;
  onChainAddress: string;
  format: TTeamFormat;
  size: number;
  entryFee: bigint;
  prizePool: bigint;
  startTime: Date;
  endTime: Date;
  _count: {
    contestEntries: number;
  };
  status: TContestStatus;
  createdAt: Date;
  updatedAt: Date;
}

export const joiningQuoteSchema = z.object({
  quoteId: z.uuid(),
  userId: z.uuid(),
  contestId: z.uuid(),
  teamId: z.uuid(),
  walletAddress: z.string().min(1),
  treasuryAddress: z.string().min(1),
  lamports: z.int().positive(),
  issuedAt: z.int().positive(),
  expiresAt: z.int().positive(),
  action: z.literal("JOIN_CONTEST"),
});

export type TContestJoiningQuote = z.infer<typeof joiningQuoteSchema>;
