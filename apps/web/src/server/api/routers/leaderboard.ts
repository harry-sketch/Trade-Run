import z from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { getLeaderboard } from "../services/leaderboard.service";

export const leaderboardRouter = createTRPCRouter({
	getLeaderboard: publicProcedure
		.input(z.object({ contestId: z.string() }))
		.query(async ({ input }) => {
			return getLeaderboard({ contestId: input.contestId });
		}),
});
