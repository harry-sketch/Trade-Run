import { api } from "../../trpc/react";

export const useContestJoiningQuote = () => {
	const {
		isPending: isGeneratingQuote,
		mutateAsync: generateJoiningQuote,
		isError: isGeneratingError,
	} = api.contest.generateJoiningQuote.useMutation();

	return { isGeneratingQuote, generateJoiningQuote, isGeneratingError };
};
