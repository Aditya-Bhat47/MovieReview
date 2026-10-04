import { useEffect, useState } from "react";
import { authFetch, clearAuth, loadAuth, saveAuth } from "./auth.js";
import "./App.css";
import "./extras.css";

const API = `${import.meta.env.VITE_API_URL ?? ""}/api`;
const BRAND = "Reel Notes"; // <- put your site name here
const JSON_HEADERS = { "Content-Type": "application/json" };

/* ---------- helpers ---------- */

async function getJson(url) {
  const res = await fetch(url);
  const text = await res.text();
  if (!res.ok || !text) throw new Error("Not found");
  return JSON.parse(text);
}

function embedUrl(link) {
  if (!link) return null;
  try {
    const u = new URL(link);
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (u.pathname.startsWith("/embed/")) return link;
    }
    if (u.hostname === "youtu.be") return `https://www.youtube.com/embed${u.pathname}`;
  } catch {
    /* not a valid URL */
  }
  return null;
}

function formatDate(value) {
  return value
    ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
    : "";
}

function useHash() {
  const [hash, setHash] = useState(window.location.hash.slice(1));
  useEffect(() => {
    const onChange = () => setHash(window.location.hash.slice(1));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

/* ---------- stars ---------- */

function Stars({ value = 0, onChange }) {
  const nums = [1, 2, 3, 4, 5];
  if (!onChange) {
    return (
      <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
        {nums.map((n) => (
          <span key={n} className={n <= Math.round(value) ? "on" : ""}>★</span>
        ))}
      </span>
    );
  }
  return (
    <span className="stars pick">
      {nums.map((n) => (
        <button
          type="button"
          key={n}
          className={n <= value ? "on" : ""}
          onClick={() => onChange(n)}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          aria-pressed={n === value}
        >
          ★
        </button>
      ))}
    </span>
  );
}

/* ---------- movie list (search) ---------- */

function MovieList() {
  const [movies, setMovies] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    const q = query.trim();
    const url = q ? `${API}/search?name=${encodeURIComponent(q)}` : API;

    const timer = setTimeout(() => {
      getJson(url)
        .then((d) => {
          if (!cancelled) {
            setMovies(d);
            setError("");
          }
        })
        .catch(() => {
          if (!cancelled)
            setError("Can't reach the server. Check that the Spring Boot app is running on port 8080.");
        });
    }, q ? 300 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <>
      <form className="search" onSubmit={(e) => e.preventDefault()} role="search">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search movies"
          aria-label="Search movies"
        />
        <button type="submit">Search</button>
      </form>

      {error ? (
        <p className="notice">{error}</p>
      ) : !movies ? (
        <p className="notice">Loading movies…</p>
      ) : movies.length === 0 ? (
        <p className="notice">
          {query.trim() ? `No movies match "${query}".` : "No movies yet. An admin can add some."}
        </p>
      ) : (
        <div className="grid">
          {movies.map((m) => (
            <a key={m.imdbId} className="poster-card" href={`#/movie/${m.imdbId}`}>
              <img src={m.poster} alt={`${m.title} poster`} loading="lazy" />
              <div className="poster-info">
                <h2>{m.title}</h2>
                <div className="card-rating">
                  {m.averageRating ? (
                    <>
                      <Stars value={m.averageRating} /> {m.averageRating.toFixed(1)}
                    </>
                  ) : (
                    "No ratings yet"
                  )}
                </div>
                <span>{m.reviewIds?.length ?? 0} reviews</span>
              </div>
            </a>
          ))}
        </div>
      )}
    </>
  );
}

/* ---------- movie detail + reviews ---------- */

function MovieDetail({ imdbId, user }) {
  const [movie, setMovie] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [rating, setRating] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editRating, setEditRating] = useState(0);

  useEffect(() => {
    setMovie(null);
    getJson(`${API}/${imdbId}`)
      .then((m) => {
        setMovie(m);
        setReviews([...(m.reviewIds ?? [])].reverse());
      })
      .catch(() => setError("This movie couldn't be found."));
  }, [imdbId]);

  async function submit(e) {
    e.preventDefault();
    if (!text.trim() || !rating) {
      setFormError("Choose a star rating and write a few words.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const res = await authFetch(`${API}/review`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ reviewBody: text.trim(), imdbId, rating }),
      });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setReviews((prev) => [created, ...prev]);
      setText("");
      setRating(0);
    } catch {
      setFormError("Your review wasn't saved. Try logging in again.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(r) {
    setEditingId(r.id);
    setEditText(r.body);
    setEditRating(r.rating || 0);
  }

  async function saveEdit(id) {
    if (!editText.trim() || !editRating) return;
    try {
      const res = await authFetch(`${API}/review/${id}`, {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify({ reviewBody: editText.trim(), rating: editRating }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setReviews((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setEditingId(null);
    } catch {
      alert("Couldn't save your changes.");
    }
  }

  async function removeReview(id) {
    if (!window.confirm("Delete this review?")) return;
    try {
      const res = await authFetch(`${API}/review/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch {
      alert("Couldn't delete the review.");
    }
  }

  if (error) return <p className="notice">{error}</p>;
  if (!movie) return <p className="notice">Loading…</p>;

  const trailer = embedUrl(movie.trailerLink);
  const backdrop = movie.backDrops?.[0];
  const rated = reviews.filter((r) => r.rating);
  const avg = rated.length ? rated.reduce((sum, r) => sum + r.rating, 0) / rated.length : 0;
  const canModify = (r) => user && (user.role === "ADMIN" || user.username === r.author);

  return (
    <article>
      <header className="hero" style={backdrop ? { backgroundImage: `url(${backdrop})` } : undefined}>
        <div className="hero-shade">
          <img className="hero-poster" src={movie.poster} alt={`${movie.title} poster`} />
          <div>
            <h1>{movie.title}</h1>
            <p className="meta">Released {movie.releaseDate}</p>
            {rated.length > 0 && (
              <div className="avg">
                <Stars value={avg} /> <strong>{avg.toFixed(1)}</strong> from {rated.length} rating
                {rated.length > 1 ? "s" : ""}
              </div>
            )}
            <ul className="genres">
              {movie.genres?.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      {trailer ? (
        <div className="trailer">
          <iframe src={trailer} title={`${movie.title} trailer`} allowFullScreen />
        </div>
      ) : (
        movie.trailerLink && (
          <a className="button" href={movie.trailerLink} target="_blank" rel="noreferrer">
            Watch trailer
          </a>
        )
      )}

      {movie.backDrops?.length > 1 && (
        <div className="strip">
          {movie.backDrops.slice(1).map((src) => (
            <img key={src} src={src} alt="" loading="lazy" />
          ))}
        </div>
      )}

      <section className="reviews">
        <h2>Reviews ({reviews.length})</h2>

        {user ? (
          <form onSubmit={submit}>
            <label>Your rating</label>
            <Stars value={rating} onChange={setRating} />
            <label htmlFor="review">Write a review</label>
            <textarea
              id="review"
              rows="4"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What did you think of this movie?"
            />
            {formError && <p className="error">{formError}</p>}
            <button className="button" disabled={saving}>
              {saving ? "Posting…" : "Post review"}
            </button>
          </form>
        ) : (
          <p className="notice">
            <a href="#/login">Log in</a> to rate and review this movie.
          </p>
        )}

        {reviews.length === 0 ? (
          <p className="notice">No reviews yet. Be the first to post one.</p>
        ) : (
          <ul className="review-list">
            {reviews.map((r) => (
              <li key={r.id}>
                {editingId === r.id ? (
                  <>
                    <Stars value={editRating} onChange={setEditRating} />
                    <textarea
                      rows="3"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      aria-label="Edit review"
                    />
                    <div className="review-actions">
                      <button
                        className="button"
                        onClick={() => saveEdit(r.id)}
                        disabled={!editText.trim() || !editRating}
                      >
                        Save
                      </button>
                      <button className="link-btn" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="review-head">
                      <strong>{r.author ?? "Anonymous"}</strong>
                      {r.rating ? <Stars value={r.rating} /> : null}
                    </div>
                    <p>{r.body}</p>
                    <div className="review-footer">
                      <time>{formatDate(r.createdAt)}</time>
                      {canModify(r) && (
                        <span className="review-actions">
                          <button className="link-btn" onClick={() => startEdit(r)}>
                            Edit
                          </button>
                          <button className="link-btn danger" onClick={() => removeReview(r.id)}>
                            Delete
                          </button>
                        </span>
                      )}
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}

/* ---------- login / register ---------- */

function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/auth/${mode}`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        setError(
          mode === "login"
            ? "Wrong username or password."
            : res.status === 409
            ? "That username is taken."
            : "Use a username of 3+ characters and a password of 6+."
        );
        return;
      }
      const data = await res.json();
      saveAuth(data);
      onLogin(data);
      window.location.hash = "#/";
    } catch {
      setError("Can't reach the server.");
    } finally {
      setBusy(false);
    }
  }

  const login = mode === "login";
  return (
    <div className="auth-box">
      <h1>{login ? "Log in" : "Create account"}</h1>
      <form onSubmit={submit}>
        <label htmlFor="u">Username</label>
        <input
          id="u"
          type="text"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
          autoComplete="username"
          required
        />
        <label htmlFor="p">Password</label>
        <input
          id="p"
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          autoComplete={login ? "current-password" : "new-password"}
          required
        />
        {error && <p className="error">{error}</p>}
        <button className="button" disabled={busy}>
          {login ? "Log in" : "Register"}
        </button>
      </form>
      <p className="switch">
        {login ? "New here? " : "Already have an account? "}
        <button
          type="button"
          className="link-btn"
          onClick={() => {
            setMode(login ? "register" : "login");
            setError("");
          }}
        >
          {login ? "Create an account" : "Log in"}
        </button>
      </p>
    </div>
  );
}

/* ---------- app shell ---------- */

export default function App() {
  const hash = useHash();
  const [user, setUser] = useState(loadAuth);

  useEffect(() => {
    const expired = () => {
      clearAuth();
      setUser(null);
    };
    window.addEventListener("auth-expired", expired);
    return () => window.removeEventListener("auth-expired", expired);
  }, []);

  function logout() {
    clearAuth();
    setUser(null);
  }

  const match = hash.match(/^\/movie\/(.+)$/);
  let page;
  if (match) page = <MovieDetail imdbId={match[1]} user={user} />;
  else if (hash === "/login") page = <AuthPage onLogin={setUser} />;
  else page = <MovieList />;

  return (
    <>
      <nav className="top">
        <a href="#/" className="brand">{BRAND}</a>
        <div className="nav-right">
          {user ? (
            <>
              <span>Hi, {user.username}</span>
              <button className="link-btn" onClick={logout}>Log out</button>
            </>
          ) : (
            <a href="#/login">Log in</a>
          )}
        </div>
      </nav>
      <main>{page}</main>
      <footer className="credit">
        Movie data and images from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
      </footer>
    </>
  );
}
