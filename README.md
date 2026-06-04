# SWE201_02240344_A4

curl -X POST https://your-project.supabase.co/functions/v1/send-notification \
  -H "x-api-key: your-secret-key-here" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "device-001",
    "title": "Test Notification",
    "body": "This is a remote push from Supabase!",
    "data": { "screen": "TaskDetail", "taskId": "123" }
  }'