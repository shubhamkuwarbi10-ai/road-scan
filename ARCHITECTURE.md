# Road Scan - System Architecture

## Overview

Road Scan is a three-tier architecture: frontend (React/Vite), backend (Express/Node), and database (MongoDB). Auth flows through JWT tokens stored client-side.

## System Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                              │
│                   (Vite + React)                             │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   Feed Page  │  │  Login Page   │  │  Submit Form │       │
│  │ (Reports)    │  │ (Register)    │  │ (GPS, Photo) │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│          │                 │                  │               │
│          └─────────────────┼──────────────────┘               │
│                            │                                  │
│                    ┌───────▼────────┐                        │
│                    │  AuthContext   │                        │
│                    │ - JWT management│                       │
│                    │ - User state    │                       │
│                    └───────┬────────┘                        │
│                            │                                  │
│                    ┌───────▼────────┐                        │
│                    │   API Utils    │                        │
│                    │ (apiRequest)   │                        │
│                    └───────┬────────┘                        │
│                            │                                  │
└────────────────────────────┼──────────────────────────────────┘
                             │ HTTP (CORS, Bearer Token)
                             │ Port 5173 → Port 5000
                             │
┌────────────────────────────▼──────────────────────────────────┐
│                    SERVER LAYER                               │
│                   (Express/Node.js)                            │
│                                                                │
│  ┌─────────────────────────┐                                 │
│  │   Routes & Middleware   │                                 │
│  │                         │                                 │
│  │  /api/auth              │                                 │
│  │  ├─ POST /register      │                                 │
│  │  └─ POST /login         │                                 │
│  │                         │                                 │
│  │  /api/reports           │                                 │
│  │  ├─ GET /                │                                 │
│  │  ├─ POST / (protected)   │                                 │
│  │  ├─ PATCH /:id/vote      │                                 │
│  │  └─ PATCH /:id/status    │                                 │
│  │                         │                                 │
│  │  Middleware:            │                                 │
│  │  ├─ CORS                │                                 │
│  │  ├─ JSON Parser (50MB)  │                                 │
│  │  └─ Auth Verification  │                                 │
│  └──────────┬──────────────┘                                 │
│             │                                                │
│  ┌──────────▼──────────┐                                     │
│  │   Mongoose Models   │                                     │
│  │   ├─ User           │                                     │
│  │   │  ├─ firstName   │                                     │
│  │   │  ├─ lastName    │                                     │
│  │   │  ├─ email       │                                     │
│  │   │  ├─ password    │                                     │
│  │   │  └─ role        │                                     │
│  │   │                 │                                     │
│  │   └─ Report         │                                     │
│  │      ├─ category    │                                     │
│  │      ├─ description │                                     │
│  │      ├─ location    │                                     │
│  │      ├─ latitude    │                                     │
│  │      ├─ longitude   │                                     │
│  │      ├─ imageUrl    │                                     │
│  │      ├─ votes       │                                     │
│  │      ├─ voters[]    │                                     │
│  │      ├─ status      │                                     │
│  │      └─ createdBy   │                                     │
│  │                     │                                     │
│  └──────────┬──────────┘                                     │
│             │ Mongoose ODM                                    │
└─────────────┼────────────────────────────────────────────────┘
              │ Port 5000 → Port 27017 (local) or Atlas
              │
┌─────────────▼────────────────────────────────────────────────┐
│            DATABASE LAYER (MongoDB)                           │
│                                                                │
│  ┌────────────────────┐  ┌────────────────────┐             │
│  │   users collection │  │ reports collection│             │
│  │                    │  │                    │             │
│  │ - _id              │  │ - _id              │             │
│  │ - firstName        │  │ - category         │             │
│  │ - lastName         │  │ - description      │             │
│  │ - email (indexed)  │  │ - location         │             │
│  │ - password (hash)  │  │ - latitude/long    │             │
│  │ - role             │  │ - imageUrl         │             │
│  │ - createdAt        │  │ - votes (indexed)  │             │
│  │                    │  │ - voters[] (indexed)           │
│  │                    │  │ - status           │             │
│  │                    │  │ - createdBy (FK)   │             │
│  │                    │  │ - createdAt        │             │
│  │                    │  │                    │             │
│  └────────────────────┘  └────────────────────┘             │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

## Authentication Flow

1. **Registration**: 
   - Frontend: POST /api/auth/register with firstName, lastName, email, password, role
   - Backend: Hash password (bcrypt salt 10), store User doc, sign JWT (7-day expiry)
   - Response: JWT token and user object (no password)
   - Storage: localStorage keys `roadscan_token` and `roadscan_user`

2. **Login**:
   - Frontend: POST /api/auth/login with email and password
   - Backend: Find user by email, compare password hash, sign JWT
   - Response: JWT token and user object
   - Storage: Same localStorage keys, AuthContext updates

3. **Protected Routes**:
   - Frontend: ProtectedRoute component checks for token before rendering /submit
   - API: authMiddleware extracts Bearer token from Authorization header
   - Backend: Verifies JWT signature, attaches user to req.user
   - Fail: Returns 401 (invalid/missing token)

4. **Voting & Status Updates**:
   - API includes Bearer token in Authorization header
   - Backend: authMiddleware validates, allows vote/status operations only with valid JWT

## Key Features

### Image Upload
- Client captures image as base64 string
- Sent in POST /api/reports body as `imageUrl` field
- Backend stores in MongoDB document
- Frontend displays on ReportCard if imageUrl exists
- Note: Currently disabled pending optimization with chunking/compression

### GPS Location
- Geolocation API captures latitude/longitude
- User can optionally override with manual location text
- Sent in report payload along with coordinates
- Display: Location string shown on ReportCard with pin icon

### Voting & Duplicate Prevention
- PATCH /api/reports/:id/vote uses MongoDB `$addToSet` to prevent duplicate voter IDs
- Votes counter incremented atomically
- Frontend UI shows blue vote button if user already voted (from localStorage and API response)

### Role-Based Access
- Users: citizen (default) or municipal_authority
- Only authority role can update report status (PATCH /:id/status)
- Backend validates role on protected endpoints

## Deployment Considerations

### Frontend (Vite)
- Build: `npm run build` generates optimized dist/
- Serves static files with SPA routing
- Can deploy to Vercel, Netlify, GitHub Pages, or serve from same server

### Backend (Express)
- Can run standalone or behind load balancer
- Uses environment variables for config (MONGODB_URI, JWT_SECRET, PORT)
- Ready for containerization (Docker)
- Health check endpoint: GET /api/reports/health

### Database (MongoDB)
- Local development: mongodb://localhost:27017/roadscan
- Production: Atlas cluster with credentials in env vars
- Indexes needed: users.email (unique), reports.votes (sort), reports.voters (duplicate check)
- Backups: Atlas automated backup, or MongoDB BSON dumps

## Security Notes

- Passwords: bcryptjs with salt rounds 10
- JWT: Signed with HS256, 7-day expiry in production (review for refresh tokens)
- CORS: Restricted to frontend origin (localhost:5173 in dev, update for prod)
- Protected routes: authMiddleware on all /api/reports endpoints except GET /
- Environment secrets: JWT_SECRET, database URI never in code
- Input validation: Consider adding joi/yup for schema validation before database operations

## Performance Optimizations (Future)

- Add Redis caching for popular reports (top 10 by votes)
- Pagination for reports feed (currently returns all)
- Database indexes on frequently sorted/filtered fields
- Image optimization: resize/compress base64 before storage, serve thumbnails to frontend
- Frontend: lazy load ReportCard images, code splitting per route
- Rate limiting: prevent vote/report spam with token-based or IP-based throttling
