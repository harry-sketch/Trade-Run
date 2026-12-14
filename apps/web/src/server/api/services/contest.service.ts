import {
	type TContestJoiningQuote,
	TEAM_FORMAT_CONFIG,
} from "@coinclash/packages";
import { env } from "../../../env";
import { signPaymentQuote } from "../lib/lib";
import {
	fetchContests,
	getContestById,
	getContestEntry,
} from "../modules/contest.repository";
import { getTeamById } from "../modules/team.repository";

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
