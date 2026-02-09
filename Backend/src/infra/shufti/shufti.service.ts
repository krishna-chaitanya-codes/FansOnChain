import { Injectable, BadRequestException } from '@nestjs/common';
import axios from 'axios';
import { readFileSync } from 'fs';
import { randomUUID } from 'crypto';
import type { Multer } from 'multer';

@Injectable()
export class ShuftiService {
  async startFaceAndDocumentKyc(
    email: string,
    country: string,
    documentImageFile?: Multer.File,
    selfieImageFile?: Multer.File,
    redirectUrl?: string,
    role?: string,
  ) {
    const clientId = process.env.SHUFTI_CLIENT_ID;
    const secretKey = process.env.SHUFTI_SECRET_KEY;
    if (!clientId) {
      throw new BadRequestException(
        'SHUFTI_CLIENT_ID is not configured. Please set it in your environment variables.',
      );
    }
    if (!secretKey) {
      throw new BadRequestException(
        'SHUFTI_SECRET_KEY is not configured. Please set it in your environment variables.',
      );
    }
    const reference = `KYC_${randomUUID()}`;

    if (!country) {
      throw new BadRequestException('Country code is required for KYC verification');
    }
    const apiUrl = process.env.BASE_URL ;
    if (!apiUrl || apiUrl.includes('your-public-api.com')) {
      throw new BadRequestException(
        'BASE_URL must be set to a publicly accessible URL (use ngrok for local testing). ' +
        'Current value: ' + (apiUrl || 'not set'),
      );
    }
    const callbackUrl = `${apiUrl}/shufti/webhook`;
    const frontendUrl = process.env.FRONTEND_URL;
    const agentfrontendUrl = process.env.AGENT_FRONTEND_URL;
    let finalRedirectUrl = '';
    if (role === 'fan' || role === 'creator') {
      finalRedirectUrl = `${frontendUrl?.replace(/\/$/, '')}/sign-in`;
    } else if (role === 'agent') {
      finalRedirectUrl = `${agentfrontendUrl?.replace(/\/$/, '')}`;
    } 
    if (finalRedirectUrl) {
      try {
        const redirectHostname = new URL(finalRedirectUrl).hostname;
      } catch (error) {
        console.error(`Invalid redirect URL format: ${finalRedirectUrl}`);
      }
    }
    let documentProof = '';
    let faceProof = '';

    if (documentImageFile) {
      try {
        const fileBuffer = readFileSync(documentImageFile.path);
        documentProof = fileBuffer.toString('base64');
      } catch (error) {
        console.error(`Failed to read document image: ${error}`);
        throw new BadRequestException('Failed to process document image');
      }
    }
    if (selfieImageFile) {
      try {
        const fileBuffer = readFileSync(selfieImageFile.path);
        faceProof = fileBuffer.toString('base64');
      } catch (error) {
        console.error(`Failed to read selfie image: ${error}`);
        throw new BadRequestException('Failed to process selfie image');
      }
    }
    const payload: any = {
      reference,
      callback_url: callbackUrl,
      redirect_url: finalRedirectUrl,
      country,
      language: 'EN',
      verification_mode: 'any',
      document: {
        proof: documentProof,
        supported_types: ['id_card', 'passport', 'driving_license'],
      },
    };
    if (email) {
      payload.email = email;
    }
    const auth = Buffer.from(`${clientId}:${secretKey}`).toString('base64');
    try {
      const { data } = await axios.post(
        'https://api.shuftipro.com/',
        payload,
        {
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
        },
      );
      const verificationUrl = data.verification_url || data.verificationUrl || null;
      return {
        ...data,
        reference,
        verification_url: verificationUrl,
        verificationUrl: verificationUrl,
      };
    } catch (error: any) {
      const shuftiError = error.response?.data;
      const errorMessage = shuftiError?.error?.message || shuftiError?.message || error.message;
      const errorCode = shuftiError?.error?.code || shuftiError?.code;
      console.error(
        `Failed to start KYC verification for email ${email}: ${errorMessage || 'Unknown error'}`,
      );
      throw new BadRequestException(
        `Shufti KYC verification failed: ${errorMessage || 'Unknown error'}${errorCode ? ` (Code: ${errorCode})` : ''}`,
      );
    }
  }

  async checkKycStatus(reference: string) {
    const clientId = process.env.SHUFTI_CLIENT_ID;
    const secretKey = process.env.SHUFTI_SECRET_KEY;

    if (!clientId || !secretKey) {
      console.error('SHUFTI_CLIENT_ID or SHUFTI_SECRET_KEY not configured');
      return null;
    }
    const auth = Buffer.from(`${clientId}:${secretKey}`).toString('base64');
    try {
      const { data } = await axios.post(
        'https://api.shuftipro.com/status',
        { reference },
        {
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
        },
      );
      return data;
    } catch (error: any) {
      const shuftiError = error.response?.data;
      const errorMessage = shuftiError?.error?.message || shuftiError?.message || error.message;

      console.warn(
        `Failed to check KYC status for reference ${reference}: ${errorMessage || 'Unknown error'}`,
      );
      return null;
    }
  }
}
