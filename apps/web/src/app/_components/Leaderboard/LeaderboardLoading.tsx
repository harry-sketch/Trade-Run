const LeaderboardLoading = () => (
	<div className="animate-pulse space-y-6">
		<div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
			{["second", "first", "third"].map((position) => (
				<div
					className={`flex flex-col items-center justify-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900/30 p-4 ${
						position === "first" ? "min-h-52" : "min-h-44"
					}`}
					key={position}
				>
					<div className="size-12 rounded-full bg-zinc-800" />
					<div className="h-3 w-20 rounded bg-zinc-800" />
					<div className="h-7 w-12 rounded bg-zinc-800" />
					<div className="h-3 w-10 rounded bg-zinc-800" />
				</div>
			))}
		</div>

		<div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
			<div className="border-b border-zinc-800 p-5">
				<div className="h-4 w-36 rounded bg-zinc-800" />
			</div>

			{["first", "second", "third", "fourth", "fifth"].map((slot) => (
				<div
					className="flex items-center gap-5 border-b border-zinc-800 p-5 last:border-b-0"
					key={slot}
				>
					<div className="h-4 w-8 rounded bg-zinc-800" />
					<div className="h-4 w-32 rounded bg-zinc-800" />
					<div className="ml-auto h-4 w-12 rounded bg-zinc-800" />
				</div>
			))}
		</div>
	</div>
);

export default LeaderboardLoading;
