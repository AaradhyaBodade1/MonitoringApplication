# 🚀 ArkaOps - Unified Observability Platform

A comprehensive observability platform for monitoring metrics and logs from Docker containers, system services, and remote Prometheus sources in real-time.

## ✨ Features

- 🔐 **Secure Authentication** - NextAuth.js with credential provider and role-based access
- 🧭 **Dual Dashboards** - Separate Logging and Monitoring views for better observability
- 📈 **Metrics Monitoring** - CPU, memory, uptime, container and service health metrics
- 🐳 **Docker Logs** - Real-time logs from running containers with live streaming
- 📊 **System Logs** - Linux journalctl and kernel logs with advanced filtering
- 🔍 **Advanced Search** - Regex pattern support and multi-level filtering
- ⚡ **Live Streaming** - EventSource-based real-time log updates
- 🎯 **Role-Based Access** - Admin and User roles with appropriate permissions
- 📱 **Responsive UI** - Grafana-style dark theme with Tailwind CSS
- 📥 **Export Logs** - Download filtered logs as plain text
- 🌐 **Remote Sources** - Support for external Prometheus metrics and log sources
- 📊 **Kubernetes Monitoring** - Detailed cluster metrics (nodes, pods, namespaces, PVCs)
- 🏗️ **Infrastructure Overview** - Comprehensive server and cluster health monitoring

## 📍 Dashboards

- `/dashboard` — Logging Dashboard for live logs, filtering, and search
- `/admin` — Admin Panel for system configuration
- `/auth/signin` — Secure login page with role-based delegation
- `/monitoring` — Monitoring Dashboard for server metrics and Kubernetes cluster overview

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide React Icons
- **Backend**: Next.js 14 (Pages Router), Node.js, Express-style API routes
- **Authentication**: NextAuth.js 4 with JWT sessions and credential provider
- **Database**: PostgreSQL (optional, for data persistence)
- **Security**: bcryptjs for password hashing
- **Real-time**: Server-Sent Events (SSE) for live streaming
- **Containerization**: Docker & Docker Compose
- **External APIs**: Prometheus API integration
- **Date/Time**: date-fns for date manipulation
- **Reverse Proxy**: Nginx (optional)

## 📋 Prerequisites

- **Node.js**: 18.x or higher
- **npm** or **yarn**: For dependency management
- **Docker**: (Optional) For container log collection and easy deployment
- **Docker Compose**: (Optional) For multi-container orchestration
- **Linux with systemd**: (Optional) For system log collection via journalctl
- **Access to Prometheus**: (Optional) For remote metrics integration
- **PostgreSQL 15**: (Optional) For data persistence

## 🚀 Installation & Setup

### Option 1: Local Development Setup

#### 1. Clone or Navigate to Project
```bash
cd /home/unthinkbale-lap/Desktop/log-dashboard
```

#### 2. Install Dependencies
```bash
npm install
# or
yarn install
```

#### 3. Setup Environment Variables
```bash
# Copy the example configuration file
cp .env.example .env.local

# Edit .env.local with your settings:
nano .env.local  # or use your preferred editor
```

##### Required Environment Variables:
```env
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000              # Your app URL
NEXTAUTH_SECRET=your-random-secret-key          # Generate with: openssl rand -base64 32

# Admin Credentials
ADMIN_NAME=Admin User
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD_HASH=$2a$12$...                  # bcryptjs hash (default: "aaradhya@123")

# Optional User Credentials
USER_NAME=Regular User
USER_EMAIL=user@example.com
USER_PASSWORD_HASH=$2a$12$...
```

**To generate a bcryptjs hash:**
```bash
# Using Node.js
node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('your-password', 12))"
```

#### 4. Run Development Server
```bash
npm run dev
# or
yarn dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

#### 5. Production Build
```bash
npm run build
npm start
# or
yarn build
yarn start
```

---

### Option 2: Docker Setup

#### Using Docker Compose (Recommended)
```bash
# Start all services (Next.js, PostgreSQL, Nginx)
docker-compose up --build

# Run in background
docker-compose up -d --build

# View logs
docker-compose logs -f nextjs

# Stop services
docker-compose down
```

The application will be available at [http://localhost](http://localhost) (Nginx reverse proxy)

#### Using Docker Only
```bash
# Build the image
docker build -t arkaops:latest .

# Run the container
docker run -p 3000:3000 \
  -e NEXTAUTH_URL=http://localhost:3000 \
  -e NEXTAUTH_SECRET=your-secret-key \
  --name arkaops \
  arkaops:latest

# View logs
docker logs -f arkaops

# Stop container
docker stop arkaops
```

---

## 🔐 Default Test Credentials

| User | Email | Password | Role |
|------|-------|----------|------|
| Admin | admin@example.com | aaradhya@123 | admin |
| User | user@example.com | aaradhya@123 | user |

⚠️ **Important**: Change these credentials in production!

## 📖 Available Scripts

```bash
# Development
npm run dev      # Start development server on http://localhost:3000

# Production
npm run build    # Create optimized production build
npm start        # Start production server

# Linting
npm run lint     # Run ESLint checks and report issues
```

## 🏗️ Project Structure

```
arkaops/
├── pages/
│   ├── index.tsx              # Home page (redirects to signin)
│   ├── dashboard.tsx          # Logging dashboard with live log viewer
│   ├── monitoring.tsx         # Monitoring dashboard with metrics
│   ├── admin.tsx              # Admin panel for configuration
│   ├── auth/
│   │   └── signin.tsx         # Secure login page
│   ├── api/
│   │   ├── auth/
│   │   │   └── [...nextauth].ts     # NextAuth authentication routes
│   │   ├── logs/
│   │   │   ├── index.ts       # GET logs from sources
│   │   │   ├── sources.ts     # GET available log sources
│   │   │   └── stream.ts      # SSE stream endpoint for live logs
│   │   └── metrics.ts         # GET system and Prometheus metrics
│   └── _app.tsx               # Next.js App wrapper
├── components/
│   ├── LogViewer.tsx          # Main interactive log viewer component
│   ├── Navbar.tsx             # Navigation header with user info
│   └── Dashboard components
├── lib/
│   ├── auth.ts                # NextAuth configuration and JWT callbacks
│   └── logCollector.ts        # Log collection utilities
├── styles/
│   └── globals.css            # Global styles and Tailwind CSS imports
├── public/                    # Static assets (favicons, images, etc.)
├── docker-compose.yml         # Multi-container orchestration config
├── Dockerfile                 # Docker image definition
├── nginx.conf/                # Nginx reverse proxy configuration
├──.env.example               # Example environment variables
├── .gitignore                # Git ignore rules
├── next.config.js            # Next.js configuration
├── tailwind.config.js        # Tailwind CSS configuration
├── tsconfig.json             # TypeScript configuration
├── package.json              # Dependencies and scripts
└── README.md                 # This file
```

## 🔑 Authentication Flow

1. User visits the application → redirected to home page
2. Click "Sign In" or access protected route → redirected to `/auth/signin`
3. Enter email and password credentials
4. NextAuth validates credentials using bcryptjs password comparison
5. Successful authentication → JWT token created and stored in secure HTTP-only cookie
6. User redirected to `/dashboard` or requested page
7. Middleware validates JWT on each request
8. Session maintained across all pages until logout

### Security Features:
- **Password Hashing**: bcryptjs with salt rounds = 12
- **Secure Cookies**: HTTP-only, Secure flags set (in production with HTTPS)
- **JWT Tokens**: Signed with NEXTAUTH_SECRET
- **Role-Based Access**: Admin and User roles with different permissions

---

## 📊 Data Sources & Integrations

### Local System Metrics
- **CPU**: Cores, load average, usage percentage
- **Memory**: Total, used, free, available
- **Uptime**: System uptime in seconds
- **Platform**: OS info, architecture, hostname
- Collected via Node.js `os` module

### Docker Container Logs
- **Real-time Streaming**: EventSource-based SSE connections
- **Container Detection**: Automatic discovery of running containers
- **Log Filtering**: By container, severity level, and time range
- **Requires**: Docker daemon running and accessible
- Collected via Docker API or CLI

### System Logs (Linux/systemd)
- **Source**: journalctl system and kernel logs
- **Filtering**: By unit, priority level, and time range
- **Search**: Full-text and regex pattern matching
- **Requires**: Linux system with systemd/journalctl
- Collected via journalctl command execution

### Remote Prometheus Metrics
- **Connection**: HTTP/HTTPS to Prometheus endpoints
- **Kubernetes Metrics**:
  - Nodes: CPU cores, memory capacity, status, kubelet version, OS image
  - Pods: Status, namespace, node assignment, container count, restart count
  - Namespaces: Active status and timestamps
  - PVCs: Storage capacity, storage class, bound status
- **Query Language**: PromQL support
- **Configurable**: Add/remove Prometheus sources via admin panel

---

## 🔍 Search & Filter Features

### Log Filtering Options
- **Severity Level**: INFO, WARN, ERROR, DEBUG filter buttons
- **Text Search**: Full-text search across message and source fields
- **Regex Search**: Use `/pattern/` syntax for regex pattern matching
- **Source Filter**: Select specific containers or log sources
- **Time Range**: Filter logs by time periods (last hour, day, etc.)
- **Auto-scroll**: Automatic scrolling to latest logs option
- **Pagination**: Scroll or load more logs dynamically

### Search Examples
```
# Text search
error database connection

# Regex search
/Database|Connection failed/i

# Combined
source:nginx level:error
```

---

## 📊 Monitoring Dashboard Features

### System Metrics Display
- Real-time CPU usage and core count
- Memory utilization (used/free/total MB)
- Load average (1-minute, 5-minute, 15-minute)
- Server uptime (formatted as DD:HH:MM:SS)
- Platform and architecture information

### Kubernetes Cluster Monitoring
- **Nodes View**: CPU/memory capacity, status, kubelet version, OS image
- **Pods View**: Namespace, status, node assignment, restart count
- **Namespaces**: Active count and creation timestamps
- **Persistent Volumes**: Capacity, storage class, bound status
- **Metrics Update**: Auto-refresh at configurable intervals

### Health Indicators
- Container health status
- Service running status
- Application stability metrics
- Last metrics update timestamp
- System availability indicators

---

## 📥 Export & Download

- **Download Button**: Located in the log viewer toolbar
- **Format**: Plain text file with structured log entries
- **Filename**: `logs-YYYY-MM-DD.log`
- **Contents**: Timestamp, severity level, source, and full message
- **Applied Filters**: All active filters are included in export
- **Size**: Handles large log exports efficiently

### Downloaded Format Example:
```
[2024-04-17 10:35:42] ERROR | docker:nginx | Connection timeout on 192.168.1.100
[2024-04-17 10:35:43] WARN  | system:kernel | Memory pressure threshold: 85%
[2024-04-17 10:35:44] INFO  | docker:postgres | Backup completed successfully
```

---

## 🛠️ API Documentation

### Authentication Endpoints
- **POST** `/api/auth/signin` - Login with credentials
- **POST** `/api/auth/signout` - Logout user
- **GET** `/api/auth/session` - Get current session

### Log Endpoints
- **GET** `/api/logs/index` - Get paginated logs with filters
- **GET** `/api/logs/sources` - Get available log sources (containers, journalctl)
- **GET** `/api/logs/stream` - SSE endpoint for live log streaming

### Metrics Endpoints
- **GET** `/api/metrics` - Get system metrics and Kubernetes cluster data

---

## 🐳 Docker Configuration

### docker-compose.yml Services

#### nextjs Service
- **Image**: Built from local Dockerfile
- **Port**: 3000:3000
- **Environment**: Inherits from .env.local
- **Dependencies**: Requires PostgreSQL to start

#### nginx Service
- **Image**: nginx:latest
- **Port**: 80:80
- **Config**: Mounts ./nginx.conf
- **Purpose**: Reverse proxy for Next.js application

#### postgres Service
- **Image**: postgres:15
- **Port**: 5432:5432
- **Default Credentials**: admin/admin
- **Database**: mydb
- **Persistence**: pgdata named volume

### Starting Services

```bash
# Start all services
docker-compose up --build

# Run in background
docker-compose up -d --build

# View live logs
docker-compose logs -f

# Stop services
docker-compose down

# Remove volumes (WARNING: deletes data)
docker-compose down -v
```

---

## 🚀 Deployment Guide

### Environment Setup for Production

```bash
# Generate secure NEXTAUTH_SECRET
openssl rand -base64 32

# Update .env.local with production values
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=<generated-secret>
NODE_ENV=production
```

### Deploying with Docker Compose

```bash
# Build optimized image
docker-compose build --no-cache

# Start services with auto-restart
docker-compose up -d

# View logs
docker-compose logs -f nextjs
```

### Deploying to Cloud Platforms

#### Vercel (Recommended for Next.js)
1. Push code to GitHub
2. Connect repository to Vercel
3. Set environment variables in Vercel dashboard
4. Deploy with `vercel` command

#### AWS EC2
1. Launch Ubuntu instance
2. Install Docker and Docker Compose
3. Clone repository
4. Configure environment
5. Run `docker-compose up -d`
6. Use security groups to manage access

#### DigitalOcean App Platform
1. Connect GitHub repository
2. Select Next.js as buildpack
3. Set environment variables
4. Deploy

---

## 📋 Environment Variables Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXTAUTH_URL` | `http://localhost:3000` | Application URL for authentication callbacks |
| `NEXTAUTH_SECRET` | *required* | Secret key for JWT signing (generate with: openssl rand -base64 32) |
| `ADMIN_NAME` | `Admin User` | Default admin username |
| `ADMIN_EMAIL` | `admin@example.com` | Default admin email |
| `ADMIN_PASSWORD_HASH` | *provided* | bcryptjs hash for admin password |
| `USER_NAME` | `Regular User` | Default user username |
| `USER_EMAIL` | `user@example.com` | Optional user email |
| `USER_PASSWORD_HASH` | *provided* | Optional user password hash |
| `NODE_ENV` | `development` | Environment mode (development\|production) |
| `PORT` | `3000` | Application port |

---

## 🐛 Troubleshooting

### Application won't start
```bash
# Clear Next.js cache and reinstall
rm -rf .next node_modules
npm install
npm run dev
```

### Docker container won't start
```bash
# Check logs for errors
docker-compose logs nextjs

# Rebuild image
docker-compose build --no-cache
docker-compose up --force-recreate
```

### Permission denied: journalctl/Docker
```bash
# Add current user to docker group (Linux)
sudo usermod -aG docker $USER
newgrp docker

# For journalctl, run as root or add to systemd-journal group
sudo usermod -aG systemd-journal $USER
```

### Logs not appearing
1. Verify log sources are running (`docker ps`, `journalctl`)
2. Check API responses: `curl http://localhost:3000/api/logs/sources`
3. Check browser console for errors
4. Verify in .env.local that log sources are enabled

### Performance issues with large log volumes
- Implement log retention policies
- Use pagination/lazy loading for logs
- Consider log aggregation services (ELK, Loki)
- Optimize database indexes for PostgreSQL

### Session/Authentication issues
- Clear browser cookies and localStorage
- Verify NEXTAUTH_SECRET is set and consistent
- Check NEXTAUTH_URL matches your deployment URL
- Review browser console for auth errors

---

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/your-feature`
3. **Make changes** with clear commit messages
4. **Test thoroughly** before submitting
5. **Submit a pull request** with description

### Code Standards
- Follow ESLint configuration
- Use TypeScript for type safety
- Write clear, documented code
- Test new features
- Update README for new features

---

## 📝 License

This project is open source and available under the MIT License. See LICENSE file for details.

---

## 👥 Support & Documentation

- **Issues**: Report bugs on GitHub Issues
- **Discussions**: Ask questions in Discussions
- **Documentation**: Check comments in source code
- **Examples**: See components/ and pages/ folders

---

## 🎯 Future Enhancements

- [ ] Database persistence for historical logs
- [ ] User-defined log retention policies
- [ ] Advanced alerting system
- [ ] Webhook integrations
- [ ] Mobile app support
- [ ] Log parsing and automatic field extraction
- [ ] Custom dashboards and widgets
- [ ] LDAP/OAuth authentication providers
- [ ] Performance metrics dashboard
- [ ] Cost analysis and optimization reports

---

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [NextAuth.js Documentation](https://next-auth.js.org/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Docker Documentation](https://docs.docker.com/)
- [Prometheus Documentation](https://prometheus.io/docs/)

---

**Last Updated**: April 17, 2024  
**Version**: 0.1.0  
**Status**: Active Development

## 🔐 Security Notes

### Password Security
- All passwords are bcrypt-hashed with cost factor 12
- Never store plaintext passwords
- Hash cost factor provides strong security

### Session Security
- JWT-based sessions (stateless, scalable)
- HTTP-only cookies (CSRF protection)
- Automatic session expiration
- Secure token storage

### API Security
- All endpoints require authentication
- Role-based access control
- Proper HTTP status codes (401, 403, 405)
- Input validation and sanitization

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Dev server will try ports 3000, 3001, 3002, etc.
# Or specify a port:
PORT=3001 npm run dev
```

### Docker Logs Not Showing
```bash
# Ensure Docker daemon is running
docker ps

# Check user permissions
groups $USER | grep docker

# May need to restart shell or use sudo
```

### System Logs Not Showing
```bash
# Verify journalctl is available
journalctl --version

# Check log access permissions
journalctl -n 10
```

### Authentication Fails
```bash
# Verify .env.local exists and has NEXTAUTH_SECRET
cat .env.local

# Check password hash is valid
# Default hash is for "aaradhya@123"
```

### Remote Prometheus Connection Issues
```bash
# Test direct API access
curl "https://your-prometheus-url/api/v1/query?query=up"

# Check for authentication requirements
# Some Prometheus instances require API keys or tokens
```

## 🚀 Deploy to Production

### Environment Setup
```bash
# Generate a strong NEXTAUTH_SECRET
openssl rand -base64 32

# Update .env or environment variables with:
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=<your-generated-secret>
```

### Build
```bash
npm run build
```

### Run
```bash
npm start
```

### Docker Deployment
```bash
# Build Docker image
docker build -t arkaops .

# Run container
docker run -p 3000:3000 arkaops
```

## 🧪 Testing & Quality Assurance

### Build Testing
- Production build completes without errors
- All TypeScript types validated
- Bundle size optimized
- Static pages generated successfully

### Runtime Testing
- Authentication flow works correctly
- All pages load and render properly
- API endpoints respond with correct status codes
- Live streaming functionality operational
- Search and filter features functional

### Security Testing
- Password hashing verified
- Session management secure
- API endpoints protected
- Role-based access enforced

## 📚 Bug Fixes & Improvements

### Critical Issues Resolved
1. **Router Import Inconsistencies** - Fixed Next.js Pages Router vs App Router conflicts
2. **Invalid 'use client' Directives** - Removed inappropriate directives for Pages Router
3. **journalctl Arguments** - Fixed command-line arguments for system log collection
4. **Password Handling** - Standardized bcrypt hashing and secure validation
5. **Loading States** - Added proper loading indicators for better UX

### Code Quality
- Zero TypeScript compilation errors
- ESLint clean (no warnings or errors)
- Proper error handling throughout
- Comprehensive type definitions

## 🎯 Use Cases

### For DevOps Teams
- Monitor application logs across containers
- Track system performance metrics
- Debug issues with real-time log streaming
- Export logs for analysis and compliance

### For Kubernetes Administrators
- View detailed cluster node information
- Monitor pod health and status
- Track namespace and PVC usage
- Connect to remote Prometheus instances

### For System Administrators
- Monitor server resources (CPU, memory)
- Track system service status
- Collect and analyze system logs
- Set up automated monitoring dashboards

## 📞 Support & Contributing

### Getting Help
- Check the troubleshooting section above
- Verify environment configuration
- Test with default credentials
- Check Docker and systemd availability

### Development
- Follow the existing code patterns
- Maintain TypeScript type safety
- Add proper error handling
- Update documentation for new features

## 📄 License

This project is part of the ArkaOps observability platform.

---

**ArkaOps** - Making observability simple and powerful.

### 3. Setup Environment Variables
```bash
# Copy the example file
cp .env.example .env.local

# Edit .env.local and set:
# - NEXTAUTH_SECRET (change to a random string for production)
# - NEXTAUTH_URL (set to your app URL)
# - Credentials (admin/user emails and password hashes)
```

### 4. Run Development Server
```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔐 Default Test Credentials

| User | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | aaradhya@123 |
| User | user@example.com | aaradhya@123 |

## 📖 Available Scripts

```bash
# Development
npm run dev      # Start development server

# Production
npm run build    # Create optimized production build
npm start        # Start production server

# Development
npm run lint     # Run ESLint checks
```

## 🏗️ Project Structure

```
log-dashboard/
├── pages/
│   ├── index.tsx          # Home page (redirects to signin)
│   ├── dashboard.tsx      # Main log viewer page
│   ├── admin.tsx          # Admin panel
│   ├── auth/
│   │   └── signin.tsx     # Sign in page
│   ├── api/
│   │   ├── auth/
│   │   │   └── [...nextauth].ts
│   │   └── logs/
│   │       ├── index.ts   # Get logs
│   │       ├── sources.ts # Get available log sources
│   │       └── stream.ts  # Stream logs (SSE)
│   └── _app.tsx           # App wrapper
├── components/
│   ├── LogViewer.tsx      # Main log viewer component
│   └── Navbar.tsx         # Navigation bar
├── lib/
│   ├── auth.ts            # Authentication config
│   └── logCollector.ts    # Log collection functions
├── styles/
│   └── globals.css        # Global styles
├── public/                # Static assets
└── package.json
```

## 🔑 Authentication Flow

1. User visits the application
2. Redirected to `/auth/signin`
3. Enter credentials (email + password)
4. NextAuth validates password using bcryptjs
5. JWT token created and stored in secure HTTP-only cookie
6. Redirect to `/dashboard`
7. Session maintained across pages

## 📊 Log Sources

### Docker Logs
- Requires Docker daemon running
- Shows logs from all running containers
- Live streaming support
- Container filtering available

### System Logs
- Uses Linux journalctl
- Shows system and kernel messages
- Optional search by keyword
- Requires systemd/journalctl

## 🔍 Search & Filter Features

- **Level Filter**: INFO, WARN, ERROR, DEBUG
- **Search**: Full-text search across message and source
- **Regex Search**: Use `/pattern/` for regex searching
- **Source Filter**: Select specific containers or system logs
- **Auto-scroll**: Automatically scroll to latest logs

## 📥 Export Logs

- Click the **Download** button to export filtered logs
- Format: Plain text with timestamp, level, source, and message
- Filename: `logs-YYYY-MM-DD.log`

## 🔐 Security Notes

### Password Security
- All passwords are bcrypt-hashed
- Never store plaintext passwords
- Hash cost factor: 12 (secure)

### Session Security
- JWT-based sessions (stateless)
- HTTP-only cookies (CSRF protection)
- Automatic session expiration

### API Security
- All endpoints require authentication
- Role-based access control
- Proper HTTP status codes (401, 403, 405)

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Dev server will try ports 3000, 3001, 3002, etc.
# Or specify a port:
PORT=3001 npm run dev
```

### Docker Logs Not Showing
```bash
# Ensure Docker daemon is running
docker ps

# Check user permissions
groups $USER | grep docker

# May need to restart shell or use sudo
```

### System Logs Not Showing
```bash
# Verify journalctl is available
journalctl --version

# Check log access
journalctl -n 10
```

### Authentication Fails
```bash
# Verify .env.local exists and has NEXTAUTH_SECRET
cat .env.local

# Check password hash is valid
# Default hash is for "aaradhya@123"
```

## 📚 Documentation Files

- **IMPLEMENTATION_SUMMARY.md** - Complete implementation details
- **BUGFIX_SUMMARY.md** - All bugs fixed and how
- **TEST_REPORT.md** - Comprehensive testing results
- **.env.example** - Environment variable template

## 🚀 Deploy to Production

### Environment Setup
```bash
# Generate a strong NEXTAUTH_SECRET
openssl rand -base64 32

# Update .env or environment variables with:
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=<your-generated-secret>
```

### Build
```bash
npm run build
```

### Run
```bash
npm start
```

### Docker Deployment
```bash
# Build Docker image
docker build -t log-dashboard .

# Run container
docker run -p 3000:3000 log-dashboard
```

## 📞 Support & Issues

- Check documentation files in project root
- Review TEST_REPORT.md for known issues
- All code is fully typed with TypeScript

## 📄 License

Private project - © 2026

---

## ✅ Last Updated

April 15, 2026 - All bugs fixed, fully tested, production ready.
# MonitoringApplication
