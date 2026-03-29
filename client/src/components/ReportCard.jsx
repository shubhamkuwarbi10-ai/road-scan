const CATEGORY_CLASSES = {
  Pothole: "cat-pothole",
  Garbage: "cat-garbage",
  "Broken Streetlight": "cat-streetlight",
  "Damaged Road": "cat-damaged"
};

function timeAgo(value) {
  const date = new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function ReportCard({ report, currentUserId, onVote, isVoting }) {
  const categoryClass = CATEGORY_CLASSES[report.category] || "cat-pothole";
  const hasVoted = (report.voters || []).some((voter) => String(voter) === String(currentUserId));
  const maxVotes = 30;
  const urgencyPercent = Math.min(Math.round((report.votes / maxVotes) * 100), 100);

  return (
    <article className={`report-card ${categoryClass}`}>
      {report.imageUrl && (
        <img src={report.imageUrl} alt={report.category} className="report-image" />
      )}
      <div className="report-content">
        <div className="report-top">
          <span className={`chip ${categoryClass}`}>{report.category}</span>
          <span className="muted">{timeAgo(report.createdAt)}</span>
        </div>

        <div className="urgency-row">
          <span>Urgency</span>
          <div className="urgency-track">
            <span style={{ width: `${urgencyPercent}%` }} />
          </div>
        </div>

        <p className="report-description">{report.description}</p>

        <footer className="report-footer">
          <div className="report-location">
            <span className="pin-dot" />
            <span>{report.location}</span>
          </div>

          <button
            type="button"
            className={`vote-btn ${hasVoted ? "voted" : ""}`}
            onClick={() => onVote(report._id)}
            disabled={hasVoted || isVoting}
          >
            <span className="triangle" aria-hidden="true">▲</span>
            <span>{report.votes}</span>
          </button>
        </footer>
      </div>
    </article>
  );
}

export default ReportCard;
