
import boto3
from botocore.config import Config

# Connect to Floci's local S3 service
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

try:
    response = s3.list_buckets()

    print("=" * 45)
    print("FLoci S3 CONNECTION SUCCESSFUL")
    print("=" * 45)

    print("\nConnected endpoint: http://localhost:4566")
    print("AWS Service: Amazon S3")
    print("\nAvailable buckets:")

    buckets = response.get("Buckets", [])

    if buckets:
        for bucket in buckets:
            print("-", bucket["Name"])
    else:
        print("No buckets found. This is expected initially.")

    print("\nS3 API communication verified!")

except Exception as error:
    print("\nFloci connection failed!")
    print("Error:", error)
