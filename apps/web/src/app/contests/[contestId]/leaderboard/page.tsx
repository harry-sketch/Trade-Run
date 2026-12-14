import Leaderboard from "~/app/_components/Leaderboard/Leaderboard";

interface Props {
	params: Promise<{
		contestId: string;
	}>;
}

const LeaderboardPage = async ({ params }: Props) => {
	const { contestId } = await params;
	return <Leaderboard contestId={contestId} />;
};

export default LeaderboardPage;
