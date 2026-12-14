import { TRPCError } from "@trpc/server";
import z from "zod";
import {
	createTRPCRouter,
	protectedProcedure,
	publicProcedure,
} from "~/server/api/trpc";
import {
	generateContestJoiningQuote,
	getContests,
} from "../services/contest.service";
import { getUserByPrivyId } from "../services/user.service";

export const contestRouter = createTRPCRouter({
	getContests: publicProcedure.query(async () => {
		return await getContests();
	}),
	generateJoiningQuote: protectedProcedure
		.input(
			z.object({
				contestId: z.string(),
				teamId: z.string(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const { contestId, teamId } = input;
			const { user } = ctx;
			const dbUser = await getUserByPrivyId(user.user_id);

			if (!dbUser?.walletAddress) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "address not found",
				});
			}

			return await generateContestJoiningQuote({
				contestId,
				teamId,
				userId: dbUser.id,
				walletAddress: dbUser.walletAddress,
			});
		}),
});
