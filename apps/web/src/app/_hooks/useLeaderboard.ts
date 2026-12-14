import { api } from "../../trpc/react";

export const useLeaderboard = (contestId: string) => {
	return api.leaderboard.getLeaderboard.useQuery({ contestId });
};
