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
