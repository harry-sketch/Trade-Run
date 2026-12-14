import { db } from "~/server/db";

export const getTransactionBySignature = async (base58Sign: string) => {
	const result = await db.transaction.findUnique({
		where: { signature: base58Sign },
		include: {
			contestEntry: {
				select: {
					contestId: true,
					teamId: true,
				},
			},
		},
	});

	return result ?? null;
};
