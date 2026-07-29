guide to run the AI CHATBOT and system:

1. Input "npm install" on terminal to download dependencies like express, socket.io, mysql2, etc.

2. Create a virtual environment using Python 3.10 specifically
py -3.10 -m venv rasaenv (input this in terminal)

3. Upgrade the installation tools (avoids common build errors)
.\rasaenv\Scripts\python.exe -m pip install --upgrade pip setuptools wheel

4. Install Rasa
.\rasaenv\Scripts\python.exe -m pip install rasa

5. Install the MySQL connector for Python (used by the chatbot actions)
.\rasaenv\Scripts\python.exe -m pip install mysql-connector-python

6. activate the virtual environment:
rasaenv\Scripts\activate

7. Run rasa (3 terminals)

1st terminal (start the rasa main server):
- cd chatbot
- rasa run -m models --enable-api --cors "*"
(Wait until you see: `Rasa server is up and running`)

2nd terminal (start rasa action server):
- cd chatbot
- rasa run actions
(Wait until you see: `Action endpoint is up and running on http://0.0.0.0:5055`)

3rd terminal (run app):
- node server.js