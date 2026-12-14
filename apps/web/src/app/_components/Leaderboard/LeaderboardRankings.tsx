import type { ILeaderboardEntry } from "@coinclash/packages";

interface Props {
	rankings: ILeaderboardEntry[];
}

const LeaderboardRankings = ({ rankings }: Props) => {
	return (
		<div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
			<div className="flex items-center justify-between border-b border-zinc-800 p-5">
				<h2 className="font-semibold text-zinc-100">Overall Rankings</h2>

				<span className="flex items-center gap-2 text-xs text-zinc-500">
					<span className="size-1.5 rounded-full bg-lime-400" />
					Live updates
				</span>
			</div>

			<div className="overflow-x-auto">
				<table className="w-full min-w-105 text-left">
					<thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs text-zinc-500">
						<tr>
							<th className="px-5 py-4 font-medium">Rank</th>
							<th className="px-5 py-4 font-medium">Team</th>
							<th className="px-5 py-4 text-right font-medium">Points</th>
							<th className="px-5 py-4 text-right font-medium">Return</th>
						</tr>
					</thead>

					<tbody className="divide-y divide-zinc-800">
						{rankings.map(({ id, name, points, rank, isMyTeam }) => {
							return (
								<tr
									className={`transition-colors ${
										isMyTeam ? "bg-lime-400/5" : "hover:bg-zinc-800/30"
									}`}
									key={id}
								>
									<td className="px-5 py-4">
										<span
											className={`text-sm font-semibold ${
												rank === 1 ? "text-yellow-400" : "text-zinc-400"
											}`}
										>
											#{rank}
										</span>
									</td>

									<td className="px-5 py-4">
										<p className="text-sm font-semibold whitespace-nowrap text-zinc-100">
											{name}
										</p>

										{isMyTeam && (
											<p className="mt-1 text-xs text-lime-400">Your team</p>
										)}
									</td>

									<td className="px-5 py-4 text-right text-sm font-semibold text-zinc-100 tabular-nums">
										{points}
									</td>
									{/* 
                  <td
                    className={`px-5 py-4 text-right text-sm font-medium tabular-nums ${
                      team.performance >= 0 ? "text-lime-400" : "text-red-400"
                    }`}
                  >
                    {team.performance > 0 ? "+" : ""}
                    {team.performance.toFixed(1)}%
                  </td> */}
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</div>
	);
};

export default LeaderboardRankings;
