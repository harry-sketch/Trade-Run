import { db } from "../../db";

export const getContestLeaderboard = async ({
	contestId,
}: {
	contestId: string;
}) => {
	const contestEntries = await db.contestEntry.findMany({
		include: {
			team: {
				select: {
					id: true,
					name: true,
					coinGeckoIds: true,
					format: true,
					userId: true,
				},
			},
		},
		orderBy: [{ totalPoints: "desc" }, { joinedAt: "asc" }, { id: "asc" }],
		where: {
			contestId,
		},
	});

	return contestEntries;
};
