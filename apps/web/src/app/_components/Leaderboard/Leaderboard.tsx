"use client";

import { useContestDetails } from "~/app/_hooks/useContestDetails";
import LeaderboardStandings from "./LeaderboardStandings";
import LeaderboardSummary from "./LeaderboardSummary";

interface Props {
	contestId: string;
}

const Leaderboard = ({ contestId }: Props) => {
	const { data: contest, isLoading, isError } = useContestDetails(contestId);

	if (isLoading) return <div>Loading...</div>;

	if (isError || !contest) {
		return <div>Failed to load contest</div>;
	}

	return (
		<div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
			<div>
				<h1 className="text-2xl font-bold text-zinc-100">Leaderboard</h1>

				<p className="mt-1 text-sm text-zinc-500">
					Track team performance and contest rankings.
				</p>
			</div>

			<LeaderboardSummary contest={contest} />

			<LeaderboardStandings contestId={contestId} />
		</div>
	);
};

export default Leaderboard;
