import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../utils/api";

const categories = [
  { label: "Pothole", emoji: "🕳", className: "cat-pothole" },
  { label: "Garbage", emoji: "🗑", className: "cat-garbage" },
  { label: "Broken Streetlight", emoji: "💡", className: "cat-streetlight" },
  { label: "Damaged Road", emoji: "🚧", className: "cat-damaged" }
];

function SubmitPage() {
  const [category, setCategory] = useState("Pothole");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const { token } = useAuth();
  const navigate = useNavigate();

  function handleImageSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target.result;
      setImageUrl(base64);
      setImagePreview(base64);
    };
    reader.readAsDataURL(file);
  }

  function handleCameraCapture(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target.result;
      setImageUrl(base64);
      setImagePreview(base64);
    };
    reader.readAsDataURL(file);
  }

  function getLocation() {
    setGeoLoading(true);
    if (!navigator.geolocation) {
      setError("Geolocation not supported by your browser");
      setGeoLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude: lat, longitude: lng } = position.coords;
        setLatitude(lat);
        setLongitude(lng);
        setLocation(`(${lat.toFixed(4)}, ${lng.toFixed(4)})`);
        setGeoLoading(false);
      },
      (err) => {
        setError("Unable to get location. Please enable location services.");
        setGeoLoading(false);
      }
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccess("");
    setError("");

    // Validate form
    if (!category || !description || !location) {
      setError("All fields are required");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        category,
        description,
        location,
        // Temporarily skip image to debug
        imageUrl: null,
        latitude: latitude || null,
        longitude: longitude || null
      };

      console.log("Submitting report:", payload);

      const result = await apiRequest("/api/reports", {
        method: "POST",
        headers: { 
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      console.log("Report created:", result);
      setSuccess("Report submitted successfully. Redirecting to feed...");
      setTimeout(() => navigate("/"), 700);
    } catch (err) {
      console.error("Report submission error:", err);
      setError(err.message || "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="submit-page container">
      <Link className="back-link" to="/">← Back to reports</Link>
      {success && <div className="form-banner success toast">{success}</div>}
      {error && <div className="form-banner error">{error}</div>}

      <form className="submit-card" onSubmit={handleSubmit}>
        <header>
          <span className="pin-dot" />
          <h2>Report a hazard</h2>
        </header>

        <div className="category-grid">
          {categories.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`category-tile ${item.className} ${category === item.label ? "active" : ""}`}
              onClick={() => setCategory(item.label)}
            >
              <span>{item.emoji}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            minLength={8}
            placeholder="Describe the issue and nearby landmark"
            required
          />
        </label>

        <div className="location-section">
          <label>
            Location
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Street, area, landmark"
              required
            />
          </label>
          <button
            type="button"
            className="btn btn-small"
            onClick={getLocation}
            disabled={geoLoading}
          >
            {geoLoading ? "Getting location..." : "📍 Use current location"}
          </button>
        </div>

        <div className="image-upload-section">
          <label>Photo (optional)</label>
          <div className="image-buttons">
            <button
              type="button"
              className="btn btn-small"
              onClick={() => cameraInputRef.current?.click()}
            >
              📷 Take photo
            </button>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => fileInputRef.current?.click()}
            >
              🖼 Upload image
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            style={{ display: "none" }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleCameraCapture}
            style={{ display: "none" }}
          />
          {imagePreview && (
            <div className="image-preview">
              <img src={imagePreview} alt="Preview" />
              <button
                type="button"
                className="remove-image"
                onClick={() => {
                  setImageUrl("");
                  setImagePreview("");
                }}
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-navy full" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit report"}
        </button>
      </form>
    </section>
  );
}

export default SubmitPage;
