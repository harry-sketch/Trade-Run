import { api } from "../../trpc/react";

export const useJoinContest = () => {
	const {
		mutateAsync: joinContest,
		isPending: isJoiningContestLoading,
		isError: isJoiningContestError,
	} = api.contest.joinContest.useMutation();

	return { joinContest, isJoiningContestLoading, isJoiningContestError };
};
