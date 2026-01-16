const express = require("express");
const { db } = require("../config/firebaseAdmin");
const {
  registerWithEmail,
  loginWithEmail,
} = require("../services/firebaseAuthService");

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { email, password, displayName } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const authData = await registerWithEmail(email, password);

    const uid = authData.localId;
    const token = authData.idToken;

    const userRef = db.collection("users").doc(uid);
    const now = new Date();

    await userRef.set(
      {
        id: uid,
        email,
        displayName: displayName || email.split("@")[0],
        createdAt: now,
        updatedAt: now,
      },
      { merge: true },
    );

    const userSnapshot = await userRef.get();
    const user = userSnapshot.data();

    return res.status(201).json({
      user,
      token,
    });
  } catch (error) {
    console.error("Register error", error && error.message, error && error.response && error.response.data);
    if (
      error.response &&
      error.response.data &&
      error.response.data.error &&
      error.response.data.error.message
    ) {
      const message = error.response.data.error.message;

      if (message === "EMAIL_EXISTS") {
        return res.status(400).json({ message: "Email already in use" });
      }

      return res.status(400).json({ message });
    }

    return res.status(500).json({ message: "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const authData = await loginWithEmail(email, password);

    const uid = authData.localId;
    const token = authData.idToken;

    const userRef = db.collection("users").doc(uid);
    const snapshot = await userRef.get();

    if (!snapshot.exists) {
      const now = new Date();

      await userRef.set({
        id: uid,
        email,
        displayName: email.split("@")[0],
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await userRef.update({
        updatedAt: new Date(),
      });
    }

    const userSnapshot = await userRef.get();
    const user = userSnapshot.data();

    return res.json({
      user,
      token,
    });
  } catch (error) {
    console.error("Login error", error && error.message, error && error.response && error.response.data);
    if (
      error.response &&
      error.response.data &&
      error.response.data.error &&
      error.response.data.error.message
    ) {
      const message = error.response.data.error.message;

      if (message === "EMAIL_NOT_FOUND" || message === "INVALID_PASSWORD") {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      return res.status(400).json({ message });
    }

    return res.status(500).json({ message: "Login failed" });
  }
});

module.exports = router;
