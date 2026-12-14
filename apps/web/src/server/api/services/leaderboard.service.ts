import { getContestLeaderboard } from "../modules/leaderboard.repository";

export const getLeaderboard = async ({ contestId }: { contestId: string }) => {
	const result = await getContestLeaderboard({ contestId });

	const data = result.map((d, i) => ({
		id: d.id,
		teamId: d.teamId,
		rank: i + 1,
		name: d.team.name,
		points: d.totalPoints,
		format: d.team.format,
	}));

	return data;
};
