import {
	TEAM_FORMAT_CONFIG,
	type TPaymentQuote,
	type TTeamFormat,
} from "@coinclash/packages";
import z from "zod";
import { env } from "~/env";
import { Prisma } from "../../../../generated/prisma";
import { signPaymentQuote, verifySolanaPayment } from "../lib/lib";
import { createTeamWithTransaction } from "../modules/team.repository";
import { getTransactionBySignature } from "../modules/transaction.repository";
import { calculateTeamCreationFee } from "./token.service";

export const transferInstructionSchema = z.object({
	source: z.string(),
	destination: z.string(),
	lamports: z.bigint().positive(),
});

export const generateTeamCreationQuote = async ({
	format,
	teamName,
	tokenIds,
	userId,
	walletAddress,
}: {
	format: TTeamFormat;
	userId: string;
	walletAddress: string;
	tokenIds: string[];
	teamName: string;
}) => {
	const { tokenLimit } = TEAM_FORMAT_CONFIG[format];

	if (tokenIds.length !== tokenLimit) {
		throw new Error("BAD_REQUEST");
	}

	const { lamports } = await calculateTeamCreationFee();

	const now = Date.now();

	const quoteId = crypto.randomUUID();

	const quote: TPaymentQuote = {
		teamName,
		tokenIds,
		userId,
		walletAddress,
		quoteId,
		lamports,
		treasuryAddress: env.TREASURY_WALLET_ADDRESS,
		issuedAt: now,
		expiresAt: now + 5 * 60 * 1000,
		format,
	};

	const signature = signPaymentQuote(quote);

	return { signature, quote };
};

export const verifyTeamPayment = async ({
	base58Sign,
	quote,
	signature,
	userId,
}: {
	userId: string;
	quote: TPaymentQuote;
	signature: string;
	base58Sign: string;
}) => {
	const transactionTime = await verifySolanaPayment({
		base58Sign,
		quote,
		signature,
		userId,
	});

	const dbtxns = await getTransactionBySignature(base58Sign);

	if (dbtxns) {
		if (dbtxns.userId === userId && dbtxns.status === "CONFIRMED") {
			return dbtxns.teamId;
		} else {
			throw new Error("Invalid existing transaction");
		}
	}

	try {
		const teamId = await createTeamWithTransaction({
			quote,
			base58Sign,
			transactionTime,
		});

		return teamId;
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === "P2002"
		) {
			const dbTxns = await getTransactionBySignature(base58Sign);

			if (dbTxns) {
				if (dbTxns.userId === userId && dbTxns.status === "CONFIRMED") {
					return dbTxns.teamId;
				} else {
					throw new Error("Invalid existing transaction");
				}
			}
		}

		throw error;
	}
};
