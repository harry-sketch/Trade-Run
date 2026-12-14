import { api } from "~/trpc/react";
import { useTradeWallet } from "./useTradeWallet";

export const useMyTeams = () => {
	const { isConnected, ready } = useTradeWallet();

	const isAuth = ready && isConnected;

	const {
		data: teams,
		isLoading: isTeamsLoading,
		isError: isTeamsError,
		refetch: refetchTeams,
	} = api.team.getMyTeams.useQuery(undefined, { enabled: isAuth });

	return { teams, isTeamsError, isTeamsLoading, refetchTeams };
};
