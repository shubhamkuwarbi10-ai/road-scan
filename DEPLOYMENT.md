# Deployment Guide

## Quick Start (Local Development)

```bash
# Install dependencies
cd server && npm install
cd ../client && npm install

# Configure environment
# Edit server/.env with your MongoDB connection string
MONGODB_URI=mongodb://localhost:27017/roadscan
JWT_SECRET=your-secret-key
PORT=5000

# Run both servers
cd server && npm run dev
cd ../client && npm run dev
```

Backend runs at `http://localhost:5000`, Frontend at `http://localhost:5173`.

## Docker Deployment

```bash
docker-compose up -d
```

Starts backend (port 5000), frontend (port 5173), and MongoDB (port 27017).

## Cloud Deployment

### Option 1: Heroku + MongoDB Atlas

```bash
# Create MongoAtlas cluster and get MONGODB_URI

# Deploy backend
heroku login
heroku create road-scan-api
git push heroku main
heroku config:set MONGODB_URI=<your_atlas_uri> JWT_SECRET=<secret>

# Deploy frontend to Vercel
cd client
npm install -g vercel
vercel
```

### Option 2: AWS (EC2 + RDS/DocumentDB)

```bash
# EC2 instance (t3.micro for dev)
mkdir road-scan-app && cd road-scan-app
git clone <repo>
cd server && npm install
npm start

# RDS/DocumentDB: use managed database
# Update MONGODB_URI in environment variables
```

### Option 3: DigitalOcean App Platform

1. Push code to GitHub
2. Create DigitalOcean App
3. Connect GitHub repo
4. Set environment: MONGODB_URI, JWT_SECRET
5. Deploy automatically on push

## Environment Variables (Production)

```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/roadscan
JWT_SECRET=use-a-strong-random-secret
PORT=5000
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com
```

## Monitoring & Maintenance

- Monitor server logs: `docker logs <container-id>`
- Check MongoDB health: db.adminCommand("ping")
- Clear old reports: `db.reports.deleteMany({ createdAt: { $lt: new Date(Date.now() - 90*24*60*60*1000) } })`
- Backup database: `mongodump --uri "mongodb+srv://..." --out ./backup`

## SSL/HTTPS

Use reverse proxy (nginx) in front of Express:

```nginx
server {
    listen 443 ssl;
    server_name api.roadscan.com;
    
    ssl_certificate /etc/letsencrypt/live/api.roadscan.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.roadscan.com/privkey.pem;
    
    location / {
        proxy_pass http://localhost:5000;
    }
}
```

Renew certificates: `certbot renew`
