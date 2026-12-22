import { ConfigService } from '@nestjs/config';

const DEV_FALLBACK_JWT_SECRET = 'flowgate_dev_jwt_secret_change_in_production_min32chars';

/**
 * Resolves the JWT signing and verification secret.
 * In production, refuses to boot without an explicit strong secret (>= 32 chars).
 */
export function resolveJwtSecret(configService: ConfigService): string {
  const configured = configService.get<string>('JWT_SECRET')?.trim();
  const nodeEnv = configService.get<string>('NODE_ENV') || process.env.NODE_ENV;

  if (nodeEnv === 'production') {
    if (!configured || configured.length < 32 || configured === DEV_FALLBACK_JWT_SECRET) {
      throw new Error(
        'SECURITY ERROR: JWT_SECRET must be explicitly configured (>= 32 chars, non-default) in production.',
      );
    }
    return configured;
  }

  return configured || DEV_FALLBACK_JWT_SECRET;
}
