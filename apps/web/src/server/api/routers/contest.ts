import { joiningQuoteSchema } from "@coinclash/packages";
import { TRPCError } from "@trpc/server";
import { z } from "zod/v4";
import {
	createTRPCRouter,
	protectedProcedure,
	publicProcedure,
} from "~/server/api/trpc";
import {
	generateContestJoiningQuote,
	getContestDetails,
	getContests,
	verifyContestPayment,
} from "../services/contest.service";
import { getUserByPrivyId } from "../services/user.service";

export const createJoinContestSchema = z.object({
	quote: joiningQuoteSchema,
	signature: z.string().min(1),
	base58Sign: z.string().min(1),
});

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

	joinContest: protectedProcedure
		.input(createJoinContestSchema)
		.mutation(async ({ ctx, input }) => {
			const user = await getUserByPrivyId(ctx.user.user_id);

			if (!user) {
				throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
			}

			const contestEntryId = await verifyContestPayment({
				base58Sign: input.base58Sign,
				quote: input.quote,
				signature: input.signature,
				userId: user.id,
			});

			return contestEntryId;
		}),

	getContestById: publicProcedure
		.input(z.object({ contestId: z.uuid() }))
		.query(async ({ input }) => {
			return await getContestDetails({ contestId: input.contestId });
		}),
});
