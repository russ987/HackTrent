const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const axios = require('axios');
const spawn = require('child_process').spawn;

const app = express();
const PORT = 5001;

app.get('/', (req, res) => {
  res.send('Backend is working ✅');
});

app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const upload = multer({ dest: 'uploads/' });

app.post('/api/scan-body', upload.single('image'), async (req, res) => {
  const imagePath = req.file?.path;
  const userText = req.body.description;

  console.log("📸 File received:", req.file);
  console.log("✏️ Description:", userText);

  if (!imagePath && !userText) {
    if (imagePath) {
      fs.unlink(imagePath, (err) => {
        if (err) console.error('Error deleting temp file:', err);
      });
    }
    return res.status(400).json({ error: 'Image or description is required.' });
  }

  const pythonProcess = spawn('python3', ['resnet_predictor.py', imagePath]);
  let pythonOutput = '';
  let pythonError = '';

  pythonProcess.stdout.on('data', (data) => {
    pythonOutput += data.toString();
  });
  pythonProcess.stderr.on('data', (data) => {
    pythonError += data.toString();
  });

  pythonProcess.on('close', async (code) => {
    try {
      if (code !== 0) {
        throw new Error(`Python script exited with code ${code}. Error: ${pythonError}`);
      }

      console.log(`Python script finished with code ${code}`);
      console.log('Raw Python output:', pythonOutput);

      const cleanedOutput = pythonOutput.trim().replace(/[\n\r]+/g, ' ');
      console.log('Cleaned Python output:', cleanedOutput);
      
      const classificationKeywords = cleanedOutput.split('; ').map(s => s.split(':')[0]);
      console.log("Image classification result:", classificationKeywords);
      
      // The crucial fix: A refined prompt to get a clean JSON response.
      const newPrompt = `Generate a professional product listing based on the following image. Include a title, description, and key features in JSON format.`;
      const requestPayload = {
        model: 'phi:latest',
        prompt: newPrompt,
        stream: false
      };

      console.log("Attempting to send request to Ollama with the new prompt...");

      const gemmaResponse = await axios.post('http://localhost:11434/api/generate', requestPayload, {
        timeout: 60000,
        responseType: 'stream',
      });

      let fullResponse = '';
      gemmaResponse.data.on('data', (chunk) => {
        try {
          const jsonChunk = JSON.parse(chunk.toString());
          if (jsonChunk.response) {
            fullResponse += jsonChunk.response;
          }
        } catch (e) {
          console.error('Error parsing Ollama chunk:', e.message);
        }
      });

      gemmaResponse.data.on('end', () => {
        console.log("Ollama stream ended. Full response:", fullResponse);
        if (fullResponse) {
          try {
            const jsonResponse = JSON.parse(fullResponse);
            // ➡️ FIX: The typo has been corrected here to the proper res.json() method.
            res.json(jsonResponse);
          } catch (e) {
            console.error("Ollama error response:", e.message);
            return res.status(500).json({ error: e.message });
          }
        } else {
          console.error("Error: Ollama stream ended but no response was generated.");
          res.status(500).json({ error: 'AI model did not generate a response.' });
        }
      });
      gemmaResponse.data.on('error', (err) => {
        console.error("Ollama response stream error:", err);
        res.status(500).json({ error: 'Error receiving response from AI model.' });
      });

    } catch (error) {
      console.error("Error in AI generation process:", error.message);
      res.status(500).json({ error: error.message });
    } finally {
      if (imagePath) {
        fs.unlink(imagePath, (err) => {
          if (err) console.error('Error deleting temp file:', err);
        });
      }
    }
  });

  pythonProcess.on('error', (err) => {
    console.error('Failed to start Python process:', err);
    res.status(500).json({ error: 'Failed to start image classification process.' });
    if (imagePath) {
      fs.unlink(imagePath, (err) => {
        if (err) console.error('Error deleting temp file:', err);
      });
    } 
  }); 
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});