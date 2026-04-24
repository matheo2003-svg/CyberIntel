from flask import Flask, jsonify
from flask_cors import CORS
import torch
import torch.nn as nn
import mysql.connector
import numpy as np

# Initialise the Flask application and enable CORS so Angular (localhost:4200)
# can call this API without being blocked by the browser's same-origin policy
app = Flask(__name__)
CORS(app)


# ── Neural Network Definition ──────────────────────────────────────────────────

class IncidentPredictor(nn.Module):
    """
    A simple two-layer fully connected feedforward neural network.

    Architecture:
        Input layer  → 1 neuron  (encoded incident type)
        Hidden layer → 16 neurons with ReLU activation
        Output layer → 3 neurons (Open, Pending, Resolved probabilities)
        Softmax applied to output to produce a valid probability distribution

    The network learns to associate incident types with their most likely
    resolution status based on historical data from the database.
    """

    def __init__(self, input_size, output_size):
        super(IncidentPredictor, self).__init__()
        self.fc1     = nn.Linear(input_size, 16)   # First fully connected layer
        self.fc2     = nn.Linear(16, output_size)  # Output layer
        self.relu    = nn.ReLU()                   # Non-linear activation function
        self.softmax = nn.Softmax(dim=1)           # Converts raw scores to probabilities

    def forward(self, x):
        """Forward pass: input → hidden (ReLU) → output (Softmax)"""
        x = self.relu(self.fc1(x))    # Apply first layer with ReLU activation
        x = self.softmax(self.fc2(x)) # Apply output layer and normalise to probabilities
        return x


# ── Database Access ────────────────────────────────────────────────────────────

def fetch_incidents():
    """
    Fetches all incident records from the MySQL database.

    Connects directly to the same cyberIntel database used by the Spring Boot
    backend, reads the type and status columns from the incidents table,
    and returns them as a list of dictionaries.

    Returns:
        list[dict]: Each dict contains 'type' and 'status' keys
    """
    conn = mysql.connector.connect(
        host='localhost',
        database='cyberIntel',
        user='root',
        password='Root123!'
    )
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT type, status FROM incidents")
    rows = cursor.fetchall()
    conn.close()
    return rows


# ── Feature Encoding ───────────────────────────────────────────────────────────

# Maps incident type strings to integer encodings for the neural network.
# Unknown types fall back to 4 (Other) in the encode function.
TYPE_MAP = {
    'Phishing':   0,
    'Malware':    1,
    'DDoS':       2,
    'Ransomware': 3,
    'Other':      4,
    'Scamming':   5
}

# Maps status strings to integer class labels for classification
STATUS_MAP = {'Open': 0, 'Pending': 1, 'Resolved': 2}

# Reverse mapping used to convert predicted class index back to a human-readable label
STATUS_BACK = {v: k for k, v in STATUS_MAP.items()}


def encode(incidents):
    """
    Converts raw incident records into numeric tensors for PyTorch training.

    Each incident is encoded as:
        X (feature): integer encoding of the incident type
        y (label):   integer encoding of the incident status

    Args:
        incidents (list[dict]): Raw records from the database

    Returns:
        tuple: (X as float32 numpy array, y as int64 numpy array)
    """
    X, y = [], []
    for row in incidents:
        # Unknown types default to 4 (Other)
        t = TYPE_MAP.get(row['type'], 4)
        s = STATUS_MAP.get(row['status'], 0)
        X.append([t])
        y.append(s)
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int64)


# ── Prediction Endpoint ────────────────────────────────────────────────────────

@app.route('/predict', methods=['GET'])
def predict():
    """
    REST endpoint that trains the PyTorch model on live data and returns predictions.

    On each request the model is retrained from scratch using all current incidents
    in the database. This ensures predictions always reflect the latest data without
    requiring a separate training pipeline.

    Training configuration:
        - Optimiser: Adam (adaptive learning rate, fast convergence)
        - Loss function: CrossEntropyLoss (standard for multi-class classification)
        - Learning rate: 0.01
        - Epochs: 200

    Returns:
        JSON with a predictions array — one entry per incident type containing
        probability percentages for each status and the most likely outcome.
        Returns 400 if fewer than 3 incidents exist (insufficient training data).
    """
    incidents = fetch_incidents()

    # Require a minimum number of records to produce meaningful predictions
    if len(incidents) < 3:
        return jsonify({
            'error': 'Not enough data to train model. Add more incidents.'
        }), 400

    # Encode incidents into tensors
    X, y = encode(incidents)
    X_tensor = torch.tensor(X)
    y_tensor = torch.tensor(y)

    # Initialise the model, loss function, and optimiser
    model     = IncidentPredictor(input_size=1, output_size=3)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.01)

    # Training loop — runs for 200 epochs to minimise classification loss
    for epoch in range(200):
        optimizer.zero_grad()          # Clear gradients from previous step
        output = model(X_tensor)       # Forward pass
        loss   = criterion(output, y_tensor)  # Compute loss
        loss.backward()                # Backpropagation — compute gradients
        optimizer.step()               # Update model weights

    # Run inference for each known incident type
    predictions = []
    for type_name, type_idx in TYPE_MAP.items():
        input_tensor = torch.tensor([[float(type_idx)]])

        # Disable gradient computation during inference for efficiency
        with torch.no_grad():
            output = model(input_tensor)
            probs  = output.numpy()[0]  # Extract probability array

        predictions.append({
            'type':       type_name,
            'Open':       round(float(probs[0]) * 100, 1),
            'Pending':    round(float(probs[1]) * 100, 1),
            'Resolved':   round(float(probs[2]) * 100, 1),
            # Most likely outcome is the class with the highest probability
            'mostLikely': STATUS_BACK[int(np.argmax(probs))]
        })

    return jsonify({
        'predictions': predictions,
        'trainedOn':   len(incidents)  # Useful for transparency — how much data the model saw
    })


# Entry point — runs the Flask development server on port 5000
if __name__ == '__main__':
    app.run(port=5000)