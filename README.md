# Road Scan

A civic hazard reporting platform where citizens can report road issues (potholes, broken lights, garbage) and vote on urgency. Authorities can track and update report status.

## Features

- User registration and authentication (JWT-based)
- Report creation with category, description, location, and GPS coordinates
- Photo upload support for reports
- Vote system to highlight critical issues
- Role-based access (citizen vs. municipal authority)
- Real-time status tracking
- Responsive design for mobile and desktop

## Tech Stack

- **Frontend**: React 19, Vite, React Router, plain CSS
- **Backend**: Node.js, Express 5, MongoDB with Mongoose
- **Auth**: JWT with 7-day expiry
- **Deployment**: Ready for scaling with Redis caching and load balancing

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Installation

1. Clone and install dependencies:
```bash
cd server && npm install
cd ../client && npm install
```

2. Set up environment (server/.env):
```env
MONGODB_URI=mongodb://localhost:27017/roadscan
JWT_SECRET=your-secret-key
PORT=5000
```

3. Run both servers:
```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend  
cd client && npm run dev
```

Access at http://localhost:5173

## Project Structure

```
.
├── server/
│   ├── models/         # User, Report schemas
│   ├── routes/         # Auth, Reports endpoints
│   ├── middleware/     # JWT verification
│   ├── index.js        # Express setup
│   └── package.json
├── client/
│   ├── src/
│   │   ├── pages/      # Feed, Login, Register, Submit
│   │   ├── components/ # Navbar, ReportCard, etc.
│   │   ├── context/    # Auth state management
│   │   ├── utils/      # API helpers
│   │   └── index.css   # Design system
│   └── package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Get JWT token

### Reports
- `GET /api/reports` - List all reports (sorted by votes)
- `POST /api/reports` - Create report (protected)
- `PATCH /api/reports/:id/vote` - Vote on report (protected)
- `PATCH /api/reports/:id/status` - Update status (authority only)

## Learn More

- See [ARCHITECTURE.md](ARCHITECTURE.md) for system design
- See [SCALABILITY.md](SCALABILITY.md) for production readiness
