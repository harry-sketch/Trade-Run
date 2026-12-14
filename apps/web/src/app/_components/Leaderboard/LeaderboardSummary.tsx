import { type IContest, TEAM_FORMAT_CONFIG } from "@coinclash/packages";
import { useCountdown } from "~/app/_hooks/useCountdown";

interface Props {
	contest: IContest;
}

const LAMPORTS_PER_SOL = 1_000_000_000;

const LeaderboardSummary = ({ contest }: Props) => {
	const endCountdown = useCountdown(contest.endTime);

	const durationInMinutes = Math.ceil(
		contest?.endTime.getTime() - contest?.startTime.getTime() / 60_000,
	);

	const { tokenLimit } = TEAM_FORMAT_CONFIG[contest.format];

	const prizePoolSol = Number(contest.prizePool) / LAMPORTS_PER_SOL;

	const filledSopts = contest._count.contestEntries;

	return (
		<div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
			<div className="flex items-center justify-between gap-3">
				<div>
					<h2 className="text-lg font-semibold text-zinc-100">
						{contest?.name}
					</h2>

					<p className="mt-1 text-xs text-zinc-500">
						{contest.format} · {tokenLimit} Tokens · {durationInMinutes} Min
						Contest
					</p>
				</div>

				<span className="flex items-center gap-1.5 rounded-md bg-lime-400/10 px-3 py-1.5 text-xs font-semibold text-lime-400">
					<span className="size-1.5 animate-pulse rounded-full bg-lime-400" />
					{contest.status}
				</span>
			</div>

			<div className="mt-5 grid grid-cols-3 gap-4 border-t border-zinc-800 pt-5">
				<div>
					<p className="text-xs text-zinc-500">Prize Pool</p>
					<p className="mt-1 text-lg font-bold text-lime-400">
						{prizePoolSol} SOL
					</p>
				</div>

				<div>
					<p className="text-xs text-zinc-500">Participants</p>
					<p className="mt-1 text-lg font-semibold text-zinc-100">
						{filledSopts}/{contest.size}
					</p>
				</div>

				<div>
					<p className="text-xs text-zinc-500">Ends in</p>
					<p className="mt-1 text-lg font-semibold text-amber-400 tabular-nums">
						{endCountdown.isExpired ? "Ended" : endCountdown.formattedTime}
					</p>
				</div>
			</div>
		</div>
	);
};

export default LeaderboardSummary;
