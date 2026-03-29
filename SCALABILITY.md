# Road Scan - Scalability & Reliability

## Overview

This document outlines strategies for scaling Road Scan from MVP (single instance) to production-ready system supporting thousands of concurrent users.

## Current State (MVP)

**Constraints:**
- Single Express server (port 5000)
- Single MongoDB instance (local or Atlas free tier)
- No caching layer
- No data replication/failover
- No horizontal scaling

**Capacity Estimates:**
- Peak: ~100 concurrent users
- ~1000 reports per day
- Database: <1GB data
- Storage: Images in MongoDB (not recommended long-term)

## Scaling Strategy

### Phase 1: Optimize Single Instance (0-1K users)

#### Database Optimization
1. **Indexes** (add to models/Report.js):
   ```javascript
   // Reduce sort time on feed page
   reportSchema.index({ votes: -1, createdAt: -1 });
   
   // Reduce lookup time for duplicate vote check
   reportSchema.index({ voters: 1 });
   
   // User lookups by email
   userSchema.index({ email: 1 }, { unique: true });
   ```

2. **Query Optimization** (update routes/reports.js):
   ```javascript
   // Select only needed fields
   Report.find({}, 'category description location votes createdBy createdAt')
     .populate('createdBy', 'firstName lastName')
     .sort({ votes: -1 })
     .limit(50)  // Pagination instead of all reports
   ```

3. **Connection Pooling**:
   - Mongoose default pool size: 10 connections
   - Update for dev/prod: adjust `maxPoolSize` in MONGODB_URI connection options
   - Production: 10-50 depending on concurrent users

#### Caching Layer (Redis)
```javascript
// Add to server/index.js
const redis = require('redis');
const client = redis.createClient({ host: 'localhost', port: 6379 });

// Cache top reports
app.get('/api/reports', async (req, res) => {
  const cached = await client.get('reports:top');
  if (cached) return res.json(JSON.parse(cached));
  
  const reports = await Report.find().sort({ votes: -1 }).limit(50);
  await client.setEx('reports:top', 300, JSON.stringify(reports)); // 5min TTL
  res.json(reports);
});

// Invalidate on vote/new report
app.patch('/api/reports/:id/vote', async (req, res) => {
  // ... vote logic ...
  await client.del('reports:top'); // Cache bust
});
```

#### Rate Limiting
```javascript
const rateLimit = require('express-rate-limit');

const voteLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 votes per user per minute
  keyGenerator: (req) => req.user.id // Per user
});

app.patch('/api/reports/:id/vote', voteLimiter, authMiddleware, (req, res) => {
  // ...
});
```

#### Image Storage Optimization
- Move images from MongoDB to cloud storage (AWS S3, GCS, Azure Blob)
- Store only URL in MongoDB (reduces document size)
- Implement image compression/resizing on upload

### Phase 2: Horizontal Scaling (1K-10K users)

#### Load Balancing
1. **Architecture**:
   ```
   Users
     ↓
   [Load Balancer - nginx/HAProxy]
     ├─→ [Express Server 1 :5001]
     ├─→ [Express Server 2 :5002]
     └─→ [Express Server 3 :5003]
     ↓
   [MongoDB Replica Set]
   ```

2. **Sticky Sessions**: For chat/real-time features (not yet implemented)
3. **Stateless Auth**: JWT already stateless; no session store needed
4. **Health Checks**: Load balancer polls GET /api/reports/health on each instance

#### Session Management
- JWT in localStorage (already implemented) - no server-side sessions to scale
- Optional: Redis for logout blacklist tracking (invalidate tokens early)

#### Database Replication
- MongoDB Replica Set (3+ nodes for high availability)
- Automatic failover if primary goes down
- Read preference: distribute reads across secondaries
- Write concern: "majority" for data durability

```javascript
// MONGODB_URI for replica set
// mongodb://node1:27017,node2:27017,node3:27017/roadscan?replicaSet=rs0
```

#### CDN for Static Assets
- Frontend: Deploy to Vercel/Netlify (automatic CDN + caching)
- Or: Self-host with CloudFront/Cloudflare (cache JS/CSS/font files)
- Cache headers: 1 year for versioned assets, 1 hour for index.html

### Phase 3: High Availability (10K+ users)

#### Distributed Cache
- Redis Cluster for caching (horizontal scale cache layer)
- Pub/Sub for cache invalidation across servers
- Session store if moving away from JWT (optional)

#### Database Sharding
- MongoDB Sharding by geography or user ID
- Shard key: `userId` (hash-based) or `region` (range-based)
- Increases storage capacity and throughput

#### Microservices (Optional)
- Separate auth service with dedicated DB
- Separate reports service with read replicas
- Message queue (RabbitMQ/Kafka) for async tasks
- Example: send email notifications on status updates

#### API Gateway
- Kong, AWS API Gateway, or Traefik
- Centralized rate limiting, auth, logging
- Request/response transformation
- Analytics dashboards

### Phase 4: Advanced (100K+ users)

#### Global Distribution
- Multi-region deployment (Asia, Europe, Americas)
- Geo-routing: direct requests to nearest region
- Cross-region replication for data consistency

#### Real-Time Features
- WebSocket server (Socket.IO) for live report updates
- Pub/Sub across servers for broadcast
- Example: notify all authority users when new critical report created

#### Search & Analytics
- Elasticsearch for full-text search of report descriptions
- Analytics pipeline: Kafka → Spark → DW (data warehouse)
- Real-time dashboards of hotspots (high report density areas)

#### Observability
- Distributed tracing (Jaeger, Datadog)
- Centralized logging (ELK, Splunk)
- Metrics monitoring (Prometheus + Grafana)
- Alerting: PagerDuty on critical issues

---

## Reliability & Recovery

### Backup & Disaster Recovery

1. **Database Backups**:
   - Automated: MongoDB Atlas automatic backup retention (7-35 days)
   - Manual: Monthly BSON dumps to S3
   - Recovery: Test monthly in staging environment

2. **Point-in-Time Recovery**:
   - Enable oplog in MongoDB Replica Set
   - Can recover to any moment in last 24-72 hours
   - Critical for data corruption incidents

3. **Application Code**:
   - Git repository tagged for each release
   - Docker images pushed to registry for quick rollback
   - Infrastructure as Code (Terraform/CloudFormation)

### Error Handling & Monitoring

#### Current Implementation
- Try/catch blocks in all route handlers
- console.error for stack traces
- User-facing error messages (non-sensitive)

#### Improvements
```javascript
// Add centralized error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  
  // Log to monitoring service (Sentry, DataDog, etc)
  Sentry.captureException(err);
  
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'prod' 
      ? 'Internal server error' 
      : err.message
  });
});

// Circuit breaker for external services (if added)
const CircuitBreaker = require('opossum');
const mongoCheck = new CircuitBreaker(async () => {
  return await User.findOne({ email: 'test@example.com' });
}, { timeout: 3000, errorThresholdPercentage: 50 });
```

#### Alerting & Escalation
- Error rate spike (>1% of requests failing): alert on Slack
- Response time > 1s: alert on PagerDuty
- Database connection errors: trigger fallback cache server
- Disk space low: automatic cleanup or auto-scale

### Testing Strategy

#### Unit Tests
- Models: validate schema rules, bcrypt hashing
- Utils: API request retry logic, JWT decode

#### Integration Tests
- Auth flow: register → login → protected route
- Report creation with geotagging
- Vote deduplication
- Database transactions

#### Load Testing
```bash
# Apache Bench
ab -n 10000 -c 100 http://localhost:5000/api/reports

# Artillery
artillery quick --count 100 --num 1000 GET /api/reports
```

#### Security Testing
- OWASP Top 10: SQL injection (not applicable to MongoDB), XSS, CSRF, auth bypass
- Penetration testing: external security firm quarterly
- Dependency scanning: npm audit, Dependabot

### Incident Response

1. **Detection**: Monitoring alerts (error rate, latency, health checks)
2. **Triage**: On-call engineer investigates within 5 minutes
3. **Mitigation**: 
   - If auth service down: serve cached user data
   - If DB down: read from replica / failover
   - If API endpoint failing: return stale data from cache
4. **Recovery**:
   - Restart failed service
   - Run migrations if schema changed
   - Clear cache invalidation queues
5. **Post-Incident**: 
   - Root cause analysis
   - Update runbooks
   - Improve monitoring if not detected earlier

### SLA & RTO/RPO Targets

| Metric | Target | Notes |
|--------|--------|-------|
| Availability | 99.5% | ~22 minutes downtime/month allowed |
| Uptime | 99.9% target (future) | Requires multi-region + replica set |
| RTO (Recovery Time) | 5 minutes | Auto-failover with monitoring |
| RPO (Recovery Point) | < 1 hour data loss | Backup frequency, oplog retention |
| P95 latency | < 500ms | Feed page load within 1s |
| P99 latency | < 2s | Worst-case acceptable |
| Error rate | < 0.5% | Continuously monitored |

---

## Configuration for Scaling

### Environment Variables (Expand as Needed)
```env
# MVP
MONGODB_URI=mongodb+srv://user:pass@atlas.mongodb.net/roadscan
JWT_SECRET=super-secret-key
PORT=5000
NODE_ENV=production

# Phase 1 - Caching
REDIS_URL=redis://localhost:6379

# Phase 2-3 - Distribution
REGION=us-east-1
INSTANCE_ID=app-01-us-east-1

# Phase 3+ - Analytics & Monitoring
SENTRY_DSN=https://key@sentry.io/project
DATADOG_API_KEY=xxxx
LOG_LEVEL=info
```

### Docker Rollout (Quick Path to Scaling)
```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

```yaml
# docker-compose.yml (local testing)
version: '3.8'
services:
  app:
    build: .
    ports:
      - "5000-5003:5000"
    environment:
      MONGODB_URI: mongodb://mongo:27017/roadscan
  mongo:
    image: mongo:6
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
volumes:
  mongo-data:
```

---

## Checklist for Production Readiness

- [ ] Database indexes created
- [ ] Rate limiting deployed
- [ ] Error handling & monitoring configured
- [ ] HTTPS enforced + SSL certs
- [ ] CORS restricted to production domain
- [ ] Environment variables secured (no hardcoded secrets)
- [ ] Load testing passed (target capacity)
- [ ] Backup & recovery tested
- [ ] Health check endpoints working
- [ ] Logging aggregation in place
- [ ] Alerting rules configured
- [ ] Security audit completed
- [ ] API documentation updated
- [ ] Runbooks written for common incidents
- [ ] Team trained on deployment process

---

## References

- MongoDB Scaling: https://docs.mongodb.com/manual/sharding/
- Redis Caching: https://redis.io/docs/
- Rate Limiting: https://express-rate-limit.github.io/
- AWS Auto Scaling: https://aws.amazon.com/autoscaling/
- Docker Compose: https://docs.docker.com/compose/
