import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  // All state declarations must be INSIDE the component function
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [predictionHistory, setPredictionHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Function to fetch prediction history from the backend
  const fetchHistory = async () => {
    try {
      const response = await axios.get("http://localhost:8000/predictions");
      setPredictionHistory(response.data);
    } catch (err) {
      console.error("Error fetching history:", err);
      // Don't show a user-facing error for this, just log it
    }
  };

  // useEffect hook to fetch history when the component loads
  useEffect(() => {
    fetchHistory();
  }, []);

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreview(URL.createObjectURL(file));
      setPrediction(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      alert("Please select a file first!");
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await axios.post("http://localhost:8000/predict", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setPrediction(response.data);
      // After a successful prediction, refresh the history
      fetchHistory();
    } catch (err) {
      setError("Something went wrong. Please try again.");
      console.error("Error uploading the file:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="main-content">
        <h1>Image Classifier 📸</h1>
        <p>Upload an image and the AI will predict what it is.</p>
        <form onSubmit={handleSubmit}>
          <input type="file" onChange={handleFileChange} accept="image/*" />
          <button type="submit" disabled={!selectedFile || loading}>
            {loading ? "Analyzing..." : "Predict"}
          </button>
        </form>

        {loading && <p>Loading...</p>}
        {error && <p className="error">{error}</p>}

        {preview && (
          <div className="result">
            <img src={preview} alt="Preview" className="preview-image" />
            {prediction && (
              <>
                <h2>Prediction: <strong>{prediction.label.replace(/_/g, ' ')}</strong></h2>
                <p>Confidence: {Math.round(prediction.confidence * 100)}%</p>
              </>
            )}
          </div>
        )}
      </div>

      <div className="history-sidebar">
        <h2>Prediction History</h2>
        {predictionHistory.length > 0 ? (
          <ul>
            {predictionHistory.map((item) => (
              <li key={item.id}>
                <strong>{item.filename}</strong>: {item.predicted_label} (
                {Math.round(item.confidence * 100)}%)
              </li>
            ))}
          </ul>
        ) : (
          <p>No predictions yet.</p>
        )}
      </div>
    </div>
  );
}

export default App;

