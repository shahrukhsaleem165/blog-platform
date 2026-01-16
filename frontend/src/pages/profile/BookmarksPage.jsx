import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../../api/client";

function BookmarksPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const response = await apiClient.get("/users/me/bookmarks");
        setPosts(response.data.items || []);
      } catch {
        setPosts([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-400">
          Library
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Bookmarked stories
        </h1>
      </div>
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6">
        {loading ? (
          <div className="space-y-3">
            <div className="h-5 w-2/3 rounded bg-slate-800" />
            <div className="h-5 w-1/2 rounded bg-slate-800" />
          </div>
        ) : posts.length === 0 ? (
          <p className="text-sm text-slate-400">
            You have not bookmarked any stories yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {posts.map((post) => (
              <li key={post.id} className="py-3 text-sm">
                <Link
                  to={`/posts/${post.id}`}
                  className="font-medium text-slate-100 hover:text-emerald-400"
                >
                  {post.title}
                </Link>
                <p className="mt-1 text-xs text-slate-500">
                  {post.authorName}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default BookmarksPage;
