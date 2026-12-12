import { randomBytes } from "node:crypto";
import { betterAuth } from "better-auth";
import pg from "pg";
import pino from "pino";
import nodemailer from "nodemailer";
const env = process.env;
export const db = new pg.Pool({
  connectionString: env.DATABASE_URL,
  options: "-c search_path=identity",
});
// A service restart invalidates idle clients. pg removes those connections
// and creates new ones on demand. Log only the SQL state, never the client.
const log = pino();
db.on("error", (error) =>
  log.warn(
    { code: "code" in error ? error.code : undefined },
    "Idle PostgreSQL connection closed",
  ),
);
export const mail = nodemailer.createTransport({
  host: "127.0.0.1",
  port: 11256,
  ignoreTLS: true,
});
export const auth = betterAuth({
  database: db,
  secret: env.BETTER_AUTH_SECRET || randomBytes(32).toString("hex"),
  baseURL: env.ORIGIN || "http://127.0.0.1:3000",
  session: { expiresIn: 28800, disableSessionRefresh: true },
  user: {
    additionalFields: {
      role: { type: "string", input: false, defaultValue: "viewer" },
    },
  },
  emailAndPassword: {
    enabled: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 1800,
    sendResetPassword: async ({ user, token }) => {
      const link = env.ORIGIN + "/?token=" + encodeURIComponent(token);
      await mail.sendMail({
        from: "Folio <studio@example.test>",
        to: user.email,
        subject: "Set your Folio password",
        text: "Choose a password within 30 minutes: " + link,
      });
    },
  },
});
