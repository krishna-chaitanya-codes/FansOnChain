import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  Keypair,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  getAccount,
  createAssociatedTokenAccountInstruction,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import { TransactionsPaymentInfoService } from './transactions-paymentInfo.service';
import { AdminTokenService } from '../../admin/application/admin-token.service';

@Injectable()
export class SolanaTransactionService {
  private readonly connection: Connection;
  private readonly FEE_BUFFER_LAMPORTS = 10000;
  constructor(
    private readonly paymentInfoService: TransactionsPaymentInfoService,
    private readonly adminTokenService: AdminTokenService,
  ) {
    const rpcUrl = 'https://april-ybrd7e-fast-mainnet.helius-rpc.com';
    this.connection = new Connection(rpcUrl, 'confirmed');
    const actualRpcEndpoint = this.connection.rpcEndpoint;
    if (actualRpcEndpoint.includes('devnet') || actualRpcEndpoint.includes('testnet')) {
      console.error(`❌ [DEBUG] ❌  CRITICAL: RPC endpoint mismatch!`);
      console.error(`❌ [DEBUG] ❌  Expected: Mainnet RPC`);
      console.error(`❌ [DEBUG] ❌  Actual: ${actualRpcEndpoint}`);
      console.error(`❌ [DEBUG] ❌  This will cause all transactions to fail!`);
    }
  }
  generateReference(): string {
    const reference = Keypair.generate().publicKey.toBase58();
    return reference;
  }
  async buildCommissionTransaction(
    reference: string,
    creatorId: string,
    subscriptionTierId: string | undefined,
    contentId: string | undefined,
    payerAddress: string | undefined,
    coin: string | 'USDT' ,
  ): Promise<{
    transaction: string;
    message: string;
    label: string;
  }> {
    if (!reference) {
      console.error('❌ [DEBUG] Missing reference parameter');
      throw new BadRequestException('Missing reference parameter');
    }
    if (!creatorId) {
      console.error('❌ [DEBUG] Missing creatorId parameter');
      throw new BadRequestException('Missing creatorId parameter');
    }
    const isPlaceholderAccount = payerAddress === '11111111111111111111111111111111';
    if (!payerAddress) {
      console.error('❌ [DEBUG] Missing payerAddress - account required');
      throw new BadRequestException('Account parameter is required. This endpoint must be called with POST request including account in body.');
    }
    let payer: PublicKey;
    try {
      payer = new PublicKey(payerAddress);
    } catch (error) {
      console.error('❌ [DEBUG] Invalid payer address format:', error);
      throw new BadRequestException('Invalid payer address format');
    }
    let initialBalanceSOL = 0;
    let detectedNetwork = 'UNKNOWN';
    if (!isPlaceholderAccount) {
      try {
        const balance = await this.connection.getBalance(payer);
        initialBalanceSOL = balance / LAMPORTS_PER_SOL;
        detectedNetwork = 'MAINNET';
        if (initialBalanceSOL < 0.1) {
          console.warn('⚠️ [DEBUG] ⚠️  WARNING: Payer balance is low:', initialBalanceSOL.toFixed(8), 'SOL');
          console.warn('⚠️ [DEBUG] ⚠️  Make sure wallet has enough SOL for transaction + fees');
        }
      } catch (error) {
        console.error('❌ [DEBUG] ❌  CRITICAL: Could not check payer balance:', error);
        console.error('❌ [DEBUG] ❌  This might indicate network connectivity issues or wrong network');
      }
    }
    let paymentInfo;
    try {
      paymentInfo = await this.paymentInfoService.getPaymentInfo(
        creatorId,
        subscriptionTierId,
        contentId,
        coin,
      );
    } catch (error) {
      console.error('❌ [DEBUG] Failed to get payment info:', error);
      throw error;
    }
    let tokenInfo;
    try {
      tokenInfo = await this.adminTokenService.getTokenBySymbol(coin);
    } catch (error) {
      console.error('❌ [DEBUG] Failed to get token info:', error);
      throw new NotFoundException(
        `Token ${coin} not found. Please add it via admin panel.`,
      );
    }
    if (!tokenInfo) {
      console.error('❌ [DEBUG] Token not found');
      throw new NotFoundException(
        `Token ${coin} not found. Please add it via admin panel.`,
      );
    }
    if (!tokenInfo.isActive) {
      console.error('❌ [DEBUG] Token is not active');
      throw new BadRequestException(`Token ${coin} is not active`);
    }
    if (tokenInfo.chain.toLowerCase() !== 'solana') {
      console.error('❌ [DEBUG] Token is not on Solana chain');
      throw new BadRequestException(
        `Token ${coin} is not on Solana chain. This endpoint only supports Solana tokens.`,
      );
    }
    const totalAmount = paymentInfo.amount;
    if (isNaN(totalAmount) || totalAmount <= 0) {
      console.error('❌ [DEBUG] Invalid amount:', totalAmount);
      throw new BadRequestException('Invalid amount');
    }
    if (!paymentInfo.creator.walletAddress) {
      console.error('❌ [DEBUG] Creator wallet address not found');
      throw new BadRequestException('Creator wallet address not found');
    }
    if (!paymentInfo.admin.walletAddress) {
      console.error('❌ [DEBUG] Admin wallet address not found');
      throw new BadRequestException('Admin wallet address not found');
    }
    let creatorWallet: PublicKey;
    let adminWallet: PublicKey;
    let agentWallet: PublicKey | null = null;
    try {
      creatorWallet = new PublicKey(paymentInfo.creator.walletAddress);
      adminWallet = new PublicKey(paymentInfo.admin.walletAddress);
      if (paymentInfo.agent?.walletAddress) {
        agentWallet = new PublicKey(paymentInfo.agent.walletAddress);
      }
    } catch (error) {
      console.error('❌ [DEBUG] Invalid wallet address format:', error);
      throw new BadRequestException('Invalid wallet address format');
    }
    const transaction = new Transaction();
    const creatorAmount = paymentInfo.creator.amount;
    const adminAmount = paymentInfo.admin.amount;
    const agentAmount = paymentInfo.agent?.amount ?? 0;
    const isNativeSOL = coin === 'SOL';
    const tokenDecimals = tokenInfo.decimals;
    const tokenMint = isNativeSOL ? null : new PublicKey(tokenInfo.address);
    let totalAmountWithFees = totalAmount;
    if (isNativeSOL) {
      const feeBufferSOL = this.FEE_BUFFER_LAMPORTS / LAMPORTS_PER_SOL;
      totalAmountWithFees = totalAmount + feeBufferSOL;
    }
    if (isNativeSOL) {
      const fromPubkey = payer;
      const creatorLamports = Math.round(creatorAmount * LAMPORTS_PER_SOL);
      const adminLamports = Math.round(adminAmount * LAMPORTS_PER_SOL);
      const agentLamports = agentAmount > 0 ? Math.round(agentAmount * LAMPORTS_PER_SOL) : 0;
      const totalTransferLamports = creatorLamports + adminLamports + agentLamports;
      const expectedTotalLamports = Math.round(totalAmount * LAMPORTS_PER_SOL);
      if (Math.abs(totalTransferLamports - expectedTotalLamports) > 100) {
        console.warn(`⚠️ Transfer amounts don't match original: ${totalTransferLamports} vs ${expectedTotalLamports}`);
      }
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: fromPubkey,
          toPubkey: adminWallet,
          lamports: adminLamports,
        }),
      );
      try {
        const referencePubkey = new PublicKey(reference);
        const firstInstruction = transaction.instructions[0];
        if (firstInstruction) {
          firstInstruction.keys.push({
            pubkey: referencePubkey,
            isSigner: false,
            isWritable: false,
          });
        }
      } catch (error) {
        console.error('❌ [DEBUG] Failed to add reference to instruction:', error);
        throw new BadRequestException('Failed to add reference to transaction');
      }
      if (agentWallet && agentLamports > 0) {
        transaction.add(
          SystemProgram.transfer({
            fromPubkey: fromPubkey,
            toPubkey: agentWallet,
            lamports: agentLamports,
          }),
        );
      }
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: fromPubkey,
          toPubkey: creatorWallet,
          lamports: creatorLamports,
        }),
      );
    } else {
      if (!tokenMint) {
        console.error('❌ [DEBUG] Invalid token mint address');
        throw new BadRequestException('Invalid token mint address');
      }
      const payerForATA = payer;
      let payerATA, creatorATA, adminATA;
      try {
        payerATA = await getAssociatedTokenAddress(
          tokenMint,
          payerForATA,
          false,
        );
        creatorATA = await getAssociatedTokenAddress(
          tokenMint,
          creatorWallet,
          false,
        );

        adminATA = await getAssociatedTokenAddress(
          tokenMint,
          adminWallet,
          false,
        );
      } catch (error) {
        console.error('❌ [DEBUG] Failed to get ATAs:', error);
        throw error;
      }
      if (payer) {
        try {
          const payerAccount = await getAccount(this.connection, payerATA);
  } catch (error) {
    transaction.add(
      createAssociatedTokenAccountInstruction(
        payer, // payer (pays for account creation)
        payerATA, // associatedTokenAddress
        payer, // owner (payer owns the account)
        tokenMint, // mint
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID,
      ),
    );
  }
      }
      const ensureATA = async (owner: PublicKey, ata: PublicKey, label: string) => {
        try {
          await getAccount(this.connection, ata);
          return false;
        } catch (error) {
          const payerForCreation = payer;
          transaction.add(
            createAssociatedTokenAccountInstruction(
              payerForCreation,
              ata,
              owner,
              tokenMint,
              TOKEN_PROGRAM_ID,
              ASSOCIATED_TOKEN_PROGRAM_ID,
            ),
          );
          return true;
        }
      };
      let agentATA: PublicKey | null = null;
      if (agentWallet && agentAmount > 0) {
        agentATA = await getAssociatedTokenAddress(
          tokenMint,
          agentWallet,
          false,
        );
      }
      await ensureATA(creatorWallet, creatorATA, 'Creator');
      await ensureATA(adminWallet, adminATA, 'Admin');
      if (agentATA) {
        await ensureATA(agentWallet!, agentATA, 'Agent');
      }
      const tokenMultiplier = Math.pow(10, tokenDecimals);
      const creatorAmountTokens = Math.round(creatorAmount * tokenMultiplier);
      const adminAmountTokens = Math.round(adminAmount * tokenMultiplier);
      const agentAmountTokens = agentAmount > 0 ? Math.round(agentAmount * tokenMultiplier) : 0;
      const ownerForTransfer = payer;
      transaction.add(
        createTransferInstruction(
          payerATA,
          creatorATA,
          ownerForTransfer,
          creatorAmountTokens,
          [],
          TOKEN_PROGRAM_ID,
        ),
      );
      try {
        const referencePubkey = new PublicKey(reference);
        const firstTransferInstruction = transaction.instructions[transaction.instructions.length - 1];
        if (firstTransferInstruction && firstTransferInstruction.programId.equals(TOKEN_PROGRAM_ID)) {
          firstTransferInstruction.keys.push({
            pubkey: referencePubkey,
            isSigner: false,
            isWritable: false,
          });
        } else {
          if (transaction.instructions.length > 0) {
            const lastInstruction = transaction.instructions[transaction.instructions.length - 1];
            lastInstruction.keys.push({
              pubkey: referencePubkey,
              isSigner: false,
              isWritable: false,
            });
          }
        }
      } catch (error) {
        console.error('❌ [DEBUG] Failed to add reference to token transfer instruction:', error);
        throw new BadRequestException('Failed to add reference to transaction');
      }
      transaction.add(
        createTransferInstruction(
          payerATA,
          adminATA,
          ownerForTransfer,
          adminAmountTokens,
          [],
          TOKEN_PROGRAM_ID,
        ),
      );
      if (agentATA && agentAmountTokens > 0) {
        transaction.add(
          createTransferInstruction(
            payerATA,
            agentATA,
            ownerForTransfer,
            agentAmountTokens,
            [],
            TOKEN_PROGRAM_ID,
          ),
        );
        }
    }
    let blockhash, lastValidBlockHeight;
    try {
      const blockhashResult = await this.connection.getLatestBlockhash('finalized');
      blockhash = blockhashResult.blockhash;
      lastValidBlockHeight = blockhashResult.lastValidBlockHeight;
    } catch (error) {
      console.error('❌ [DEBUG] Failed to get blockhash:', error);
      throw new BadRequestException('Failed to connect to Solana network');
    }
    transaction.recentBlockhash = blockhash;
    transaction.lastValidBlockHeight = lastValidBlockHeight;
    transaction.feePayer = payer;
    try {
      if (!transaction.recentBlockhash) {
        throw new Error('Transaction missing recentBlockhash');
      }
      if (!isPlaceholderAccount && !transaction.feePayer) {
        throw new Error('Transaction missing feePayer (required for real transactions)');
      }
      if (transaction.instructions.length === 0) {
        throw new Error('Transaction has no instructions');
      }
    } catch (error) {
      console.error('❌ [DEBUG] Transaction validation failed:', error);
      throw new BadRequestException(`Transaction validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    let serialized: Buffer;
    try {
      serialized = transaction.serialize({
        requireAllSignatures: false,
        verifySignatures: false,
      });
    } catch (error) {
      console.error('❌ [DEBUG] Failed to serialize transaction:', error);
      throw new BadRequestException(`Failed to serialize transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    const base64Transaction = serialized.toString('base64');
    try {
      const deserialized = Transaction.from(Buffer.from(base64Transaction, 'base64'));
    } catch (error) {
      console.error('❌ [DEBUG] Transaction deserialization test failed:', error);
    }
    if (!isPlaceholderAccount && isNativeSOL) {
      try {
        const payerBalance = await this.connection.getBalance(payer);
        const currentBalanceSOL = payerBalance / LAMPORTS_PER_SOL;
        const requiredAmount = totalAmountWithFees;
        const currentNetwork = 'MAINNET';
        if (currentBalanceSOL < requiredAmount) {
          const shortfall = requiredAmount - currentBalanceSOL;
          throw new BadRequestException(
            `Insufficient funds: Wallet has ${currentBalanceSOL.toFixed(8)} SOL but needs ${requiredAmount.toFixed(8)} SOL on ${currentNetwork}. ` +
            `Please add at least ${shortfall.toFixed(8)} SOL to your wallet on ${currentNetwork} network. ` +
            `If your wallet shows a balance but this check shows 0, ensure your wallet is connected to ${currentNetwork} (not the opposite network).`
          );
         
        }
      } catch (error) {
        if (error instanceof BadRequestException) {
          throw error;
        }
        console.error('❌ [DEBUG] ❌  CRITICAL: Could not perform final balance check:', error);
        console.error('❌ [DEBUG] ❌  This might indicate network connectivity issues or RPC problems');
        console.warn('⚠️ [DEBUG] ⚠️  Proceeding with transaction, but balance check failed');
      }
    } else if (isPlaceholderAccount) {
    } else if (!isNativeSOL) {
    }
    const splits: any = {
      admin: `${adminAmount.toFixed(8)} ${coin} (${paymentInfo.admin.percentage}%)`,
      creator: `${creatorAmount.toFixed(8)} ${coin} (${paymentInfo.creator.percentage}%)`,
    };
    if (isNativeSOL) {
      splits.networkFee = `${(this.FEE_BUFFER_LAMPORTS / LAMPORTS_PER_SOL).toFixed(8)} SOL (buffer)`;
    }
    if (agentAmount > 0) {
      splits.agent = `${agentAmount.toFixed(8)} ${coin} (${paymentInfo.agent?.percentage}%)`;
    }
    const totalAmountToShow = isNativeSOL ? totalAmountWithFees : totalAmount;
    let message = isNativeSOL
      ? `Payment: ${totalAmountToShow.toFixed(8)} ${coin} (includes ${(this.FEE_BUFFER_LAMPORTS / LAMPORTS_PER_SOL).toFixed(8)} SOL network fee)${agentAmount > 0 ? ' - 3-way split' : ' - 2-way split'}`
      : `Payment: ${totalAmount.toFixed(8)} ${coin}${agentAmount > 0 ? ' (3-way split)' : ' (2-way split)'}`;
    const response = {
      transaction: base64Transaction,
      message,
      label: 'Commission Split Payment',
    };
    return response;
  }
  async verifyTransaction(signature: string): Promise<{
    signature: string;
    confirmed: boolean;
    status: string | undefined;
    slot: number | undefined;
    err: any;
  }> {
    if (!signature) {
      throw new BadRequestException('Missing signature');
    }
    try {
      const status = await this.connection.getSignatureStatus(signature);
      return {
        signature,
        confirmed:
          status?.value?.confirmationStatus === 'confirmed' ||
          status?.value?.confirmationStatus === 'finalized',
        status: status?.value?.confirmationStatus,
        slot: status?.context?.slot,
        err: status?.value?.err,
      };
    } catch (error) {
      throw new BadRequestException(
        'Invalid signature or transaction not found',
      );
    }
  }
  async getTransaction(signature: string): Promise<{
    signature: string;
    slot: number | null;
    blockTime: number | null;
    meta: {
      fee: number | null;
      preBalances: number[] | null;
      postBalances: number[] | null;
      err: any;
    };
  }> {
    if (!signature) {
      throw new BadRequestException('Missing signature');
    }
    try {
      const tx = await this.connection.getTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });
      if (!tx) {
        throw new BadRequestException('Transaction not found');
      }
      return {
        signature,
        slot: tx.slot,
        blockTime: tx.blockTime ?? null,
        meta: {
          fee: tx.meta?.fee ?? null,
          preBalances: tx.meta?.preBalances ?? null,
          postBalances: tx.meta?.postBalances ?? null,
          err: tx.meta?.err ?? null,
        },
      };
    } catch (error) {
      throw new BadRequestException('Failed to fetch transaction');
    }
  }
  async checkTransactionByReference(reference: string): Promise<{
    reference: string;
    status: 'pending' | 'confirmed' | 'finalized' | 'failed' | 'not_found';
    signature: string | null;
    confirmed: boolean;
    slot: number | null;
    blockTime: number | null;
    err: any;
    message?: string;
  }> {
    if (!reference) {
      throw new BadRequestException('Missing reference parameter');
    }
    try {
      const referencePubkey = new PublicKey(reference);
      const signatures = await this.connection.getSignaturesForAddress(referencePubkey, {
        limit: 1,
      });

      if (!signatures || signatures.length === 0) {
        return {
          reference,
          status: 'not_found',
          signature: null,
          confirmed: false,
          slot: null,
          blockTime: null,
          err: null,
          message: 'Transaction not found. The transaction may not have been sent yet, or the reference is invalid.',
        };
      }
      const latestSignature = signatures[0].signature;
      const status = await this.connection.getSignatureStatus(latestSignature);
      if (!status?.value) {
        return {
          reference,
          status: 'pending',
          signature: latestSignature,
          confirmed: false,
          slot: status?.context?.slot ?? null,
          blockTime: null,
          err: null,
          message: 'Transaction found but status is not yet available.',
        };
      }
      const confirmationStatus = status.value.confirmationStatus;
      const hasError = !!status.value.err;
      const isConfirmed = confirmationStatus === 'confirmed' || confirmationStatus === 'finalized';
      let blockTime: number | null = null;
      try {
        const tx = await this.connection.getTransaction(latestSignature, {
          maxSupportedTransactionVersion: 0,
        });
        blockTime = tx?.blockTime ?? null;
      } catch (error) {
        console.warn('⚠️ [REFERENCE POLLING] Could not fetch transaction details:', error);
      }
      let finalStatus: 'pending' | 'confirmed' | 'finalized' | 'failed';
      if (hasError) {
        finalStatus = 'failed';
        } else if (confirmationStatus === 'finalized') {
        finalStatus = 'finalized';
        } else if (confirmationStatus === 'confirmed') {
        finalStatus = 'confirmed';
        } else {
        finalStatus = 'pending';
        }
      return {
        reference,
        status: finalStatus,
        signature: latestSignature,
        confirmed: isConfirmed,
        slot: status.context?.slot ?? null,
        blockTime,
        err: status.value.err ?? null,
        message: hasError
          ? 'Transaction failed on blockchain'
          : isConfirmed
            ? 'Transaction confirmed on blockchain'
            : 'Transaction is pending confirmation',
      };
    } catch (error) {
      console.error('❌ [REFERENCE POLLING] Error checking reference:', error);
      if (error instanceof Error && error.message.includes('Invalid public key')) {
        throw new BadRequestException('Invalid reference format. Reference must be a valid base58-encoded Solana public key.');
      }
      throw new BadRequestException(
        `Failed to check transaction status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
  generateQrUrl(
    reference: string,
    creatorId: string,
    subscriptionTierId: string | undefined,
    contentId: string | undefined,
    coin: string | 'USDT' ,
  ): string {
    const baseUrl = process.env.BASE_URL;
    if (!baseUrl) {
      throw new Error('BASE_URL environment variable is not set');
    }
    const cleanBackendUrl = baseUrl.replace(/\/$/, '');
    const params = new URLSearchParams({
      creatorId,
      coin,
    });
    if (subscriptionTierId) {
      params.append('subscriptionTierId', subscriptionTierId);
    }
    if (contentId) {
      params.append('contentId', contentId);
    }
    const apiUrl = `${cleanBackendUrl}/transactions/solana/commission-tx?${params.toString()}`;
    return `solana:${encodeURIComponent(apiUrl)}`;
  }
}

