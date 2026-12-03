
import boto3
from botocore.config import Config

# Connect to local Floci S3
s3 = boto3.client(
    "s3",
    endpoint_url="http://localhost:4566",
    region_name="us-east-1",
    aws_access_key_id="test",
    aws_secret_access_key="test",
    config=Config(
        s3={"addressing_style": "path"}
    )
)

# Required buckets
buckets = [
    "primary-storage",
    "backup-storage"
]

try:
    for bucket_name in buckets:

        existing = s3.list_buckets()
        existing_names = [
            b["Name"] for b in existing.get("Buckets", [])
        ]

        if bucket_name not in existing_names:
            s3.create_bucket(Bucket=bucket_name)
            print(f"Created bucket: {bucket_name}")
        else:
            print(f"Bucket already exists: {bucket_name}")

    print("\nS3 bucket setup completed!")

except Exception as error:
    print("Bucket creation failed:", error)

