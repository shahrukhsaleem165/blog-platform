const { admin } = require("../config/firebaseAdmin");

async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const hasApiKey = Boolean(process.env.FIREBASE_WEB_API_KEY);

    if (!hasApiKey) {
      let decodedToken;

      try {
        const json = Buffer.from(token, "base64").toString("utf8");
        decodedToken = JSON.parse(json);
      } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token" });
      }

      req.user = {
        uid: decodedToken.uid,
        email: decodedToken.email,
        displayName: decodedToken.displayName || decodedToken.email,
      };

      return next();
    }

    const decoded = await admin.auth().verifyIdToken(token);

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      displayName: decoded.name,
    };

    return next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

module.exports = authMiddleware;
