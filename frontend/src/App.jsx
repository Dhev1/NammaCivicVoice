
import { useRef, useState } from "react";
import {
  Mic, MicOff, Volume2, MapPin, FileText, Search,
  CheckCircle2, Languages, Waves, ArrowRight, ShieldCheck,
  LoaderCircle, Headphones
} from "lucide-react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./index.css";


const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

const categories = [
  "Road", "Garbage", "Water Supply", "Streetlight",
  "Drainage", "Other"
];

export default function App() {
  const [language, setLanguage] = useState("ta-IN");
  const [mode, setMode] = useState("report");
  const [recording, setRecording] = useState(false);
  const [speechMessage, setSpeechMessage] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Road");
  const [duration, setDuration] = useState("");
  const [landmark, setLandmark] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [complaint, setComplaint] = useState(null);
  const [error, setError] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [tracking, setTracking] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  // Worker dashboard
const [workerComplaints, setWorkerComplaints] = useState([]);
const [workerLoading, setWorkerLoading] = useState(false);
const [selectedWorkerComplaint, setSelectedWorkerComplaint] = useState(null);
const [workerStatus, setWorkerStatus] = useState("Assigned");
const [workerUpdateMessage, setWorkerUpdateMessage] = useState("");
const [workerConfirmed, setWorkerConfirmed] = useState(false);
const [workerRecording, setWorkerRecording] = useState(false);
const [workerSpeechMessage, setWorkerSpeechMessage] = useState("");

// Admin dashboard
const [adminData, setAdminData] = useState(null);
const [adminRecent, setAdminRecent] = useState([]);
const [adminLoading, setAdminLoading] = useState(false);

const [mapLocations, setMapLocations] = useState([]);
const [mapLoading, setMapLoading] = useState(false);
  const recognitionRef = useRef(null);
  const workerRecognitionRef = useRef(null);

  const isTamil = language === "ta-IN";

  function speak(text) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  function startRecording() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechMessage(
        "Speech recognition is unavailable. Please use Chrome or Edge, or type your complaint."
      );
      return;
    }

    setError("");
    setSpeechMessage("");

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalTranscript = "";
    let finalConfidence = null;
    let recognitionError = null;

    recognition.onstart = () => {
      setRecording(true);
      setSpeechMessage("Listening... Please speak clearly.");
    };

    recognition.onresult = (event) => {
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alternative = result[0];

        if (result.isFinal) {
          finalTranscript += alternative.transcript + " ";

          if (
            typeof alternative.confidence === "number" &&
            alternative.confidence > 0
          ) {
            finalConfidence = alternative.confidence;
          }
        } else {
          interimTranscript += alternative.transcript;
        }
      }

      if (finalTranscript.trim()) {
        setDescription(finalTranscript.trim());
      }

      if (interimTranscript.trim() && !finalTranscript.trim()) {
        setSpeechMessage(`Recognizing: ${interimTranscript}`);
      }
    };

    recognition.onerror = (event) => {
      recognitionError = event.error;
      setRecording(false);

      const messages = {
        "not-allowed":
          "Microphone permission denied. Allow microphone access in your browser.",
        "service-not-allowed":
          "Speech recognition service is blocked. Check your browser permissions.",
        "no-speech":
          "No speech detected. Please try again or type your complaint.",
        "audio-capture":
          "Microphone not detected. Check your microphone connection.",
        network:
          "Network error during speech recognition. Please retry or type your complaint.",
        aborted: "Recording was interrupted. You can try again."
      };

      setSpeechMessage(
        messages[event.error] ||
          `Speech recognition failed: ${event.error}. Please type your complaint instead.`
      );
    };

    recognition.onend = () => {
      setRecording(false);

      if (recognitionError) return;

      if (!finalTranscript.trim()) {
        setSpeechMessage(
          "No clear speech was captured. Please try again or type your complaint."
        );
        return;
      }

      if (finalConfidence !== null && finalConfidence < 0.65) {
        setSpeechMessage(
          `Speech captured, but recognition confidence is low (${Math.round(
            finalConfidence * 100
          )}%). Please review and correct the transcript.`
        );
      } else {
        setSpeechMessage(
          "Speech captured successfully. Please review your transcript."
        );
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      setRecording(false);
      setSpeechMessage(
        "Unable to start recording. Please retry or type your complaint."
      );
    }
  }

  function stopRecording() {
    try {
      recognitionRef.current?.stop();
    } catch (err) {
      // The recognition session may already have stopped.
    }
    setRecording(false);
  }

  async function registerComplaint() {
    if (!description.trim() || !landmark.trim() || !duration.trim()) {
      setError("Please provide the complaint, landmark and duration.");
      return;
    }

    if (!confirmed) {
      setError("Please confirm that the complaint details are correct.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          description: description.trim(),
          original_transcript: description.trim(),
          language,
          duration: duration.trim(),
          landmark: landmark.trim(),
          city: "Chennai",
          confirmed: true
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to register complaint.");
      }

      setComplaint(data);
      setConfirmed(false);
    } catch (err) {
      setError(err.message || "Could not connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function trackComplaint() {
    if (!referenceId.trim()) {
      setError("Enter your complaint reference ID.");
      return;
    }

    setTrackingLoading(true);
    setTracking(null);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/complaints/${encodeURIComponent(referenceId.trim())}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Complaint not found.");
      }

      setTracking(data);
    } catch (err) {
      setError(err.message || "Unable to retrieve complaint.");
    } finally {
      setTrackingLoading(false);
    }
  }

async function loadWorkerComplaints() {
  setWorkerLoading(true);
  setError("");

  try {
    const response = await fetch(`${API}/api/complaints`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Unable to load complaints.");
    }

    setWorkerComplaints(
      Array.isArray(data) ? data : data.complaints || []
    );
  } catch (err) {
    setError(err.message || "Unable to load worker complaints.");
  } finally {
    setWorkerLoading(false);
  }
}

function selectWorkerComplaint(item) {
  setSelectedWorkerComplaint(item);
  setWorkerUpdateMessage("");
  setWorkerSpeechMessage("");

  // Choose the next sensible status.
  const nextStatus =
    item.status === "Registered" ? "Assigned" :
    item.status === "Assigned" ? "In Progress" :
    item.status === "In Progress" ? "Resolved" :
    "Resolved";

  setWorkerStatus(nextStatus);
  setWorkerConfirmed(false);
  setError("");
}

function startWorkerRecording() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setWorkerSpeechMessage(
      "Speech recognition is unavailable. Please use Chrome or Edge, or type the update."
    );
    return;
  }

  setError("");
  setWorkerSpeechMessage("");

  const recognition = new SpeechRecognition();
  recognition.lang = language;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalTranscript = "";
  let recognitionError = null;

  recognition.onstart = () => {
    setWorkerRecording(true);
    setWorkerSpeechMessage("Listening... Speak your work update.");
  };

  recognition.onresult = (event) => {
    let interimTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const transcript = result[0].transcript;

      if (result.isFinal) {
        finalTranscript += transcript + " ";
      } else {
        interimTranscript += transcript;
      }
    }

    if (finalTranscript.trim()) {
      setWorkerUpdateMessage(finalTranscript.trim());
    } else if (interimTranscript.trim()) {
      setWorkerSpeechMessage(`Recognizing: ${interimTranscript}`);
    }
  };

  recognition.onerror = (event) => {
    recognitionError = event.error;
    setWorkerRecording(false);

    const messages = {
      "not-allowed": "Microphone permission denied. Allow microphone access in your browser.",
      "service-not-allowed": "Speech recognition service is blocked by the browser.",
      "no-speech": "No speech detected. Please try again or type the update.",
      "audio-capture": "Microphone not detected. Check your microphone connection.",
      network: "Network error during speech recognition. Please retry or type the update.",
      aborted: "Recording was interrupted. You can try again."
    };

    setWorkerSpeechMessage(
      messages[event.error] || `Voice recognition failed: ${event.error}. Please type the update.`
    );
  };

  recognition.onend = () => {
    setWorkerRecording(false);

    if (recognitionError) return;

    setWorkerSpeechMessage(
      finalTranscript.trim()
        ? "Speech captured. Review and correct the update before submitting."
        : "No clear speech was captured. Please try again or type the update."
    );
  };

  workerRecognitionRef.current = recognition;

  try {
    recognition.start();
  } catch (err) {
    setWorkerRecording(false);
    setWorkerSpeechMessage(
      "Unable to start recording. Please retry or type the update."
    );
  }
}

function stopWorkerRecording() {
  try {
    workerRecognitionRef.current?.stop();
  } catch (err) {
    // The recognition session may already have stopped.
  }
  setWorkerRecording(false);
}

async function submitWorkerUpdate() {
  if (!selectedWorkerComplaint) return;

  if (!workerUpdateMessage.trim()) {
    setError("Please enter or speak an update message.");
    return;
  }

  if (!workerConfirmed) {
    setError("Please confirm the update before submitting.");
    return;
  }

  setWorkerLoading(true);
  setError("");

  try {
    const response = await fetch(
      `${API}/api/workers/complaints/${encodeURIComponent(
        selectedWorkerComplaint.reference_id
      )}/update`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: workerStatus,
          message: workerUpdateMessage.trim(),
          worker_name: "Demo Civic Worker",
          confirmed: true
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Unable to submit worker update.");
    }

    speak(
      `Update successfully saved. Complaint status is now ${workerStatus}.`
    );

    setSelectedWorkerComplaint(null);
    setWorkerUpdateMessage("");
    setWorkerConfirmed(false);

    await loadWorkerComplaints();

  } catch (err) {
    setError(err.message || "Unable to submit worker update.");
  } finally {
    setWorkerLoading(false);
  }
}

async function loadAdminDashboard() {
  setAdminLoading(true);
  setError("");

  try {
    const [dashboardResponse, recentResponse] = await Promise.all([
      fetch(`${API}/api/admin/dashboard`),
      fetch(`${API}/api/admin/recent-complaints`)
    ]);

    const dashboard = await dashboardResponse.json();
    const recent = await recentResponse.json();

    if (!dashboardResponse.ok) {
      throw new Error(
        dashboard.detail || "Unable to load dashboard statistics."
      );
    }

    if (!recentResponse.ok) {
      throw new Error(
        recent.detail || "Unable to load recent complaints."
      );
    }

    setAdminData(dashboard);

    setAdminRecent(
      Array.isArray(recent)
        ? recent
        : recent.complaints || []
    );
   const recentRecords = Array.isArray(recent)
  ? recent
  : recent.complaints || [];

const normalizedRecords = recentRecords.map((item) => ({
  ...item,
  landmark: item.landmark || item.location || item.address || ""
}));

setAdminRecent(normalizedRecords);
await geocodeComplaints(normalizedRecords);
  } catch (err) {
    setError(err.message || "Unable to load admin dashboard.");
  } finally {
    setAdminLoading(false);
  }
}

async function geocodeComplaints(complaints) {
  setMapLoading(true);

  const locations = [];

  try {
    // Limit requests to the latest 10 complaints.
    const records = complaints.slice(0, 10);

    for (const item of records) {
      if (!item.landmark) continue;

      try {
        const query = `${item.landmark}, Chennai, Tamil Nadu, India`;

        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`
        );

        if (!response.ok) continue;

        const results = await response.json();

        if (results.length > 0) {
          locations.push({
            ...item,
            lat: Number(results[0].lat),
            lon: Number(results[0].lon)
          });
        }
      } catch (err) {
        console.warn("Could not locate:", item.landmark, err);
      }

      // Respect the public geocoding service's rate limit.
      await new Promise(resolve => setTimeout(resolve, 1100));
    }

    setMapLocations(locations);
  } finally {
    setMapLoading(false);
  }
}



  function resetForm() {
    setDescription("");
    setDuration("");
    setLandmark("");
    setCategory("Road");
    setConfirmed(false);
    setComplaint(null);
    setError("");
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#">
          <div className="brand-icon"><Waves size={23} /></div>
          <div>
            <div className="brand-name">Namma Civic Voice</div>
            <div className="brand-caption">Your voice. Your city. Your change.</div>
          </div>
        </a>

        <div className="language-switch">
          <Languages size={17} />
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setError("");
            }}
            aria-label="Choose language"
          >
            <option value="ta-IN">தமிழ்</option>
            <option value="en-IN">English</option>
          </select>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">CITIZEN-FIRST · VOICE-POWERED</span>
            <h1>
              {isTamil
                ? "உங்கள் குரல், உங்கள் நகரத்தின் மாற்றம்."
                : "Make your city better, one voice at a time."}
            </h1>
            <p>
              {isTamil
                ? "உங்கள் பகுதியிலுள்ள பிரச்சினைகளைப் பேசி தெரிவியுங்கள். நாங்கள் பதிவு செய்து கண்காணிக்க உதவுகிறோம்."
                : "Report local problems by speaking naturally. Track your complaint until it gets resolved."}
            </p>
            <div className="hero-points">
              <span><ShieldCheck size={16} /> Simple and accessible</span>
              <span><Headphones size={16} /> Voice-first reporting</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="art-circle circle-one"></div>
            <div className="art-circle circle-two"></div>
            <div className="art-card">
              <div className="art-pin"><MapPin size={32} /></div>
              <div className="art-lines"><i></i><i></i><i></i></div>
              <div className="art-wave"><Waves size={45} /></div>
            </div>
            <div className="floating-tag"><CheckCircle2 size={16} /> Community matters</div>
          </div>
        </section>

        <section className="workspace">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CIVIC SERVICE PORTAL</span>
              <h2>How can we help you today?</h2>
            </div>
            <span className="service-status"><i></i> Service available</span>
          </div>

          <div className="tabs">
            <button
              className={mode === "report" ? "tab active" : "tab"}
              onClick={() => { setMode("report"); setError(""); }}
            >
              <Mic size={17} /> Report a problem
            </button>
            <button
              className={mode === "track" ? "tab active" : "tab"}
              onClick={() => { setMode("track"); setError(""); }}
            >
              <Search size={17} /> Track complaint
            </button>
            <button
  className={mode === "worker" ? "tab active" : "tab"}
  onClick={() => {
    setMode("worker");
    setError("");
    setSelectedWorkerComplaint(null);
    loadWorkerComplaints();
  }}
>
  <ShieldCheck size={17} /> Worker dashboard
</button>
<button
  className={mode === "admin" ? "tab active" : "tab"}
  onClick={() => {
    setMode("admin");
    setError("");
    loadAdminDashboard();
  }}
>
  <FileText size={17} /> Admin dashboard
</button>
          </div>

          {mode === "report" && (
            <div className="panel">
              {complaint ? (
                <div className="success-panel">
                  <div className="success-icon"><CheckCircle2 size={42} /></div>
                  <span className="eyebrow">SUCCESSFULLY REGISTERED</span>
                  <h2>Your voice has been heard!</h2>
                  <p>Your civic complaint has been saved. Keep this reference ID to track its progress.</p>
                  <div className="reference-card">
                    <span>YOUR COMPLAINT ID</span>
                    <strong>{complaint.reference_id}</strong>
                    <button
                      className="copy-button"
                      onClick={() => navigator.clipboard?.writeText(complaint.reference_id)}
                    >
                      Copy ID
                    </button>
                  </div>
                  <div className="registered-meta">
                    <span>Category: <b>{complaint.category}</b></span>
                    <span>Status: <b>{complaint.status}</b></span>
                  </div>
                  <button className="primary-button" onClick={resetForm}>
                    Report another problem <ArrowRight size={17} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="panel-heading">
                    <div className="step-number">01</div>
                    <div>
                      <h3>Tell us what happened</h3>
                      <p>Speak in Tamil or English. You can edit the transcript before submitting.</p>
                    </div>
                  </div>

                  <div className="voice-area">
                    <div className={recording ? "mic-orb recording" : "mic-orb"}>
                      <div className="mic-inner">
                        {recording ? <Waves size={32} /> : <Mic size={32} />}
                      </div>
                    </div>
                    <h3>{recording ? "Listening to you..." : "Speak your complaint"}</h3>
                    <p>
                      {recording
                        ? "Speak clearly. Select stop when you finish."
                        : "Tap the microphone and describe the problem in your own words."}
                    </p>
                    <button
                      className={recording ? "record-button stop-button" : "record-button"}
                      onClick={recording ? stopRecording : startRecording}
                    >
                      {recording ? <MicOff size={18} /> : <Mic size={18} />}
                      {recording ? "Stop recording" : "Start speaking"}
                    </button>
                    <span className="voice-language">
                      <Languages size={14} /> Recognition language: {isTamil ? "Tamil" : "English"}
                    </span>
                  </div>

                  <div className="field-group">
                    <label><FileText size={16} /> Complaint description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={isTamil
                        ? "உங்கள் புகாரை இங்கே பேசவும் அல்லது தட்டச்சு செய்யவும்..."
                        : "Your recognized speech will appear here. You can also type..."}
                      rows={4}
                    />
                    <span className="field-hint">Review and correct the transcript before continuing.</span>
                    {speechMessage && (
                      <span className="field-hint" role="status">
                        {speechMessage}
                      </span>
                    )}
                  </div>

                  <div className="form-grid">
                    <div className="field-group">
                      <label>Problem category</label>
                      <select value={category} onChange={(e) => setCategory(e.target.value)}>
                        {categories.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </div>
                    <div className="field-group">
                      <label>How long has this been happening?</label>
                      <input
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        placeholder="e.g. 3 days, 2 weeks"
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label><MapPin size={16} /> Location / nearby landmark</label>
                    <input
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="e.g. Near Central Bus Stop, Chennai"
                    />
                    <span className="field-hint">For this prototype, enter a nearby landmark manually.</span>
                  </div>

                  <div className="confirmation">
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => setConfirmed(e.target.checked)}
                      />
                      <span>I have reviewed the complaint details and confirm they are correct.</span>
                    </label>
                  </div>

                  {error && <div className="error-message">{error}</div>}

                  <button
                    className="primary-button submit-button"
                    onClick={registerComplaint}
                    disabled={loading}
                  >
                    {loading
                      ? <><LoaderCircle className="spin" size={18} /> Registering...</>
                      : <>Confirm and register complaint <ArrowRight size={18} /></>}
                  </button>
                  <p className="privacy-note"><ShieldCheck size={14} /> Your complaint is saved in the prototype database.</p>
                </>
              )}
            </div>
          )}

          {mode === "track" && (
            <div className="panel">
              <div className="panel-heading">
                <div className="step-number">02</div>
                <div>
                  <h3>Track your complaint</h3>
                  <p>Enter the reference ID you received after registration.</p>
                </div>
              </div>

              <div className="field-group tracking-input">
                <label>Complaint reference ID</label>
                <div className="input-with-button">
                  <input
                    value={referenceId}
                    onChange={(e) => setReferenceId(e.target.value)}
                    placeholder="e.g. NCV-1024"
                  />
                  <button onClick={trackComplaint} disabled={trackingLoading}>
                    {trackingLoading ? <LoaderCircle className="spin" size={18} /> : <Search size={18} />}
                    Track
                  </button>
                </div>
              </div>

              {tracking && (
                <div className="tracking-result">
                  <div className="tracking-top">
                    <div>
                      <span className="eyebrow">COMPLAINT DETAILS</span>
                      <h3>{tracking.reference_id}</h3>
                    </div>
                    <span className="status-pill">{tracking.status}</span>
                  </div>
                  <p>{tracking.description}</p>
                  <div className="tracking-details">
                    <span>Category <b>{tracking.category}</b></span>
                    <span>Location <b>{tracking.landmark}</b></span>
                    <span>Duration <b>{tracking.duration || "Not specified"}</b></span>
                  </div>
                  <h4>Progress history</h4>
                  <div className="history-list">
                    {(tracking.updates || tracking.history || []).map((item, index) => (
                      <div className="history-item" key={item.id || index}>
                        <div className="history-dot"></div>
                        <div>
                          <b>{item.status}</b>
                          <p>{item.message}</p>
                          <small>{item.created_at ? new Date(item.created_at).toLocaleString() : ""}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    className="listen-button"
                    onClick={() => speak(`Your complaint ${tracking.reference_id} is currently ${tracking.status}. ${tracking.description}`)}
                  >
                    <Volume2 size={17} /> Listen to status
                  </button>
                </div>
              )}

              {error && <div className="error-message">{error}</div>}
            </div>
          )}

{mode === "worker" && (
  <div className="panel">
    <div className="panel-heading">
      <div className="step-number">03</div>
      <div>
        <h3>Field worker dashboard</h3>
        <p>View citizen complaints and report your work progress.</p>
      </div>
    </div>

    <div className="worker-toolbar">
      <div>
        <h3>Assigned civic complaints</h3>
        <p>{workerComplaints.length} complaints in the system</p>
      </div>

      <button
        className="listen-button"
        onClick={loadWorkerComplaints}
        disabled={workerLoading}
      >
        {workerLoading ? "Refreshing..." : "Refresh complaints"}
      </button>
    </div>

    {workerComplaints.length === 0 ? (
      <p className="field-hint">
        No complaints found. Register a citizen complaint first.
      </p>
    ) : (
      <div className="worker-list">
        {workerComplaints.map((item) => (
          <div className="worker-card" key={item.id}>
            <div className="tracking-top">
              <div>
                <span className="eyebrow">{item.reference_id}</span>
                <h3>{item.category}</h3>
              </div>
              <span className="status-pill">{item.status}</span>
            </div>

            <p>{item.description}</p>

            <div className="tracking-details">
              <span>
                Location <b>{item.landmark}</b>
              </span>
              <span>
                Duration <b>{item.duration || "Not specified"}</b>
              </span>
            </div>

            <button
              className="primary-button"
              onClick={() => selectWorkerComplaint(item)}
              disabled={item.status === "Resolved"}
            >
              {item.status === "Resolved"
                ? "Already resolved"
                : "Update this complaint"}
              <ArrowRight size={17} />
            </button>
          </div>
        ))}
      </div>
    )}

    {selectedWorkerComplaint && (
      <div className="worker-update">
        <div className="divider-heading">
          <h3>Update {selectedWorkerComplaint.reference_id}</h3>
        </div>

        <div className="field-group">
          <label>New complaint status</label>
          <select
            value={workerStatus}
            onChange={(e) => {
              setWorkerStatus(e.target.value);
              setWorkerConfirmed(false);
            }}
          >
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <div className="field-group">
          <label>Work progress / update message</label>
          <textarea
            rows={3}
            value={workerUpdateMessage}
            onChange={(e) => {
              setWorkerUpdateMessage(e.target.value);
              setWorkerConfirmed(false);
            }}
            placeholder="Speak or type what action was taken..."
          />
          {workerSpeechMessage && (
            <span className="field-hint" role="status">
              {workerSpeechMessage}
            </span>
          )}
        </div>

        <div className="worker-actions">
          <button
            className="listen-button"
            onClick={workerRecording ? stopWorkerRecording : startWorkerRecording}
          >
            {workerRecording ? <MicOff size={17} /> : <Mic size={17} />}
            {workerRecording ? "Stop recording" : "Speak update"}
          </button>

          <button
            className="listen-button"
            onClick={() => {
              if (!workerUpdateMessage.trim()) {
                setError("Enter an update message first.");
                return;
              }
              speak(
                `Complaint ${selectedWorkerComplaint.reference_id}. New status: ${workerStatus}. Update: ${workerUpdateMessage}`
              );
            }}
          >
            <Volume2 size={17} /> Read update aloud
          </button>
        </div>

        <div className="confirmation">
          <label className="check-label">
            <input
              type="checkbox"
              checked={workerConfirmed}
              onChange={(e) => setWorkerConfirmed(e.target.checked)}
            />
            <span>
              I confirm that this work update and status are correct.
            </span>
          </label>
        </div>

        {error && <div className="error-message">{error}</div>}

        <button
          className="primary-button submit-button"
          onClick={submitWorkerUpdate}
          disabled={workerLoading}
        >
          {workerLoading
            ? "Saving update..."
            : "Confirm and submit update"}
          <ArrowRight size={18} />
        </button>

        <button
          className="listen-button"
          onClick={() => {
            stopWorkerRecording();
            setSelectedWorkerComplaint(null);
            setWorkerSpeechMessage("");
            setError("");
          }}
        >
          Cancel
        </button>
      </div>
    )}
  </div>
)}

{mode === "admin" && (
  <div className="panel admin-panel">
    <div className="panel-heading">
      <div className="step-number">04</div>
      <div>
        <h3>City administration dashboard</h3>
        <p>Monitor civic complaints and resolution progress.</p>
      </div>
    </div>

    <div className="admin-toolbar">
      <div>
        <span className="eyebrow">LIVE DATABASE OVERVIEW</span>
        <h3>Chennai civic overview</h3>
      </div>

      <button
        className="listen-button"
        onClick={loadAdminDashboard}
        disabled={adminLoading}
      >
        {adminLoading ? "Refreshing..." : "Refresh data"}
      </button>
    </div>

    {adminLoading && !adminData ? (
      <p>Loading dashboard data...</p>
    ) : adminData ? (
      <>
        <div className="admin-stats">
          <div className="stat-card">
            <span>Total complaints</span>
            <strong>{adminData.total ?? adminData.total_complaints ?? 0}</strong>
            <small>All registered complaints</small>
          </div>

          <div className="stat-card pending-stat">
            <span>Pending complaints</span>
            <strong>{adminData.pending ?? 0}</strong>
            <small>Awaiting resolution</small>
          </div>

          <div className="stat-card resolved-stat">
            <span>Resolved complaints</span>
            <strong>{adminData.resolved ?? 0}</strong>
            <small>Successfully completed</small>
          </div>
        </div>

        <div className="admin-charts">
          <div className="admin-chart-card">
            <h3>Complaints by category</h3>
            <p className="chart-subtitle">
              Distribution of reported civic issues
            </p>

            {Object.entries(adminData.category_counts || {}).length === 0 ? (
              <p>No category data available.</p>
            ) : (
              Object.entries(adminData.category_counts || {}).map(
                ([name, count]) => {
                  const values = Object.values(
                    adminData.category_counts || {}
                  );
                  const maximum = Math.max(...values, 1);

                  return (
                    <div className="bar-item" key={name}>
                      <div className="bar-label">
                        <span>{name}</span>
                        <b>{count}</b>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{
                            width: `${(count / maximum) * 100}%`
                          }}
                        />
                      </div>
                    </div>
                  );
                }
              )
            )}
          </div>

          <div className="admin-chart-card">
            <h3>Complaints by status</h3>
            <p className="chart-subtitle">
              Current workflow distribution
            </p>

            {Object.entries(adminData.status_counts || {}).length === 0 ? (
              <p>No status data available.</p>
            ) : (
              Object.entries(adminData.status_counts || {}).map(
                ([name, count]) => {
                  const values = Object.values(
                    adminData.status_counts || {}
                  );
                  const maximum = Math.max(...values, 1);

                  return (
                    <div className="bar-item" key={name}>
                      <div className="bar-label">
                        <span>{name}</span>
                        <b>{count}</b>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill status-fill"
                          style={{
                            width: `${(count / maximum) * 100}%`
                          }}
                        />
                      </div>
                    </div>
                  );
                }
              )
            )}
          </div>
        </div>

        <div className="admin-recent">
          <div className="admin-section-title">
            <div>
              <h3>Recent complaints</h3>
              <p>Latest citizen reports from the database</p>
            </div>
            <span className="status-pill">
              {adminRecent.length} records
            </span>
          </div>

          {adminRecent.length === 0 ? (
            <p>No complaints have been registered yet.</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Reference ID</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {adminRecent.map((item) => (
                    <tr key={item.id || item.reference_id}>
                      <td>
                        <strong>{item.reference_id}</strong>
                      </td>
                      <td>{item.category}</td>
                      <td>{item.landmark}</td>
                      <td>
                        <span className="status-pill">
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="admin-locations">
          <h3>Reported problem locations</h3>
          <p className="chart-subtitle">
            Landmark information submitted by citizens
          </p>

          {adminRecent.map((item) => (
            <div
              className="location-item"
              key={`location-${item.id || item.reference_id}`}
            >
              <MapPin size={18} />
              <div>
                <strong>{item.landmark || "Location not provided"}</strong>
                <small>
                  {item.reference_id} · {item.category} · {item.status}
                </small>
              </div>
            </div>
          ))}
        </div>

<div className="admin-map-section">
  <div className="admin-section-title">
    <div>
      <h3>Chennai civic issue map</h3>
      <p>Approximate locations of reported complaints</p>
    </div>

    <span className="status-pill">
      {mapLocations.length} mapped
    </span>
  </div>

  {mapLoading && (
    <p className="field-hint">
      Locating complaint landmarks...
    </p>
  )}

  <div className="map-container">
    <MapContainer
      center={[13.0827, 80.2707]}
      zoom={11}
      scrollWheelZoom={true}
      style={{ height: "400px", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {mapLocations.map((item) => (
        <CircleMarker
          key={item.reference_id}
          center={[item.lat, item.lon]}
          radius={9}
          pathOptions={{
            color: item.status === "Resolved" ? "#168477" : "#e39a35",
            fillColor: item.status === "Resolved" ? "#168477" : "#e39a35",
            fillOpacity: 0.8
          }}
        >
          <Popup>
            <strong>{item.reference_id}</strong>
            <br />
            Category: {item.category}
            <br />
            Status: {item.status}
            <br />
            Location: {item.landmark}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  </div>

  {!mapLoading && mapLocations.length === 0 && (
    <p className="field-hint">
      No complaint landmarks could be mapped. Check the landmark
      descriptions and internet connection.
    </p>
  )}

  <p className="map-disclaimer">
    Map positions are approximate geocoding results, not verified
    citizen GPS coordinates.
  </p>
</div>

      </>
    ) : (
      <p>Dashboard data is not available.</p>
    )}

    {error && <div className="error-message">{error}</div>}
  </div>
)}


        </section>
      </main>

      <footer>
        <div className="footer-brand"><Waves size={18} /> Namma Civic Voice</div>
        <span>A prototype for more responsive communities.</span>
        <span>Built for citizens. Powered by voice.</span>
      </footer>
    </div>
  );
}
