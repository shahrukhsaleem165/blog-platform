const express = require("express");
const { db } = require("../config/firebaseAdmin");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", authMiddleware, async (req, res) => {
  try {
    const { title, content, tags } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: "Title and content are required" });
    }

    const now = new Date();
    const docRef = db.collection("posts").doc();

    const post = {
      id: docRef.id,
      title,
      content,
      tags: Array.isArray(tags) ? tags : [],
      authorId: req.user.uid,
      authorName: req.user.displayName || req.user.email,
      likesCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    await docRef.set(post);

    return res.status(201).json({ post });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create post" });
  }
});

router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, tags } = req.body;
    const postRef = db.collection("posts").doc(id);
    const snapshot = await postRef.get();

    if (!snapshot.exists) {
      return res.status(404).json({ message: "Post not found" });
    }

    const post = snapshot.data();

    if (post.authorId !== req.user.uid) {
      return res.status(403).json({ message: "Not allowed to edit this post" });
    }

    const updates = {
      updatedAt: new Date(),
    };

    if (title) {
      updates.title = title;
    }

    if (content) {
      updates.content = content;
    }

    if (Array.isArray(tags)) {
      updates.tags = tags;
    }

    await postRef.update(updates);

    const updated = await postRef.get();

    return res.json({ post: updated.data() });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update post" });
  }
});

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const postRef = db.collection("posts").doc(id);
    const snapshot = await postRef.get();

    if (!snapshot.exists) {
      return res.status(404).json({ message: "Post not found" });
    }

    const post = snapshot.data();

    if (post.authorId !== req.user.uid) {
      return res.status(403).json({ message: "Not allowed to delete this post" });
    }

    const batch = db.batch();

    batch.delete(postRef);

    const commentsSnapshot = await db
      .collection("comments")
      .where("postId", "==", id)
      .get();

    commentsSnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });

    const likesSnapshot = await db
      .collection("likes")
      .where("postId", "==", id)
      .get();

    likesSnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });

    const bookmarksSnapshot = await db
      .collection("bookmarks")
      .where("postId", "==", id)
      .get();

    bookmarksSnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete post" });
  }
});

router.get("/", async (req, res) => {
  try {
    const { search, tag, authorId } = req.query;
    let query = db.collection("posts");

    if (authorId) {
      query = query.where("authorId", "==", authorId);
    }

    if (tag) {
      query = query.where("tags", "array-contains", tag);
    }

    query = query.orderBy("createdAt", "desc").limit(50);

    const snapshot = await query.get();
    let posts = snapshot.docs.map((doc) => doc.data());

    if (search) {
      const lowered = String(search).toLowerCase();

      posts = posts.filter((post) =>
        String(post.title || "")
          .toLowerCase()
          .includes(lowered),
      );
    }

    return res.json({ items: posts });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load posts" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.collection("posts").doc(id).get();

    if (!doc.exists) {
      return res.status(404).json({ message: "Post not found" });
    }

    const post = doc.data();

    return res.json({ post });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load post" });
  }
});

router.get("/:id/comments", async (req, res) => {
  try {
    const { id } = req.params;

    const snapshot = await db
      .collection("comments")
      .where("postId", "==", id)
      .orderBy("createdAt", "asc")
      .get();

    const comments = snapshot.docs.map((doc) => doc.data());

    return res.json({ items: comments });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load comments" });
  }
});

router.post("/:id/comments", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ message: "Text is required" });
    }

    const postRef = db.collection("posts").doc(id);
    const postSnapshot = await postRef.get();

    if (!postSnapshot.exists) {
      return res.status(404).json({ message: "Post not found" });
    }

    const commentRef = db.collection("comments").doc();
    const now = new Date();

    const comment = {
      id: commentRef.id,
      postId: id,
      userId: req.user.uid,
      authorName: req.user.displayName || req.user.email,
      text,
      createdAt: now,
    };

    await commentRef.set(comment);

    return res.status(201).json({ comment });
  } catch (error) {
    return res.status(500).json({ message: "Failed to add comment" });
  }
});

router.post("/:id/like", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const uid = req.user.uid;
    const likeRef = db.collection("likes").doc(`${id}_${uid}`);
    const postRef = db.collection("posts").doc(id);

    const result = await db.runTransaction(async (tx) => {
      const postSnapshot = await tx.get(postRef);

      if (!postSnapshot.exists) {
        throw new Error("Post not found");
      }

      const likeSnapshot = await tx.get(likeRef);
      const post = postSnapshot.data();
      let likesCount = post.likesCount || 0;
      let liked;

      if (likeSnapshot.exists) {
        tx.delete(likeRef);
        likesCount = Math.max(0, likesCount - 1);
        liked = false;
      } else {
        tx.set(likeRef, {
          id: likeRef.id,
          postId: id,
          userId: uid,
          createdAt: new Date(),
        });
        likesCount += 1;
        liked = true;
      }

      tx.update(postRef, { likesCount });

      return { liked, likesCount };
    });

    return res.json(result);
  } catch (error) {
    if (error.message === "Post not found") {
      return res.status(404).json({ message: "Post not found" });
    }

    return res.status(500).json({ message: "Failed to toggle like" });
  }
});

router.post("/:id/bookmark", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const uid = req.user.uid;
    const bookmarkRef = db.collection("bookmarks").doc(`${uid}_${id}`);

    const snapshot = await bookmarkRef.get();

    if (snapshot.exists) {
      await bookmarkRef.delete();
      return res.json({ bookmarked: false });
    }

    await bookmarkRef.set({
      id: bookmarkRef.id,
      postId: id,
      userId: uid,
      createdAt: new Date(),
    });

    return res.json({ bookmarked: true });
  } catch (error) {
    return res.status(500).json({ message: "Failed to toggle bookmark" });
  }
});

module.exports = router;

