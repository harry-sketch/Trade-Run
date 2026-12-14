import { NextResponse } from "next/server";
import { activateReadyContests } from "~/server/api/services/contest.service";
import { env } from "../../../../env";

export async function GET(req: Request) {
	const auth = req.headers.get("Authorization");

	let token: string | undefined;

	const isValid = auth?.startsWith("Bearer ");

	if (isValid) {
		token = auth?.slice(7);
	}

	if (token !== env.CRON_SECRET) {
		return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
	}

	try {
		await activateReadyContests();

		return NextResponse.json(
			{ message: "Contest lifecycle executed successfully" },
			{ status: 200 },
		);
	} catch (error) {
		console.error("Contest lifecycle failed:", error);

		return NextResponse.json(
			{ message: "Internal server error" },
			{ status: 500 },
		);
	}
}
