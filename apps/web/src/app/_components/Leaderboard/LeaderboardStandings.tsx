import { useLeaderboard } from "~/app/_hooks/useLeaderboard";
import { useMyTeams } from "../../_hooks/useMyTeams";
import LeaderboardLoading from "./LeaderboardLoading";
import LeaderboardPodium from "./LeaderboardPodium";
import LeaderboardRankings from "./LeaderboardRankings";

const LeaderboardStandings = ({ contestId }: { contestId: string }) => {
	const { data, isError, isLoading, refetch } = useLeaderboard(contestId);

	const { isTeamsError, teams, refetchTeams } = useMyTeams();

	const teamIds = teams?.map(({ id }) => id);

	const uniqueTeamIds = new Set(teamIds);

	const isLeaderboardLoading = isLoading;
	const isLeaderboardError = isError;

	const rankings =
		data?.map((l) => ({
			...l,
			isMyTeam: uniqueTeamIds.has(l.teamId),
		})) ?? [];

	const topRankings = rankings.slice(0, 3);

	if (isLeaderboardLoading) {
		return <LeaderboardLoading />;
	}

	if (isLeaderboardError) {
		return (
			<div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900/30 p-6 text-center">
				<h3 className="text-base font-semibold text-zinc-100">
					Failed to load leaderboard
				</h3>

				<p className="mt-2 max-w-xs text-sm text-zinc-500">
					Something went wrong while fetching contest rankings. Please try
					again.
				</p>

				<button
					className="mt-5 cursor-pointer rounded-lg border border-lime-400/30 bg-lime-400/10 px-5 py-2 text-sm font-semibold text-lime-400 transition-colors hover:bg-lime-400/20"
					onClick={() => {
						if (isError) void refetch();
						if (isTeamsError) void refetchTeams();
					}}
					type="button"
				>
					Try Again
				</button>
			</div>
		);
	}

	if (rankings.length === 0) {
		return (
			<div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 p-6 text-center">
				<h3 className="font-semibold text-zinc-100">No participants yet</h3>

				<p className="mt-2 text-sm text-zinc-500">
					Rankings will appear once teams join this contest.
				</p>
			</div>
		);
	}

	return (
		<div>
			<LeaderboardPodium topRankings={topRankings} />
			<LeaderboardRankings rankings={rankings} />
		</div>
	);
};

export default LeaderboardStandings;
