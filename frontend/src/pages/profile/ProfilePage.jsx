import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import apiClient from "../../api/client";

function ProfilePage() {
  const { userId } = useParams();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const response = await apiClient.get(`/users/${userId}`);
        setProfile(response.data.user);
        setPosts(response.data.posts || []);
      } catch {
        setProfile(null);
        setPosts([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [userId]);

  if (loading) {
    return (
      <div style={{ opacity: 0.5 }}>Loading...</div>
    );
  }

  if (!profile) {
    return (
      <p className="empty-state">
        This profile could not be found.
      </p>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div className="navbar-logo" style={{ width: '4rem', height: '4rem', fontSize: '1.5rem' }}>
            {(profile.displayName || profile.email)?.[0]?.toUpperCase() || "U"}
          </div>
          <div>
            <h1 className="page-title">{profile.displayName || profile.email}</h1>
            <p className="page-subtitle">{profile.email}</p>
          </div>
        </div>
      </div>

      <section className="content-card">
        <h2 style={{ fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: '1rem' }}>
          Portfolio Website
        </h2>
        <a 
          href="https://dev-aykays.pantheonsite.io/robo/" 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ color: '#10b981', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
        >
          https://dev-aykays.pantheonsite.io/robo/
          <span style={{ fontSize: '1.2em' }}>↗</span>
        </a>
      </section>

      <section className="content-card">
        <h2 style={{ fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b', marginBottom: '1rem' }}>
          Stories by {profile.displayName || profile.email}
        </h2>
        {posts.length === 0 ? (
          <p className="empty-state">
            No published stories yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {posts.map((post) => (
              <li key={post.id} className="list-item">
                <Link
                  to={`/posts/${post.id}`}
                  style={{ display: 'block' }}
                >
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#0f172a' }}>{post.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>
                    Published on {new Date(post.createdAt._seconds * 1000).toLocaleDateString()}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default ProfilePage;
