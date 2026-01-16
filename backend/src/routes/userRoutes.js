const express = require("express");
const { db } = require("../config/firebaseAdmin");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/me", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const snapshot = await db.collection("users").doc(uid).get();

    if (!snapshot.exists) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = snapshot.data();

    const postsSnapshot = await db
      .collection("posts")
      .where("authorId", "==", uid)
      .orderBy("createdAt", "desc")
      .limit(50)
      .get();

    const posts = postsSnapshot.docs.map((doc) => doc.data());

    return res.json({ user, posts });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load profile" });
  }
});

router.get("/me/bookmarks", authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;

    const bookmarksSnapshot = await db
      .collection("bookmarks")
      .where("userId", "==", uid)
      .orderBy("createdAt", "desc")
      .limit(50)
      .get();

    const bookmarks = bookmarksSnapshot.docs.map((doc) => doc.data());
    const postIds = bookmarks.map((b) => b.postId);

    if (!postIds.length) {
      return res.json({ items: [] });
    }

    const postsSnapshot = await db
      .collection("posts")
      .where("id", "in", postIds.slice(0, 10))
      .get();

    const posts = postsSnapshot.docs.map((doc) => doc.data());

    return res.json({ items: posts });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load bookmarks" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const snapshot = await db.collection("users").doc(id).get();

    if (!snapshot.exists) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = snapshot.data();

    const postsSnapshot = await db
      .collection("posts")
      .where("authorId", "==", id)
      .orderBy("createdAt", "desc")
      .limit(50)
      .get();

    const posts = postsSnapshot.docs.map((doc) => doc.data());

    return res.json({ user, posts });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load user profile" });
  }
});

module.exports = router;

