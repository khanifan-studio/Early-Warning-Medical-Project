# Early Warning Medical Project

The **Early Warning Medical Project** was developed for PT Salam Pacific Indonesia Lines (SPIL). It is a health monitoring and prediction platform designed to provide practical early warnings in the field by integrating employee health record trends with local weather and air quality conditions.

## Key Features

* **Health Record Monitoring**: Aggregates employee medical claims and identifies the most prevalent diseases.
* **Environmental Data Integration**: Automatically updates weather conditions and air quality indexes (AQI) based on work locations.
* **Early Warning System**: Calculates safety risk status (`Safe`, `Caution`, `Danger`) for each office/work location based on temperature thresholds and AQI limits.
* **Dashboard Analytics**: Shows interactive charts, top disease classifications, and division-level statistics.
* **Secure Access**: Protected routes and actions via JWT authentication (Sign Up, Login, and Session Refresh).

---

## Project Structure

The project is structured as a decoupled monorepo:

```
Early-Warning-Medical-Project/
├── Data/                       # Raw excel data files for reference
├── Data Science/               # Jupyter Notebooks for exploratory data analysis (EDA)
└── project/
    ├── backend/                # Flask REST API
    │   ├── app/                # Main application logic (Models, Routes, Background tasks)
    │   ├── migrations/         # Alembic database schema migrations
    │   ├── .venv/              # Python virtual environment (if created locally)
    │   └── run.py              # Backend entry point
    └── frontend/               # React + Vite + TypeScript web client
        ├── src/                # React source code (Components, Pages, Services, Contexts)
        └── package.json        # Frontend scripts and dependencies
```

---

## Setup & Installation

### Prerequisites
* **Python** (version 3.10 to 3.12 recommended)
* **Node.js** (LTS version)
* **PostgreSQL 16+** running locally (Default port `5432`)

### 1. Database Configuration
1. Make sure your local PostgreSQL service is running.
2. Create an empty database named `early_warning_medical`.
3. In the `project/backend` directory, create a `.env` file with the following variables (adjust user/password to match your local setup):
   ```env
   SECRET_KEY=your-flask-secret-key
   DATABASE_URL=postgresql://postgres:admin123@localhost/early_warning_medical
   JWT_SECRET_KEY=your-jwt-secret-key
   ```

### 2. Backend Setup
1. Open a terminal and navigate to `project/backend`:
   ```bash
   cd project/backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv .venv
   # On Windows (PowerShell):
   .venv\Scripts\activate
   # On macOS/Linux:
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements_flexible.txt
   ```
4. Run database migrations to build the tables:
   ```bash
   flask db upgrade
   ```
5. Seed the database with initial employee and medical claim history:
   ```bash
   flask seed
   ```

### 3. Frontend Setup
1. Open a second terminal and navigate to `project/frontend`:
   ```bash
   cd project/frontend
   ```
2. Install node packages:
   ```bash
   npm install
   ```

---

## Running the Application

For daily local development, run the backend and frontend in separate terminals:

### Terminal 1: Backend
```bash
cd project/backend
.venv\Scripts\activate   # (or activate on macOS/Linux)
python run.py
```
* The Flask API server will start on **`http://127.0.0.1:5000`**.

### Terminal 2: Frontend
```bash
cd project/frontend
npm run dev
```
* The React-Vite web client will run on **`http://localhost:5173`**.

---

## Usage Guide

1. Open your browser and navigate to **`http://localhost:5173`**.
2. Since the database is freshly seeded and has no active users, click on **Register** to sign up for a new account.
3. Log in with your registered credentials.
4. Explore the **Dashboard** for disease distributions, the **Early Warning** section to view location statuses based on climate, and the **Report** section to add new medical records.
