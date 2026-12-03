from storage import check_buckets, PRIMARY_BUCKET, BACKUP_BUCKET

try:
    check_buckets()

    print("Storage configuration successful!")
    print("Primary bucket:", PRIMARY_BUCKET)
    print("Backup bucket:", BACKUP_BUCKET)

except Exception as error:
    print("Storage configuration failed:", error)