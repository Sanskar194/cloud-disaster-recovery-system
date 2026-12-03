
from flask import Flask, request, jsonify
from flask_cors import CORS
from storage import s3, PRIMARY_BUCKET, BACKUP_BUCKET, check_buckets

import json
import uuid
import time
from datetime import datetime, timezone

app = Flask(__name__)
CORS(app)

primary_failed = False
activity_logs = []

MANIFEST_KEY = "recovery-metadata/latest-failure.json"


# --------------------------------------------------
# ACTIVITY LOGGING
# --------------------------------------------------

def log_activity(message):
    activity_logs.append({
        "message": message,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })


# --------------------------------------------------
# GET RECORDS FROM PRIMARY STORAGE
# --------------------------------------------------

def get_records():
    records = []
    paginator = s3.get_paginator("list_objects_v2")

    for page in paginator.paginate(
        Bucket=PRIMARY_BUCKET,
        Prefix="records/"
    ):
        for obj in page.get("Contents", []):
            response = s3.get_object(
                Bucket=PRIMARY_BUCKET,
                Key=obj["Key"]
            )

            records.append(
                json.loads(response["Body"].read())
            )

    return records


# --------------------------------------------------
# DELETE PRIMARY RECORDS DURING FAILURE SIMULATION
# --------------------------------------------------

def delete_primary_records():
    paginator = s3.get_paginator("list_objects_v2")

    for page in paginator.paginate(
        Bucket=PRIMARY_BUCKET,
        Prefix="records/"
    ):
        for obj in page.get("Contents", []):
            s3.delete_object(
                Bucket=PRIMARY_BUCKET,
                Key=obj["Key"]
            )


# --------------------------------------------------
# AUTOMATICALLY FIND THE LATEST BACKUP
# --------------------------------------------------

def get_latest_backup():
    paginator = s3.get_paginator("list_objects_v2")
    backups = []

    for page in paginator.paginate(
        Bucket=BACKUP_BUCKET,
        Prefix="snapshots/"
    ):
        backups.extend(page.get("Contents", []))

    if not backups:
        return None

    latest = max(
        backups,
        key=lambda item: item["LastModified"]
    )

    return latest["Key"]


# --------------------------------------------------
# READ PERSISTENT FAILURE MANIFEST
# --------------------------------------------------

def get_failure_manifest():
    try:
        response = s3.get_object(
            Bucket=BACKUP_BUCKET,
            Key=MANIFEST_KEY
        )

        return json.loads(
            response["Body"].read()
        )

    except Exception:
        return None


# --------------------------------------------------
# API: STORAGE STATUS
# --------------------------------------------------

@app.route("/api/status", methods=["GET"])
def status():

    manifest = get_failure_manifest()

    failure_pending = manifest is not None

    return jsonify({
        "primary_status": (
            "FAILED"
            if failure_pending or primary_failed
            else "HEALTHY"
        ),
        "backup_status": "AVAILABLE",
        "primary_bucket": PRIMARY_BUCKET,
        "backup_bucket": BACKUP_BUCKET
    })


# --------------------------------------------------
# API: CREATE RECORD
# --------------------------------------------------

@app.route("/api/records", methods=["POST"])
def create_record():

    if primary_failed or get_failure_manifest():
        return jsonify({
            "error": "Primary storage is unavailable"
        }), 503

    data = request.get_json(silent=True) or {}
    name = data.get("name", "")

    if not isinstance(name, str) or not name.strip():
        return jsonify({
            "error": "A valid record name is required"
        }), 400

    record = {
        "id": str(uuid.uuid4()),
        "name": name.strip(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    s3.put_object(
        Bucket=PRIMARY_BUCKET,
        Key=f"records/{record['id']}.json",
        Body=json.dumps(record),
        ContentType="application/json"
    )

    log_activity(
        f"Created record: {record['name']}"
    )

    return jsonify({
        "message": "Record created successfully",
        "record": record
    }), 201


# --------------------------------------------------
# API: GET ALL RECORDS
# --------------------------------------------------

@app.route("/api/records", methods=["GET"])
def list_records():

    if primary_failed or get_failure_manifest():
        return jsonify({
            "error": "Primary storage is unavailable"
        }), 503

    records = get_records()

    return jsonify({
        "total_records": len(records),
        "records": records
    })


# --------------------------------------------------
# API: CREATE BACKUP
# --------------------------------------------------

@app.route("/api/backup", methods=["POST"])
def create_backup():

    if primary_failed or get_failure_manifest():
        return jsonify({
            "error": "Cannot create backup while primary storage has failed"
        }), 503

    start = time.perf_counter()

    records = get_records()

    backup_id = str(uuid.uuid4())
    backup_key = f"snapshots/{backup_id}.json"

    snapshot = {
        "backup_id": backup_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "records": records
    }

    s3.put_object(
        Bucket=BACKUP_BUCKET,
        Key=backup_key,
        Body=json.dumps(snapshot),
        ContentType="application/json"
    )

    duration = round(
        time.perf_counter() - start, 4
    )

    log_activity(
        f"Backup created with {len(records)} records"
    )

    return jsonify({
        "message": "Backup created successfully",
        "backup_id": backup_id,
        "record_count": len(records),
        "backup_duration_seconds": duration
    })


# --------------------------------------------------
# API: SIMULATE PRIMARY STORAGE FAILURE
# --------------------------------------------------

@app.route("/api/failure", methods=["POST"])
def simulate_failure():

    global primary_failed

    existing_manifest = get_failure_manifest()

    if primary_failed or existing_manifest:
        return jsonify({
            "error": "A failure is already pending recovery"
        }), 400

    records = get_records()

    manifest = {
        "failure_time": datetime.now(timezone.utc).isoformat(),
        "records_before_failure": records
    }

    # Save pre-failure records in backup storage.
    s3.put_object(
        Bucket=BACKUP_BUCKET,
        Key=MANIFEST_KEY,
        Body=json.dumps(manifest),
        ContentType="application/json"
    )

    # Simulate loss of primary records.
    delete_primary_records()

    primary_failed = True

    log_activity(
        f"Primary storage failure simulated. "
        f"{len(records)} records affected."
    )

    return jsonify({
        "message": "Primary storage failure simulated",
        "primary_status": "FAILED",
        "backup_status": "AVAILABLE",
        "records_affected": len(records)
    })


# --------------------------------------------------
# API: RESTORE FROM BACKUP
# --------------------------------------------------

@app.route("/api/restore", methods=["POST"])
def restore_backup():

    global primary_failed

    start = time.perf_counter()

    # Check persistent failure manifest.
    manifest = get_failure_manifest()

    if not manifest:
        return jsonify({
            "error": "No pending failure manifest found"
        }), 400

    # Find latest backup automatically.
    backup_key = get_latest_backup()

    if not backup_key:
        return jsonify({
            "error": "No backup snapshot found"
        }), 404

    # Retrieve backup snapshot.
    response = s3.get_object(
        Bucket=BACKUP_BUCKET,
        Key=backup_key
    )

    snapshot = json.loads(
        response["Body"].read()
    )

    backup_records = snapshot["records"]

    # Get records present before failure.
    original_records = manifest["records_before_failure"]

    # Compare original records with backup records.
    backup_ids = {
        record["id"]
        for record in backup_records
    }

    lost_records = [
        record
        for record in original_records
        if record["id"] not in backup_ids
    ]

    # Restore records from backup.
    for record in backup_records:

        s3.put_object(
            Bucket=PRIMARY_BUCKET,
            Key=f"records/{record['id']}.json",
            Body=json.dumps(record),
            ContentType="application/json"
        )

    # Verify restored records.
    recovered = get_records()

    duration = round(
        time.perf_counter() - start, 4
    )

    # Clear failure state after successful restoration.
    primary_failed = False

    s3.delete_object(
        Bucket=BACKUP_BUCKET,
        Key=MANIFEST_KEY
    )

    log_activity(
        f"Recovery completed. "
        f"Restored {len(recovered)} records. "
        f"Lost {len(lost_records)} records."
    )

    return jsonify({
        "message": "Recovery completed successfully",
        "backup_id": snapshot["backup_id"],
        "recovered_records": len(recovered),
        "lost_records_count": len(lost_records),
        "lost_records": lost_records,
        "recovery_time_seconds": duration,
        "primary_status": "HEALTHY",
        "backup_status": "AVAILABLE"
    })


# --------------------------------------------------
# API: ACTIVITY LOGS
# --------------------------------------------------

@app.route("/api/logs", methods=["GET"])
def get_logs():

    return jsonify({
        "logs": activity_logs
    })


# --------------------------------------------------
# START FLASK SERVER
# --------------------------------------------------

if __name__ == "__main__":

    check_buckets()

    print("Disaster Recovery Backend Started")

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
