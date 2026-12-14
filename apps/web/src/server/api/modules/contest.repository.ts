import {
	type TContestJoiningQuote,
	TEAM_FORMAT_CONFIG,
} from "@coinclash/packages";
import { z } from "zod";
import { env } from "~/env";
import { db } from "../../db";

export const tokenPriceSchema = z.object({
	usd: z.number().positive(),
	last_updated_at: z.number().int().positive(),
});

export const tokenPricesSchema = z.record(z.string(), tokenPriceSchema);

export type TTokenPrices = z.infer<typeof tokenPricesSchema>;

export const fetchContests = async () => {
	const contests = await db.contest.findMany({
		orderBy: { startTime: "asc" },
		include: {
			_count: {
				select: { contestEntries: true },
			},
		},
	});

	return contests;
};

export const getContestById = async (contestId: string) => {
	return await db.contest.findUnique({
		include: {
			_count: {
				select: {
					contestEntries: true,
				},
			},
		},
		where: {
			id: contestId,
		},
	});
};

export const getContestEntry = async ({
	contestId,
	teamId,
}: {
	contestId: string;
	teamId: string;
}) => {
	return await db.contestEntry.findUnique({
		select: {
			id: true,
		},

		where: {
			teamId_contestId: {
				teamId,
				contestId,
			},
		},
	});
};

export const createContestEntryWithTransaction = async ({
	base58Sign,
	quote,
	transactionTime,
}: {
	quote: TContestJoiningQuote;
	base58Sign: string;
	transactionTime: number;
}) => {
	return await db.$transaction(
		async ({ contest, team, contestEntry, transaction }) => {
			const [contestData, teamData, existingEntry] = await Promise.all([
				contest.findUnique({
					where: {
						id: quote.contestId,
					},
					include: {
						_count: {
							select: {
								contestEntries: true,
							},
						},
					},
				}),

				team.findUnique({
					where: {
						id: quote.teamId,
					},
					include: {
						transaction: {
							select: {
								status: true,
							},
						},
					},
				}),

				contestEntry.findUnique({
					where: {
						teamId_contestId: {
							teamId: quote.teamId,
							contestId: quote.contestId,
						},
					},
				}),
			]);

			if (!contestData) {
				throw new Error("Contest not found");
			}

			if (!teamData) {
				throw new Error("Team not found");
			}

			if (teamData.userId !== quote.userId) {
				throw new Error("Unauthorized team");
			}

			if (teamData.transaction?.status !== "CONFIRMED") {
				throw new Error("Team payment not confirmed");
			}

			if (
				contestData.status === "CANCELLED" ||
				contestData.status === "COMPLETED" ||
				Date.now() >= contestData.endTime.getTime()
			) {
				throw new Error("Contest is closed");
			}

			if (transactionTime >= contestData.startTime.getTime()) {
				throw new Error("Payment received after contest started");
			}

			if (contestData._count.contestEntries >= contestData.size) {
				throw new Error("Contest is full");
			}

			if (contestData.format !== teamData.format) {
				throw new Error("Invalid team format");
			}

			const { tokenLimit } = TEAM_FORMAT_CONFIG[contestData.format];

			if (teamData.coinGeckoIds.length !== tokenLimit) {
				throw new Error("Incomplete team");
			}

			if (existingEntry) {
				throw new Error("Team already joined");
			}

			if (contestData.entryFee !== BigInt(quote.lamports)) {
				throw new Error("Contest entry fee mismatch");
			}

			const createdContestEntry = await contestEntry.create({
				data: {
					contestId: quote.contestId,
					teamId: quote.teamId,
					joinedAt: new Date(transactionTime),
				},
			});

			await transaction.create({
				data: {
					contestEntryId: createdContestEntry.id,
					type: "CONTEST_JOINING",
					status: "CONFIRMED",
					lamports: BigInt(quote.lamports),
					userId: quote.userId,
					confirmationTimeStamp: new Date(transactionTime),
					signature: base58Sign,
				},
			});

			return createdContestEntry.id;
		},
		{
			isolationLevel: "Serializable",
		},
	);
};

export const getContestsReadyToStart = async () => {
	const now = new Date();

	const upcomingContests = await db.contest.findMany({
		where: {
			status: "UPCOMING",
			startTime: { lte: now },
			endTime: { gt: now },
		},
	});

	return upcomingContests;
};

export const getContestParticipatingTokens = async (contestId: string) => {
	const contestTokensids = await db.contestEntry.findMany({
		select: {
			team: {
				select: {
					coinGeckoIds: true,
				},
			},
		},
		where: {
			contestId,
		},
	});

	const tokenIds = contestTokensids.flatMap(
		({ team: { coinGeckoIds } }) => coinGeckoIds,
	);

	return [...new Set(tokenIds)];
};

export const fetchTokenPrices = async (coinGeckoIds: string[]) => {
	if (coinGeckoIds.length === 0) return {};

	const params = new URLSearchParams({
		ids: coinGeckoIds.join(","),
		vs_currencies: "usd",
		include_last_updated_at: "true",
		precision: "full",
	});

	const resp = await fetch(
		`${env.COINGECKO_API_URL}/simple/price?${params.toString()}`,
		{
			headers: {
				"x-cg-pro-api-key": env.COINGECKO_API_KEY,
			},
		},
	);

	if (!resp.ok) {
		throw new Error(`Error in API ${resp.status}`);
	}

	const data = await resp.json();

	const parsedData = tokenPricesSchema.parse(data);

	const missingTokenIds = coinGeckoIds.filter((id) => !parsedData[id]);

	if (missingTokenIds.length > 0) {
		throw new Error(`Missing token prices: ${missingTokenIds.join(", ")}`);
	}

	const nowInSeconds = Math.floor(Date.now() / 1000);

	const staleTokenIds = coinGeckoIds.filter((id) => {
		const lastUpdatedTime = parsedData[id]?.last_updated_at;

		if (!lastUpdatedTime) return true;

		const diff = nowInSeconds - lastUpdatedTime;

		if (diff > 60) return true;

		return false;
	});

	if (staleTokenIds.length > 0) {
		throw new Error(`Stale Tokens ${staleTokenIds.join(", ")}`);
	}

	return parsedData;
};

export const saveContestStartingPrices = async ({
	contestId,
	tokenPrices,
}: {
	contestId: string;
	tokenPrices: TTokenPrices;
}) => {
	const capturedAt = new Date();

	const modifiedData = Object.entries(tokenPrices).map(([key, value]) => ({
		contestId,
		coinGeckoId: key,
		startPrice: value.usd,
		startPriceCapturedAt: capturedAt,
	}));

	const result = await db.$transaction(async (tx) => {
		await tx.contestToken.createMany({
			data: modifiedData,
			skipDuplicates: true,
		});

		const updatedContest = await tx.contest.updateMany({
			data: {
				status: "ACTIVE",
			},
			where: {
				id: contestId,
				status: "UPCOMING",
				startTime: { lte: capturedAt },
				endTime: { gt: capturedAt },
			},
		});

		if (updatedContest.count === 0) {
			throw new Error(`Failed to activate contest:${contestId}`);
		}

		return updatedContest.count;
	});

	return result;
};

export const cancelContest = async (contestId: string) => {
	return await db.contest.updateMany({
		data: { status: "CANCELLED" },
		where: { id: contestId, status: "UPCOMING" },
	});
};

export const getContestsReadyToComplete = async () => {
	const now = new Date();
	return await db.contest.findMany({
		where: { status: "ACTIVE", endTime: { lt: now } },
	});
};

export const getContestStartingPrices = async (contestId: string) => {
	return await db.contestToken.findMany({
		select: {
			id: true,
			coinGeckoId: true,
			startPrice: true,
			startPriceCapturedAt: true,
		},
		where: { contestId },
	});
};

export const getContestParticipatingTeams = async (contestId: string) => {
	return await db.contestEntry.findMany({
		select: {
			id: true,
			teamId: true,
			team: { select: { coinGeckoIds: true } },
		},
		where: { contestId },
	});
};
