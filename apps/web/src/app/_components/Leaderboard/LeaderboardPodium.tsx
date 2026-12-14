import type { ILeaderboardEntry } from "@coinclash/packages";

interface Props {
	topRankings: ILeaderboardEntry[];
}

const LeaderboardPodium = ({ topRankings }: Props) => {
	return (
		<div>
			<h2 className="mb-4 text-sm font-semibold text-zinc-100">
				Top Performers
			</h2>

			<div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
				{topRankings.map(({ id, name, points, rank }) => (
					<div
						className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center sm:p-5 ${
							rank === 1
								? "min-h-52 border-yellow-400/30 bg-yellow-400/5"
								: "min-h-44 border-zinc-800 bg-zinc-900/30"
						}`}
						key={id}
					>
						<div
							className={`flex size-10 items-center justify-center rounded-full text-lg font-bold sm:size-12 ${
								rank === 1
									? "bg-yellow-400/10 text-yellow-400"
									: rank === 2
										? "bg-zinc-400/10 text-zinc-300"
										: "bg-orange-400/10 text-orange-400"
							}`}
						>
							#{rank}
						</div>

						<h3 className="mt-3 max-w-full truncate text-xs font-semibold text-zinc-100 sm:text-sm">
							{name}
						</h3>

						<p className="mt-3 text-2xl font-bold text-zinc-100">{points}</p>

						<p className="text-xs text-zinc-500">Points</p>
						{/* 
            <p className="mt-2 text-xs font-medium text-lime-400">
              +{team.performance.toFixed(1)}%
            </p> */}
					</div>
				))}
			</div>
		</div>
	);
};

export default LeaderboardPodium;
