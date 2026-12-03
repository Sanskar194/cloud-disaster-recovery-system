
import boto3
from botocore.config import Config

FLoci_ENDPOINT = "http://localhost:4566"

PRIMARY_BUCKET = "primary-storage"
BACKUP_BUCKET = "backup-storage"

s3 = boto3.client(
    "s3",
    endpoint_url=FLoci_ENDPOINT,
    region_name="us-east-1",
    aws_access_key_id="test",
    aws_secret_access_key="test",
    config=Config(
        s3={"addressing_style": "path"}
    )
)

def check_buckets():
    response = s3.list_buckets()

    available = [
        bucket["Name"]
        for bucket in response.get("Buckets", [])
    ]

    required = [PRIMARY_BUCKET, BACKUP_BUCKET]

    missing = [
        bucket for bucket in required
        if bucket not in available
    ]

    if missing:
        raise RuntimeError(
            f"Required S3 buckets missing: {missing}"
        )

    return True
