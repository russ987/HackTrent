import React, { useState } from 'react';
import './App.css';

function App() {
  const [input, setInput] = useState('');
  const [file, setFile] = useState(null);
  const [response, setResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!input && !file) {
      setResponse({ error: 'Please provide a description or an image.' });
      return;
    }

    setIsLoading(true);
    setResponse(null);

    const formData = new FormData();
    formData.append('image', file);
    formData.append('description', input);

    try {
      const res = await fetch('http://localhost:5001/api/scan-body', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `Server responded with status ${res.status}`);
      }
      
      setResponse(data.response); 
      console.log(data.response);
    } catch (err) {
      console.error('Submission failed:', err.message);
      setResponse({ error: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header>
        <h1>AI Listing Generator 📸</h1>
        <p>Upload a product image and describe it to create a professional listing.</p>
      </header>

      <main className="content-wrapper">
        <section className="input-section">
          <div className="file-input-wrapper">
            <input
              type="file"
              id="file-input"
              accept="image/*"
              onChange={(e) => setFile(e.target.files[0])}
            />
            <label htmlFor="file-input" className="file-label">
              {file ? file.name : 'Choose File'}
            </label>
          </div>
          
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe the product..."
            rows={4}
            cols={50}
          />
          <button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? 'Generating Listing...' : 'Generate Listing'}
          </button>
        </section>

        <section className="response-section">
          <h2>Generated Listing</h2>
          {response && response.error && <p className="error-message">{response.error}</p>}
          {response && response.title && (
            <div className="listing-card">
              <div className="listing-header">
                <h3>{response.title}</h3>
                <span className="listing-price">{response.price_estimate}</span>
              </div>
              <p className="listing-description">{response.description}</p>
              <div className="listing-details">
                <span className="listing-category">{response.category}</span>
              </div>
            </div>
          )}
          {response && !response.title && !response.error && (
              <p className="raw-response">{JSON.stringify(response)}</p>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;