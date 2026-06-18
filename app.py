from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import requests
import os
from dotenv import load_dotenv

# Load environment variables (optional but recommended)
load_dotenv()

app = Flask(__name__)
CORS(app)  # Allow frontend to communicate with backend

# === CONFIGURE YOUR API HERE ===
# Replace with your actual API endpoint and key
API_URL = "https://openrouter.ai/api/v1/chat/completions"  # Example: OpenAI
API_KEY = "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"  # Replace with your actual key


# If you're using a different API (Gemini, Claude, Cohere, etc.),
# adjust the headers and payload structure below

@app.route('/')
def index():
    return render_template('index.html')


@app.route('/chat', methods=['POST'])
def chat():
    try:
        # Get user message from frontend
        data = request.json
        user_message = data.get('message', '')

        if not user_message:
            return jsonify({'error': 'No message provided'}), 400

        # === CONFIGURE API REQUEST ===
        # This example uses OpenAI's API format
        headers = {
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": "gpt-3.5-turbo",  # or gpt-4, etc.
            "messages": [
                {"role": "system", "content": "You are a helpful assistant."},
                {"role": "user", "content": user_message}
            ],
            "max_tokens": 500,
            "temperature": 0.7
        }

        # Make the API call
        response = requests.post(API_URL, json=payload, headers=headers)

        # Check if request was successful
        if response.status_code == 200:
            result = response.json()
            # Extract the bot's reply (OpenAI format)
            bot_reply = result['choices'][0]['message']['content']
            return jsonify({'reply': bot_reply})
        else:
            return jsonify({'error': f'API Error: {response.status_code}'}), 500

    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(debug=True, port=5000)