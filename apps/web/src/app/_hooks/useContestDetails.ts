import { api } from "../../trpc/react";

export const useContestDetails = (contestId: string) => {
	return api.contest.getContestById.useQuery({ contestId });
};
