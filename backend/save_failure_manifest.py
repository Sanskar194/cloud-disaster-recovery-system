
import boto3
import json

s3 = boto3.client(
    "s3",
    endpoint_url="http://localhost:4566",
    region_name="us-east-1",
    aws_access_key_id="test",
    aws_secret_access_key="test"
)

manifest = {
    "records_before_failure": [
        {
            "id": "d4cc932c-ff4b-4ef4-8f21-356d80650ff3",
            "name": "Student Record 1"
        },
        {
            "id": "c840c1d6-8a75-410b-939d-4daf08abb045",
            "name": "Student Record 2"
        },
        {
            "id": "f73510a0-8e52-4893-84ea-c6129974e48b",
            "name": "Student Record 3"
        }
    ]
}

s3.put_object(
    Bucket="backup-storage",
    Key="recovery-metadata/latest-failure.json",
    Body=json.dumps(manifest),
    ContentType="application/json"
)

print("Failure manifest saved successfully!")
