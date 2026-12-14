import { createHmac, timingSafeEqual } from "node:crypto";
import type { TSignedPaymentQuote } from "@coinclash/packages";
import z from "zod";
import { env } from "~/env";
import { getTransactionDetails } from "../../solana/transaction";
import { transferInstructionSchema } from "../services/payment.service";

export const signPaymentQuote = (input: TSignedPaymentQuote) => {
	const hmac = createHmac("sha256", env.PAYMENT_QUOTE_SECRET);

	hmac.update(JSON.stringify(input));

	return hmac.digest("hex");
};

export const verifyPaymentQuote = (
	quote: TSignedPaymentQuote,
	receivedSignature: string,
): boolean => {
	const isValidSignature = /^[a-fA-F0-9]{64}$/.test(receivedSignature);

	if (!isValidSignature) return false;

	const expectedSignature = signPaymentQuote(quote);

	const signatureBuffer = Buffer.from(expectedSignature, "hex");

	const expectedBuffer = Buffer.from(receivedSignature, "hex");

	if (signatureBuffer.length !== expectedBuffer.length) return false;

	return timingSafeEqual(signatureBuffer, expectedBuffer);
};

export const verifySolanaPayment = async ({
	userId,
	quote,
	base58Sign,
	signature,
}: {
	userId: string;
	quote: TSignedPaymentQuote;
	signature: string;
	base58Sign: string;
}) => {
	const isVerified = verifyPaymentQuote(quote, signature);

	if (!isVerified) {
		throw new Error("Invalid or expired payment quote");
	}

	if (userId !== quote.userId) {
		throw new Error("User mismatch");
	}

	const transaction = await getTransactionDetails(base58Sign);

	if (!transaction) {
		throw new Error("Transaction not found");
	}

	if (!transaction.meta || transaction.meta.err !== null) {
		throw new Error("Transaction failed or metadata unavailable");
	}

	const transferInstruction = transaction.transaction.message.instructions.find(
		(tx) =>
			"parsed" in tx &&
			tx.program === "system" &&
			tx.parsed.type === "transfer",
	);

	if (!transferInstruction || !("parsed" in transferInstruction)) {
		throw new Error("Transfer instruction not found");
	}

	const { source, destination, lamports } = transferInstructionSchema.parse(
		transferInstruction.parsed.info,
	);

	if (source !== quote.walletAddress) {
		throw new Error("Invalid sender address");
	}

	if (
		destination !== quote.treasuryAddress ||
		destination !== env.TREASURY_WALLET_ADDRESS
	) {
		throw new Error("Invalid treasury address");
	}

	if (lamports !== BigInt(quote.lamports)) {
		throw new Error("Invalid payment amount");
	}

	const memoInstruction = transaction.transaction.message.instructions.find(
		(tx) => "parsed" in tx && tx.program === "spl-memo",
	);

	if (!memoInstruction || !("parsed" in memoInstruction)) {
		throw new Error("Transfer Memo instruction not found");
	}

	const memo = z.string().parse(memoInstruction.parsed);

	if (memo !== quote.quoteId) {
		throw new Error("Invalid payment memo");
	}

	if (transaction.blockTime === null) {
		throw new Error("Transaction timestamp not found");
	}

	const transactionTime = Number(transaction.blockTime) * 1000;

	if (
		transactionTime < Math.floor(quote.issuedAt / 1000) * 1000 ||
		transactionTime >= quote.expiresAt
	) {
		throw new Error("Transaction outside quote validity period");
	}

	return transactionTime;
};
