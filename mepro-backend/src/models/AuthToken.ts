import { Schema, model, type HydratedDocument, type InferSchemaType, type Model } from 'mongoose';

/**
 * Single-use tokens for email verification and password recovery.
 *
 * Only the SHA-256 digest is stored, so a database leak cannot be replayed as a
 * verification or reset link. Tokens are scoped to one purpose and one user; a
 * new request invalidates every earlier token for that pair.
 */
export const AUTH_TOKEN_TYPES = ['email_verification', 'password_reset'] as const;
export type AuthTokenType = (typeof AUTH_TOKEN_TYPES)[number];

const authTokenSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: AUTH_TOKEN_TYPES, required: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

authTokenSchema.index({ userId: 1, type: 1 });
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type AuthTokenAttributes = InferSchemaType<typeof authTokenSchema>;
export type AuthTokenDocument = ReturnType<typeof model<AuthTokenAttributes>>;
export type AuthTokenModel = Model<AuthTokenAttributes>;

export const AuthToken = model<AuthTokenAttributes>('AuthToken', authTokenSchema) as AuthTokenModel;
