import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReportCard from "../components/ReportCard";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../utils/api";

const slides = [
  {
    category: "Pothole",
    location: "Karol Bagh",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Road_pothole.jpg/1280px-Road_pothole.jpg",
    fallback: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1280&q=80"
  },
  {
    category: "Garbage",
    location: "Lajpat Nagar",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Garbage_on_the_street.jpg/1280px-Garbage_on_the_street.jpg",
    fallback: "https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=1280&q=80"
  },
  {
    category: "Broken Streetlight",
    location: "Dwarka",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Cracked_road.jpg/1280px-Cracked_road.jpg",
    fallback: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1280&q=80"
  },
  {
    category: "Damaged Road",
    location: "Rohini",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Pothole_in_road.jpg/1280px-Pothole_in_road.jpg",
    fallback: "https://images.unsplash.com/photo-1580501170888-8069fca8f56a?auto=format&fit=crop&w=1280&q=80"
  }
];

function FeedPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortMode, setSortMode] = useState("top");
  const [activeSlide, setActiveSlide] = useState(0);
  const [votingId, setVotingId] = useState("");

  const { token, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function fetchReports() {
      try {
        setLoading(true);
        const data = await apiRequest("/api/reports");
        setReports(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchReports();
  }, []);

  const sortedReports = useMemo(() => {
    const copy = [...reports];
    if (sortMode === "new") {
      return copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return copy.sort((a, b) => b.votes - a.votes || new Date(b.createdAt) - new Date(a.createdAt));
  }, [reports, sortMode]);

  const stats = useMemo(() => {
    const totalVotes = reports.reduce((sum, item) => sum + item.votes, 0);
    const resolved = reports.filter((item) => item.status === "resolved").length;
    return {
      reportsFiled: reports.length,
      votesCast: totalVotes,
      resolved
    };
  }, [reports]);

  async function handleVote(reportId) {
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setVotingId(reportId);
      const updated = await apiRequest(`/api/reports/${reportId}/vote`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` }
      });

      setReports((prev) => prev.map((item) => (item._id === reportId ? updated : item)));
    } catch (err) {
      setError(err.message);
    } finally {
      setVotingId("");
    }
  }

  function scrollToFeed() {
    const target = document.getElementById("feed-section");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <>
      <section className="hero-wrap">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><i />Live civic reporting - Delhi NCR</span>
            <h1>
              Safer roads
              <br />
              start with <span>you.</span>
            </h1>
            <p>Report hazards in seconds and help authorities prioritize what matters most.</p>
            <div className="hero-actions">
              <button type="button" className="btn btn-primary" onClick={() => navigate("/submit")}>Report an issue</button>
              <button type="button" className="btn btn-ghost" onClick={scrollToFeed}>Browse reports ↓</button>
            </div>
            <div className="stats-row">
              <div><strong>{stats.reportsFiled}</strong><span>Reports filed</span></div>
              <div><strong>{stats.votesCast}</strong><span>Votes cast</span></div>
              <div><strong>{stats.resolved}</strong><span>Resolved</span></div>
            </div>
          </div>

          <div className="hero-slideshow">
            {slides.map((slide, index) => (
              <div key={slide.category} className={`slide ${index === activeSlide ? "active" : ""}`}>
                <img
                  src={slide.src}
                  alt={slide.category}
                  onError={(event) => {
                    if (event.currentTarget.src !== slide.fallback) {
                      event.currentTarget.src = slide.fallback;
                    }
                  }}
                />
                <div className="slide-overlay" />
                <div className="slide-info">
                  <div className="dots">
                    {slides.map((dot, dotIndex) => (
                      <button
                        key={dot.category}
                        type="button"
                        className={dotIndex === activeSlide ? "active" : ""}
                        onClick={() => setActiveSlide(dotIndex)}
                        aria-label={`Show slide ${dotIndex + 1}`}
                      />
                    ))}
                  </div>
                  <span className="slide-badge"><i />{slide.category} - {slide.location}</span>
                </div>
              </div>
            ))}
            <span key={activeSlide} className="slide-progress" />
          </div>
        </div>
      </section>

      <section id="feed-section" className="feed-wrap container">
        <header className="feed-header">
          <h2>Active reports</h2>
          <span className="count-pill">{reports.length}</span>
        </header>

        <div className="sort-tabs">
          <button type="button" className={sortMode === "top" ? "active" : ""} onClick={() => setSortMode("top")}>Top voted</button>
          <button type="button" className={sortMode === "new" ? "active" : ""} onClick={() => setSortMode("new")}>Newest</button>
        </div>

        {error && <p className="form-banner error">{error}</p>}
        {loading && <p className="muted">Loading reports...</p>}

        <div className="feed-list">
          {!loading && sortedReports.length === 0 && <p className="muted">No reports yet. Be the first to report a hazard.</p>}
          {sortedReports.map((report) => (
            <ReportCard
              key={report._id}
              report={report}
              currentUserId={user?.id}
              onVote={handleVote}
              isVoting={votingId === report._id}
            />
          ))}
        </div>
      </section>
    </>
  );
}

export default FeedPage;
