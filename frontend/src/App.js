import { useState, useEffect, useRef } from "react";

// Helper: extract YouTube video ID
const getVideoId = (url) => {
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.hostname === "youtu.be") return parsedUrl.pathname.substring(1);
    if (parsedUrl.searchParams.get("v")) return parsedUrl.searchParams.get("v");
    if (parsedUrl.pathname.includes("/live/")) return parsedUrl.pathname.split("/live/")[1];
    return null;
  } catch {
    return null;
  }
};

function App() {
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [videoId, setVideoId] = useState(null); // for live preview
  const [sliceDuration, setSliceDuration] = useState(0);

  const intervalRef = useRef(null);

  // PLAY preview in browser only
  const playPreview = () => {
    const id = getVideoId(youtubeUrl);
    if (!id) return alert("Invalid YouTube URL");
    setVideoId(id); // show iframe preview
    setMessage("Previewing video...");
  };

  // START: preview + optional backend session
  const startRecording = async () => {
    if (!youtubeUrl) return alert("Please enter YouTube URL");
    const id = getVideoId(youtubeUrl);
    if (!id) return alert("Invalid YouTube LIVE URL");

    setVideoId(id); // iframe preview
    setSliceDuration(0);
    setLoading(true);
    setMessage("Live preview started...");

    try {
      // Start backend session (optional)
      const res = await fetch("http://localhost:5000/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtubeUrl }),
      });
      const data = await res.json();
      setSessionId(data.sessionId);

      // Live duration counter for user feedback
      intervalRef.current = setInterval(() => {
        setSliceDuration((prev) => prev + 1);
      }, 1000);

      setMessage("Press STOP to slice & save.");
    } catch {
      setMessage("Backend not running");
    } finally {
      setLoading(false);
    }
  };

  // STOP: slice & save
  const stopRecording = async () => {
    if (!sessionId) return;

    setLoading(true);
    setMessage("Stopping & slicing video...");
    clearInterval(intervalRef.current);

    try {
      const res = await fetch("http://localhost:5000/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();

      setSliceDuration(data.sliceDuration || sliceDuration);
      setMessage(" Video sliced & saved in database");

      setSessionId(null);
     
    } catch {
      setMessage("Backend not running");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f7f7f2", padding: "40px", fontFamily: "Arial" }}>
      <div
        style={{
          background: "#fff",
          padding: "30px",
          borderRadius: "12px",
          maxWidth: "700px",
          margin: "auto",
          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
        }}
      >
        <h2 style={{ textAlign: "center" }}>Live Video Slicer</h2>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
        <input
          type="text"
          placeholder="Paste YouTube LIVE URL"
          value={youtubeUrl}
          onChange={(e) => setYoutubeUrl(e.target.value)}
          style={{ flex: 1,
      height: "42px",
      padding: "0 12px",
      fontSize: "14px",
      borderRadius: "8px",
      border: "1px solid #0f0e0e",
      outline: "none", }}
        />
        <button onClick={playPreview} style={{ height: "42px",
      padding: "0 18px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
      fontSize: "14px",
      fontWeight: "500",
      borderRadius: "8px",
      border: "none",
      backgroundColor: "#080808",
      color: "white",
      cursor: "pointer",
      transition: "0.2s ease", }}
       onMouseOver={(e) => (e.target.style.backgroundColor = "black")}
    onMouseOut={(e) => (e.target.style.backgroundColor = "black")}
      >
            ▶ 
          </button>
        </div>

        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          <button
            onClick={startRecording}
            disabled={loading || sessionId}
            style={{ padding: "8px 20px", cursor: "pointer" }}
          >
            START
          </button>
          <button
            onClick={stopRecording}
            disabled={loading || !sessionId}
            style={{ padding: "8px 20px", cursor: "pointer" }}
          >
            STOP
          </button>
        </div>

        {message && (
          <p style={{ marginTop: "20px", fontWeight: "bold", textAlign: "center", fontSize: "16px" }}>
            {message}
          </p>
        )}

        {(sessionId !== null || sliceDuration > 0) && (
          <p
            style={{
              marginTop: "10px",
              fontWeight: "bold",
              textAlign: "center",
              fontSize: "16px",
              color: "green",
            }}
          >
            Slice Duration: {sliceDuration} seconds
          </p>
        )}

        {/* Live video preview */}
        {videoId && (
          <div style={{ marginTop: "20px", textAlign: "center" }}>
            <iframe
              width="100%"
              height="360"
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
              title="YouTube Live Preview"
              allow="autoplay"
              style={{ borderRadius: "10px", border: "1px solid #ccc" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;