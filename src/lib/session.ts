export const PENDING_COOKIE = "vridhi_pending_phone";
export const SESSION_COOKIE = "vridhi_session_phone";

/** Fixed code for the dummy OTP step. No SMS is sent. */
export const DUMMY_OTP = "123456";

export const pendingCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 10,
};

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 7,
};
