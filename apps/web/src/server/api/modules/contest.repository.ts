import {
	type TContestJoiningQuote,
	TEAM_FORMAT_CONFIG,
} from "@coinclash/packages";
import { db } from "../../db";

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
