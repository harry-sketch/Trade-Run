import { type ITeam, TEAM_FORMAT_CONFIG } from "@coinclash/packages";
import Image from "next/image";

interface Props {
	isSelected: boolean;
	team: ITeam;
	onSelect: () => void;
}

const EligibleTeamCard = ({ team, isSelected, onSelect }: Props) => {
	const { tokenLimit } = TEAM_FORMAT_CONFIG[team.format];

	return (
		<button
			aria-pressed={isSelected}
			className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-colors ${
				isSelected
					? "border-lime-400/50 bg-lime-400/5"
					: "border-zinc-800 bg-zinc-900/30 hover:border-lime-400/50"
			}`}
			onClick={onSelect}
			type="button"
		>
			<div className="flex items-center justify-between gap-3">
				<div>
					<h4 className="text-sm font-semibold text-zinc-100">{team.name}</h4>

					<p className="mt-1 text-xs text-zinc-500">
						{team.format} · {team.coinGeckoIds.length}/{tokenLimit} Tokens
					</p>
				</div>

				<div
					className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
						isSelected ? "border-lime-400" : "border-zinc-600"
					}`}
				>
					{isSelected && <div className="size-2.5 rounded-full bg-lime-400" />}
				</div>
			</div>

			<div className="mt-4 flex flex-wrap gap-2">
				{team.coinGeckoIds.map((id, i) => {
					const token = team.tokens[i];

					return (
						<div
							className="flex flex-col items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/50 p-2"
							key={id}
						>
							{token?.image ? (
								<Image
									alt={token.name}
									className="rounded-full object-cover"
									height={36}
									src={token.image}
									width={36}
								/>
							) : (
								<div className="flex size-9 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold text-zinc-300">
									{token?.symbol.slice(0, 2).toUpperCase() ?? "?"}
								</div>
							)}

							<span
								className="max-w-full truncate text-[10px] font-medium text-zinc-400 uppercase"
								title={token?.name ?? id}
							>
								{token?.symbol ?? id}
							</span>
						</div>
					);
				})}
			</div>
		</button>
	);
};

export default EligibleTeamCard;
