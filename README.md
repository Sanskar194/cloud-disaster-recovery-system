# Cloud Disaster Recovery System

## 1. Project Overview

The Cloud Disaster Recovery System is a web-based application designed to demonstrate how cloud data can be backed up and recovered after a storage failure.

The system uses a React frontend, Python Flask backend, and Floci to emulate Amazon S3 locally. It maintains two separate storage locations:

- **Primary Storage:** Stores the application's original records.
- **Backup Storage:** Stores backup snapshots of the primary records.

Users can create records, take backups, simulate primary storage failure, and restore available data from the latest backup.

The application also reports the number of recovered records, missing records, and recovery time.

## 2. Objectives

- Understand cloud disaster recovery concepts.
- Implement primary and backup storage.
- Simulate storage failure.
- Restore data from the latest available backup.
- Calculate data loss and recovery time.
- Develop an interactive dashboard connected to a backend.

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend dashboard |
| Vite | Frontend development server |
| Python | Backend programming |
| Flask | REST API development |
| Boto3 | AWS SDK for Python |
| Floci | Local AWS service emulation |
| Amazon S3 API | Primary and backup storage |
| Docker | Running Floci |
| Axios | Frontend-backend communication |
| Lucide React | Dashboard icons |

## 4. System Architecture

The application follows a frontend-backend-storage architecture.

1. The user interacts with the React dashboard.
2. Axios sends HTTP requests to the Flask backend.
3. Flask processes records, backup, failure, and recovery operations.
4. Boto3 communicates with the local S3-compatible endpoint provided by Floci.
5. Primary and backup buckets store the records and backup snapshots.
6. The backend returns the actual operation results to the dashboard.

### Storage Configuration

| Storage | Bucket Name | Purpose |
|---|---|---|
| Primary Storage | `primary-storage` | Stores application records |
| Backup Storage | `backup-storage` | Stores backup snapshots and recovery metadata |

## 5. Project Structure

```text
Disaster_Recovery/
│
├── architecture/
├── backend/
│   ├── app.py
│   ├── storage.py
│   ├── create_buckets.py
│   ├── save_failure_manifest.py
│   ├── test_floci.py
│   ├── test_storage.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── README.md
│
├── prompts/
├── screenshots/
├── tests/
├── data/
├── compose.yaml
├── .gitignore
└── README.md
```

## 6. Prerequisites

Install the following software before running the project:

- Python 3.12
- Node.js and npm
- Docker Desktop with WSL2 support
- Git
- Visual Studio Code (recommended)

## 7. Installation and Setup

### Step 1: Clone the repository

```bash
git clone https://github.com/Sanskar194/cloud-disaster-recovery-system.git
cd cloud-disaster-recovery-system
```

### Step 2: Set up the Python environment

```powershell
py -3.12 -m venv venv
.\venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
pip install -r backend/requirements.txt
```

### Step 3: Start Floci using Docker

Make sure Docker Desktop is running.

```powershell
docker compose up -d
```

Verify the container:

```powershell
docker compose ps
```

The local S3-compatible endpoint is:

```text
http://localhost:4566
```

### Step 4: Create the storage buckets

Run:

```powershell
python backend/create_buckets.py
```

The application requires these two buckets:

- `primary-storage`
- `backup-storage`

### Step 5: Start the Flask backend

Open a terminal at the project root, activate the virtual environment, and run:

```powershell
python backend/app.py
```

Backend address:

```text
http://127.0.0.1:5000
```

Keep this terminal running.

### Step 6: Start the React frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the frontend in your browser:

```text
http://localhost:5173
```

## 8. Main Features

### Record Management
- Create new application records.
- Retrieve and display stored records.
- View the current primary storage status.

### Backup Management
- Create a backup snapshot of the available primary records.
- Store snapshots in the backup S3 bucket.
- Identify the latest available backup.

### Failure Simulation
- Simulate primary storage failure.
- Save recovery metadata before deleting primary record objects.
- Display the failure status on the dashboard.

### Disaster Recovery
- Restore records from the latest available backup.
- Identify records that were created after the last backup.
- Display the number of recovered and missing records.
- Measure recovery execution time.

## 9. API Endpoints

The Flask backend provides the following API endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/status` | Checks primary and backup storage status |
| GET | `/api/records` | Retrieves stored records |
| POST | `/api/records` | Creates a new record |
| POST | `/api/backup` | Creates a backup snapshot |
| POST | `/api/failure` | Simulates primary storage failure |
| POST | `/api/restore` | Restores records from backup |
| GET | `/api/logs` | Retrieves activity logs |

## 10. Disaster Recovery Test Results

The following results were obtained during the local prototype test:

| Test Operation | Actual Result | Status |
|---|---|---|
| Connect to Floci S3 endpoint | Connection successful | PASS |
| Create storage buckets | Both buckets created | PASS |
| Create initial record | Student Record 1 created | PASS |
| Create backup | One record backed up | PASS |
| Create records after backup | Two additional records created | PASS |
| Simulate primary failure | Three primary records affected | PASS |
| Restore from backup | One record recovered | PASS |
| Identify missing records | Two records identified as lost | PASS |
| Verify restored storage | One record available | PASS |

### Recovery Report

| Metric | Actual Result |
|---|---|
| Records before failure | 3 |
| Records in latest backup | 1 |
| Records recovered | 1 |
| Records lost | 2 |
| Recovery execution time | Approximately 0.1375 seconds |
| Final primary status | HEALTHY |
| Backup status | AVAILABLE |

**Observation:** The two records created after the latest backup were not available for recovery. This demonstrates the importance of taking regular backups to reduce potential data loss.

## 11. Limitations and Scope

- This project is a local disaster recovery prototype.
- Floci is used to emulate S3-compatible storage locally.
- The failure is simulated at the application level and does not represent an actual AWS infrastructure outage.
- Recovery time is measured in a local development environment and is not a production RTO benchmark.
- The project uses synthetic student records for demonstration.
- Advanced cloud disaster recovery capabilities are demonstrated conceptually or through application-level simulation where applicable.

## 12. Future Enhancements

- Integrate actual AWS S3 buckets.
- Implement automated scheduled backups.
- Add multiple backup versions and retention policies.
- Implement monitoring and alert notifications.
- Add recovery point objective (RPO) and recovery time objective (RTO) monitoring.
- Support automated failover and multi-region recovery.

## 13. Conclusion

The Cloud Disaster Recovery System demonstrates the importance of data backup and recovery in cloud applications.

Using React, Flask, Boto3, Docker, and Floci, the project implements primary storage, backup snapshots, failure simulation, and data restoration.

The prototype successfully demonstrates how data created after the latest backup can be lost during a failure and how available backup data can be restored.

---

## 14. Repository

**GitHub:** https://github.com/Sanskar194/cloud-disaster-recovery-system

**Project:** Cloud Disaster Recovery System

**Academic Activity:** SC3436 Cloud Computing Individual Activity