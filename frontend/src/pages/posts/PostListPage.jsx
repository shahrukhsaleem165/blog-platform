import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import apiClient from "../../api/client";

function PostListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const search = searchParams.get("search") || "";
  const tag = searchParams.get("tag") || "";

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const response = await apiClient.get("/posts", {
          params: {
            search: search || undefined,
            tag: tag || undefined,
          },
        });
        setPosts(response.data.items || []);
      } catch {
        setPosts([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [search, tag]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextSearch = formData.get("search")?.toString() || "";
    const nextTag = formData.get("tag")?.toString() || "";

    const next = {};

    if (nextSearch) {
      next.search = nextSearch;
    }
    if (nextTag) {
      next.tag = nextTag;
    }

    setSearchParams(next);
  }

  return (
    <div>
      <section className="flex-between page-header" style={{ alignItems: 'flex-end' }}>
        <div>
          <p className="page-label">
            Discover
          </p>
          <h1 className="page-title">
            Stories from the community
          </h1>
          <p className="page-subtitle">
            Search, filter, and explore posts from writers across different
            topics and interests.
          </p>
        </div>
        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}
        >
          <input
            name="search"
            defaultValue={search}
            placeholder="Search by title"
            style={{ width: '250px', maxWidth: '100%' }}
          />
          <input
            name="tag"
            defaultValue={tag}
            placeholder="Tag"
            style={{ width: '150px', maxWidth: '100%' }}
          />
          <button
            type="submit"
            className="button"
            style={{ 
              backgroundColor: '#10b981', 
              color: '#fff', 
              padding: '0.5rem 1rem', 
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Search
          </button>
        </form>
      </section>
      <section className="content-card">
        {loading ? (
          <div style={{ opacity: 0.5 }}>Loading...</div>
        ) : posts.length === 0 ? (
          <p className="empty-state">
            No stories match your search yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {posts.map((post) => {
              const tagList = Array.isArray(post.tags) ? post.tags : [];
              const createdAtLabel = post.createdAt?._seconds
                ? new Date(post.createdAt._seconds * 1000).toLocaleDateString()
                : "";

              return (
                <li
                  key={post.id}
                  className="list-item"
                >
                  <Link
                    to={`/posts/${post.id}`}
                    style={{ display: 'block' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem' }}>
                          {post.title}
                        </h3>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {tagList.map(tag => (
                            <span key={tag} style={{ 
                              fontSize: '0.75rem', 
                              backgroundColor: '#f1f5f9', 
                              padding: '0.125rem 0.5rem', 
                              borderRadius: '9999px',
                              color: '#64748b'
                            }}>
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <span style={{ fontSize: '0.85rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                        {createdAtLabel}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export default PostListPage;
