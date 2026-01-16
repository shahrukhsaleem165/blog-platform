import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import apiClient from "../../api/client";
import useAuth from "../../hooks/useAuth.js";

function renderContent(content) {
  if (!content || !Array.isArray(content.blocks)) {
    if (typeof content === "string") {
      return <p>{content}</p>;
    }
    return null;
  }

  return content.blocks.map((block) => {
    if (block.type === "header") {
      const level = block.data.level || 2;

      const Tag = `h${Math.min(Math.max(level, 1), 4)}`;

      return (
        <Tag key={block.id}>{block.data.text}</Tag>
      );
    }

    if (block.type === "paragraph") {
      return (
        <p key={block.id}>{block.data.text}</p>
      );
    }

    return null;
  });
}

function PostDetailPage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [likeUpdating, setLikeUpdating] = useState(false);
  const [bookmarkUpdating, setBookmarkUpdating] = useState(false);
  const [error, setError] = useState("");

  const isAuthor = user && post && user.id === post.authorId;

  useEffect(() => {
    async function load() {
      try {
        const [postResponse, commentsResponse] = await Promise.all([
          apiClient.get(`/posts/${postId}`),
          apiClient.get(`/posts/${postId}/comments`),
        ]);

        setPost(postResponse.data.post);
        setComments(commentsResponse.data.items || []);
      } catch {
        setError("Failed to load post");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [postId]);

  async function handleDelete() {
    if (!window.confirm("Delete this story? This cannot be undone.")) {
      return;
    }

    try {
      await apiClient.delete(`/posts/${postId}`);
      navigate("/dashboard");
    } catch {
      setError("Failed to delete post");
    }
  }

  async function handleCommentSubmit(event) {
    event.preventDefault();

    if (!newComment.trim()) {
      return;
    }

    setCommentSubmitting(true);

    try {
      const response = await apiClient.post(`/posts/${postId}/comments`, {
        text: newComment.trim(),
      });
      setComments((previous) => [...previous, response.data.comment]);
      setNewComment("");
    } catch {
      setError("Failed to add comment");
    } finally {
      setCommentSubmitting(false);
    }
  }

  async function handleToggleLike() {
    if (!user) {
      navigate("/login");
      return;
    }

    setLikeUpdating(true);

    try {
      const response = await apiClient.post(`/posts/${postId}/like`);
      setPost((previous) =>
        previous
          ? {
              ...previous,
              likesCount: response.data.likesCount,
            }
          : previous,
      );
    } catch {
      setError("Failed to update like");
    } finally {
      setLikeUpdating(false);
    }
  }

  async function handleToggleBookmark() {
    if (!user) {
      navigate("/login");
      return;
    }

    setBookmarkUpdating(true);

    try {
      await apiClient.post(`/posts/${postId}/bookmark`);
    } catch {
      setError("Failed to update bookmark");
    } finally {
      setBookmarkUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-2/3 rounded bg-slate-800" />
        <div className="h-4 w-1/3 rounded bg-slate-800" />
        <div className="h-80 w-full rounded bg-slate-800" />
      </div>
    );
  }

  if (!post) {
    return (
      <p className="text-sm text-slate-400">
        This story could not be found or has been removed.
      </p>
    );
  }

  const createdAtLabel = post.createdAt?._seconds
    ? new Date(post.createdAt._seconds * 1000).toLocaleDateString()
    : "";

  return (
    <article className="space-y-10">
      <header className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-400">
            Story
          </p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            {post.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
          <Link
            to={`/profile/${post.authorId}`}
            className="flex items-center gap-2 rounded-full bg-slate-900/70 px-3 py-1 text-xs font-medium text-slate-100 ring-1 ring-slate-800 hover:text-emerald-400"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] font-semibold text-emerald-300">
              {post.authorName?.[0]?.toUpperCase() || "A"}
            </span>
            <span>{post.authorName}</span>
          </Link>
          {createdAtLabel && <span>• {createdAtLabel}</span>}
          <span>• {post.likesCount || 0} likes</span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {isAuthor && (
              <>
                <button
                  type="button"
                  onClick={() => navigate(`/editor/${post.id}`)}
                  className="rounded-full border border-slate-700 px-3 py-1 text-xs font-medium text-slate-300 hover:border-emerald-500 hover:text-emerald-400"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="rounded-full border border-rose-500/60 px-3 py-1 text-xs font-medium text-rose-300 hover:border-rose-400 hover:text-rose-200"
                >
                  Delete
                </button>
              </>
            )}
            <button
              type="button"
              disabled={likeUpdating}
              onClick={handleToggleLike}
              className="rounded-full border border-slate-700 px-3 py-1 text-xs font-medium text-slate-300 hover:border-emerald-500 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {likeUpdating ? "Updating..." : "Like"}
            </button>
            <button
              type="button"
              disabled={bookmarkUpdating}
              onClick={handleToggleBookmark}
              className="rounded-full border border-slate-700 px-3 py-1 text-xs font-medium text-slate-300 hover:border-emerald-500 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {bookmarkUpdating ? "Saving..." : "Bookmark"}
            </button>
          </div>
        </div>
      </header>
      <section className="prose prose-slate prose-invert max-w-none">
        {renderContent(post.content)}
      </section>
      <section className="mt-8 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
          Comments
        </h2>
        {error && (
          <p className="text-sm text-rose-400" role="alert">
            {error}
          </p>
        )}
        {user && (
          <form onSubmit={handleCommentSubmit} className="space-y-2">
            <textarea
              value={newComment}
              onChange={(event) => setNewComment(event.target.value)}
              placeholder="Share your thoughts..."
              rows={3}
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none ring-0 transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={commentSubmitting}
                className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {commentSubmitting ? "Posting..." : "Post comment"}
              </button>
            </div>
          </form>
        )}
        {comments.length === 0 ? (
          <p className="text-sm text-slate-500">
            No comments yet. Be the first to respond.
          </p>
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => (
              <li
                key={comment.id}
                className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-sm"
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-medium text-slate-200">
                    {comment.authorName}
                  </span>
                </div>
                <p className="mt-2 text-slate-100">{comment.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}

export default PostDetailPage;
