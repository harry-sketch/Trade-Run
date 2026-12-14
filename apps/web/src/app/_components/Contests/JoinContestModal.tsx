import { type IContest, TEAM_FORMAT_CONFIG } from "@coinclash/packages";
import { useState } from "react";
import { useContestJoiningQuote } from "~/app/_hooks/useContestJoiningQuote";
import { useMyTeams } from "~/app/_hooks/useMyTeams";
import { useJoinContest } from "../../_hooks/useJoinContest";
import { useTeamPayment } from "../../_hooks/useTeamPayment";
import EligibleTeamCard from "./EligibleTeamCard";

interface Props {
	contest: IContest;
	onClose: () => void;
}

const LAMPORTS_PER_SOL = 1_000_000_000;

const JoinContestModal = ({ contest, onClose }: Props) => {
	const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

	const { tokenLimit } = TEAM_FORMAT_CONFIG[contest.format];

	const durationInMinutes = Math.ceil(
		contest.endTime.getTime() - contest.startTime.getTime() / 60_000,
	);

	const entryFeeSol = Number(contest.entryFee) / LAMPORTS_PER_SOL;

	const prizePoolSol = Number(contest.prizePool) / LAMPORTS_PER_SOL;

	const { teams, isTeamsError, isTeamsLoading, refetchTeams } = useMyTeams();

	const { executePayment } = useTeamPayment();

	const { joinContest } = useJoinContest();

	const { generateJoiningQuote, isGeneratingQuote } = useContestJoiningQuote();

	const eligibleTeams =
		teams?.filter(
			({ coinGeckoIds, format }) =>
				format === contest.format && coinGeckoIds.length === tokenLimit,
		) ?? [];

	const isTeamEligible = eligibleTeams.some(({ id }) => id === selectedTeamId);

	const handleJoinContest = async () => {
		if (selectedTeamId === null || !isTeamEligible || isGeneratingQuote) return;

		try {
			const { contestQuote, signature } = await generateJoiningQuote({
				contestId: contest.id,
				teamId: selectedTeamId,
			});

			const base58Sign = await executePayment({ quote: contestQuote });

			const contestEntryId = await joinContest({
				base58Sign,
				quote: contestQuote,
				signature,
			});

			if (!contestEntryId) {
				throw new Error("Errro in Joining Contest");
			}
		} catch (error) {
			console.log({ error });
		}
	};

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
			<div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950">
				<div className="flex items-center justify-between border-b border-zinc-800 p-5">
					<div>
						<h2 className="text-lg font-semibold text-zinc-100">
							Join Contest
						</h2>

						<p className="mt-1 text-xs text-zinc-500">
							Select a team to enter this contest.
						</p>
					</div>

					<button
						className="cursor-pointer rounded-lg px-3 py-1.5 text-xl text-zinc-400 hover:bg-zinc-800"
						onClick={onClose}
						type="button"
					>
						×
					</button>
				</div>

				<div className="space-y-6 p-5">
					<div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
						<div className="flex items-center justify-between gap-3">
							<h3 className="font-semibold text-zinc-100">{contest.name}</h3>

							<span className="rounded-md bg-lime-400/10 px-2.5 py-1 text-xs font-semibold text-lime-400">
								{contest.format}
							</span>
						</div>

						<p className="mt-2 text-xs text-zinc-500">
							{tokenLimit} Tokens · {durationInMinutes} Min Contest
						</p>

						<div className="mt-4 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-4">
							<div>
								<p className="text-xs text-zinc-500">Prize Pool</p>

								<p className="mt-1 text-lg font-bold text-lime-400">
									{prizePoolSol} SOL
								</p>
							</div>

							<div>
								<p className="text-xs text-zinc-500">Entry Fee</p>

								<p className="mt-1 text-lg font-semibold text-zinc-100">
									{entryFeeSol} SOL
								</p>
							</div>
						</div>
					</div>

					<div>
						<h3 className="text-sm font-semibold text-zinc-100">
							Select your team
						</h3>

						<p className="mt-1 text-xs text-zinc-500">
							Only teams matching the contest format are eligible.
						</p>

						<div className="mt-4 space-y-3">
							{isTeamsLoading ? (
								<p className="py-6 text-center text-sm text-zinc-500">
									Loading your teams...
								</p>
							) : isTeamsError ? (
								<div className="space-y-3 py-6 text-center">
									<p className="text-sm text-red-400">Failed to load teams.</p>

									<button
										className="text-sm font-medium text-lime-400"
										onClick={() => refetchTeams()}
										type="button"
									>
										Try again
									</button>
								</div>
							) : eligibleTeams.length === 0 ? (
								<div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center">
									<p className="text-sm font-medium text-zinc-300">
										No eligible teams found
									</p>

									<p className="mt-2 text-xs text-zinc-500">
										Create a {contest.format} team to join this contest.
									</p>
								</div>
							) : (
								eligibleTeams.map((eligible) => (
									<EligibleTeamCard
										isSelected={selectedTeamId === eligible.id}
										key={eligible.id}
										onSelect={() => setSelectedTeamId(eligible.id)}
										team={eligible}
									/>
								))
							)}
						</div>
					</div>
				</div>

				<div className="space-y-4 border-t border-zinc-800 p-5">
					<div className="flex items-center justify-between">
						<span className="text-sm text-zinc-400">Total entry fee</span>

						<span className="font-semibold text-zinc-100">
							{entryFeeSol} SOL
						</span>
					</div>

					<button
						className="w-full rounded-lg bg-lime-400 py-3 text-sm font-semibold text-black transition-colors disabled:cursor-not-allowed disabled:opacity-60"
						disabled
						onClick={handleJoinContest}
						type="button"
					>
						Pay {entryFeeSol} & Join Contest
					</button>
				</div>
			</div>
		</div>
	);
};

export default JoinContestModal;
