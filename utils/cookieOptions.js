// Computed at request time so NODE_ENV set by dotenv is always respected.
export const getCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    // "none" lets the cookie work when the API is called directly from a
    // different origin (e.g. Vercel frontend -> Render backend). It is also
    // valid when the API is reached through the Vercel /api rewrite.
    sameSite: isProduction ? "none" : "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  };
};

export const getClearCookieOptions = () => {
  const { maxAge, ...options } = getCookieOptions();
  return { ...options, expires: new Date(0) };
};
