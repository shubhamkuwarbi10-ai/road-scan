# API Testing

Quick reference for testing Road Scan API endpoints locally.

## Using cURL

### Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Aarav",
    "lastName": "Sharma",
    "email": "aarav@example.com",
    "password": "Test@123",
    "role": "citizen"
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "aarav@example.com",
    "password": "Test@123"
  }'
```

### Get Reports
```bash
curl http://localhost:5000/api/reports
```

### Create Report (Protected)
```bash
TOKEN="your-jwt-token-here"
curl -X POST http://localhost:5000/api/reports \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "category": "Pothole",
    "description": "Large pothole near metro entrance",
    "location": "Rajiv Chowk, Delhi",
    "latitude": 28.6328,
    "longitude": 77.2197
  }'
```

### Vote on Report (Protected)
```bash
TOKEN="your-jwt-token-here"
REPORT_ID="report-id-here"
curl -X PATCH http://localhost:5000/api/reports/$REPORT_ID/vote \
  -H "Authorization: Bearer $TOKEN"
```

### Update Report Status (Authority Only)
```bash
TOKEN="authority-jwt-token-here"
REPORT_ID="report-id-here"
curl -X PATCH http://localhost:5000/api/reports/$REPORT_ID/status \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "in-progress"}'
```

## Using Postman

1. Import this collection: [Link to Postman collection](./postman-collection.json)
2. Set `baseUrl` variable to `http://localhost:5000`
3. After login, the token is automatically parsed and saved
4. Use `{{token}}` in Authorization headers for protected routes

## Health Check
```bash
curl http://localhost:5000/api/reports/health
# Response: {"ok":true}
```
