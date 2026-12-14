import {
	type TContestJoiningQuote,
	TEAM_FORMAT_CONFIG,
} from "@coinclash/packages";
import { Prisma } from "../../../../generated/prisma";
import { env } from "../../../env";
import { signPaymentQuote, verifySolanaPayment } from "../lib/lib";
import {
	cancelContest,
	createContestEntryWithTransaction,
	fetchContests,
	fetchTokenPrices,
	getContestById,
	getContestEntry,
	getContestParticipatingTeams,
	getContestParticipatingTokens,
	getContestStartingPrices,
	getContestsReadyToStart,
	saveContestStartingPrices,
} from "../modules/contest.repository";
import { getTeamById } from "../modules/team.repository";
import { getTransactionBySignature } from "../modules/transaction.repository";

export type TContestTokenScore = {
	id: string;
	coinGeckoId: string;
	endPrice: number;
	endPriceCapturedAt: Date;
	points: number;
};

export const getContests = async () => {
	return await fetchContests();
};

export const generateContestJoiningQuote = async ({
	contestId,
	teamId,
	userId,
	walletAddress,
}: {
	userId: string;
	teamId: string;
	contestId: string;
	walletAddress: string;
}) => {
	const [contest, team, contestEntry] = await Promise.all([
		getContestById(contestId),
		getTeamById(teamId),
		getContestEntry({ contestId, teamId }),
	]);

	if (!contest) {
		throw new Error("Contest not found");
	}

	const { tokenLimit } = TEAM_FORMAT_CONFIG[contest.format];

	if (!team) {
		throw new Error("Team not found");
	}

	if (userId !== team.userId) {
		throw new Error("Unauthorized");
	}

	if (team.transaction?.status !== "CONFIRMED") {
		throw new Error("Team payment not confirmed");
	}

	if (contest.status !== "UPCOMING") {
		throw new Error("Contest is not open");
	}

	const now = Date.now();

	if (now >= contest.startTime.getTime()) {
		throw new Error("Contest has already started");
	}

	if (contest.format !== team.format) {
		throw new Error("Invalid team format");
	}

	if (tokenLimit !== team.coinGeckoIds.length) {
		throw new Error("Incomplete team");
	}

	if (contestEntry?.id) {
		throw new Error("Team already joined");
	}

	if (contest._count.contestEntries >= contest.size) {
		throw new Error("Contest is full");
	}

	if (
		contest.entryFee <= 0n ||
		contest.entryFee > BigInt(Number.MAX_SAFE_INTEGER)
	) {
		throw new Error("Invalid contest entry fee");
	}

	const quoteId = crypto.randomUUID();

	const contestQuote: TContestJoiningQuote = {
		quoteId,
		action: "JOIN_CONTEST",
		contestId,
		userId,
		teamId,
		walletAddress,
		treasuryAddress: env.TREASURY_WALLET_ADDRESS,
		lamports: Number(contest.entryFee),
		issuedAt: now,
		expiresAt: Math.min(contest.startTime.getTime(), now + 5 * 60 * 1000),
	};

	const signature = signPaymentQuote(contestQuote);

	return { signature, contestQuote };
};

export const verifyContestPayment = async ({
	base58Sign,
	quote,
	signature,
	userId,
}: {
	userId: string;
	quote: TContestJoiningQuote;
	signature: string;
	base58Sign: string;
}) => {
	const transactionTime = await verifySolanaPayment({
		base58Sign,
		quote,
		signature,
		userId,
	});

	const dbTxns = await getTransactionBySignature(base58Sign);

	if (dbTxns) {
		if (
			dbTxns.userId === userId &&
			dbTxns.status === "CONFIRMED" &&
			dbTxns.type === "CONTEST_JOINING" &&
			dbTxns.contestEntryId &&
			dbTxns.contestEntry?.contestId === quote.contestId &&
			dbTxns.contestEntry.teamId === quote.teamId
		) {
			return dbTxns.contestEntryId;
		} else {
			throw new Error("Invalid existing transaction");
		}
	}

	try {
		const contestEntryId = await createContestEntryWithTransaction({
			base58Sign,
			quote,
			transactionTime,
		});

		return contestEntryId;
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			const dbTxns = await getTransactionBySignature(base58Sign);

			if (dbTxns) {
				if (
					dbTxns.userId === userId &&
					dbTxns.status === "CONFIRMED" &&
					dbTxns.type === "CONTEST_JOINING" &&
					dbTxns.contestEntryId &&
					dbTxns.contestEntry?.contestId === quote.contestId &&
					dbTxns.contestEntry.teamId === quote.teamId
				) {
					return dbTxns.contestEntryId;
				} else {
					throw new Error("Invalid existing transaction");
				}
			}
		}
		throw error;
	}
};

export const getContestDetails = async ({
	contestId,
}: {
	contestId: string;
}) => {
	const contest = await getContestById(contestId);

	if (!contest) {
		throw new Error("Contest Not Found");
	}

	return contest;
};

export const activateReadyContests = async () => {
	const readyContests = await getContestsReadyToStart();

	for (const readyContest of readyContests) {
		try {
			const readyContestId = readyContest.id;

			const coinGeckoIds = await getContestParticipatingTokens(readyContestId);

			if (coinGeckoIds.length === 0) {
				await cancelContest(readyContestId);
				continue;
			}

			const tokenPrices = await fetchTokenPrices(coinGeckoIds);

			await saveContestStartingPrices({
				contestId: readyContestId,
				tokenPrices,
			});
		} catch (error) {
			console.log(error, readyContest.id);
		}
	}
};

export const calculateTokenPoints = ({
	endPrice,
	startPrice,
}: {
	startPrice: number;
	endPrice: number;
}) => {
	if (startPrice <= 0) {
		throw new Error("Starting price must be greater than zero");
	}

	if (!Number.isFinite(startPrice) || !Number.isFinite(endPrice)) {
		throw new Error("Starting and ending prices must be finite numbers");
	}

	if (endPrice < 0) {
		throw new Error("Ending price cannot be negative");
	}

	const points = Math.round((endPrice - startPrice / startPrice) * 100 * 100);

	return points;
};

export const calculateContestTokenScores = async (contestId: string) => {
	const startingPrices = await getContestStartingPrices(contestId);

	if (startingPrices.length === 0) {
		throw new Error(
			`No starting price snapshots found for contest: ${contestId}`,
		);
	}

	const capturedAt = new Date();

	const coinGeckoIds = startingPrices.map(({ coinGeckoId }) => coinGeckoId);

	const endingPrices = await fetchTokenPrices(coinGeckoIds);

	const tokenScores = startingPrices.map(({ coinGeckoId, id, startPrice }) => {
		if (startPrice === null) {
			throw new Error(`Missing starting price for token: ${coinGeckoId}`);
		}

		const endPrice = endingPrices[coinGeckoId]?.usd;

		if (endPrice === undefined) {
			throw new Error(`Missing Ending price for token: ${coinGeckoId}`);
		}

		const points = calculateTokenPoints({
			endPrice,
			startPrice: startPrice.toNumber(),
		});

		return {
			id,
			coinGeckoId,
			endPrice,
			points,
			endPriceCapturedAt: capturedAt,
		};
	});

	return tokenScores;
};

export const calculateContestTeamScores = async ({
	contestId,
	tokenScores,
}: {
	contestId: string;
	tokenScores: TContestTokenScore[];
}) => {
	const participatingTeams = await getContestParticipatingTeams(contestId);

	const tokenPointsMap = new Map<string, number>(
		tokenScores.map(({ coinGeckoId, points }) => [coinGeckoId, points]),
	);

	const teamScores = participatingTeams.map(({ id, team }) => {
		const totalPoints = team.coinGeckoIds.reduce((acc, coinGeckoId) => {
			const points = tokenPointsMap.get(coinGeckoId);

			if (points === undefined) {
				throw new Error(
					`Missing points for token ${coinGeckoId} in contest entry ${id}`,
				);
			}
			return acc + points;
		}, 0);

		return {
			id,
			totalPoints,
		};
	});

	return teamScores;
};
