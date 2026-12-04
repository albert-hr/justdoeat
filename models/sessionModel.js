const crypto = require("crypto");
const { parseCookies } = require("../utils/http");
const { findUserById, sanitizeUser } = require("./userModel");
const { findFictitiousUserById, sanitizeFictitiousUser } = require("./fictitiousUserModel");

// Sessao sem estado: o cookie carrega o usuario assinado com HMAC. Assim o login
// sobrevive a reinicios do servidor e a instancias diferentes da Vercel, onde o
// disco (/tmp) nao e compartilhado entre execucoes.
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const SESSION_SECRET = process.env.SESSION_SECRET || "justdoeat-sessao-padrao-troque-em-producao";

function sign(payload) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
}

function encodeToken(data) {
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeToken(token) {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch (error) {
    return null;
  }
}

function cookieFlags(req) {
  const secure = req && (req.headers["x-forwarded-proto"] === "https" || req.socket?.encrypted);
  return `HttpOnly; SameSite=Lax; Path=/${secure ? "; Secure" : ""}`;
}

function createSession(res, userId, req) {
  const stored = findUserById(userId);
  const snapshot = stored ? sanitizeUser(stored) : null;
  const token = encodeToken({
    uid: userId,
    user: snapshot,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000
  });

  res.setHeader("Set-Cookie", `sessionId=${encodeURIComponent(token)}; ${cookieFlags(req)}; Max-Age=${SESSION_MAX_AGE_SECONDS}`);
}

function clearSession(req, res) {
  res.setHeader("Set-Cookie", `sessionId=; ${cookieFlags(req)}; Max-Age=0`);
}

function getCurrentUser(req) {
  const data = decodeToken(parseCookies(req).sessionId);
  if (!data) return null;

  const fictitious = findFictitiousUserById(data.uid);
  if (fictitious) return sanitizeFictitiousUser(fictitious);

  return findUserById(data.uid) || data.user || null;
}

module.exports = {
  clearSession,
  createSession,
  getCurrentUser
};
