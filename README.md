# ⚡ EV Charging Station Management

A full-stack application for managing EV charging stations, built with **Node.js + Express + MongoDB Atlas** (backend) and **Vue.js 3 + Vite** (frontend).

---

## 🗂️ Project Structure

```
Assignment/
├── backend/        # Node.js + Express REST API
└── frontend/       # Vue 3 + Vite SPA
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- MongoDB Atlas account

---

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file (copy from `.env.example`):

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/ev_charging?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_key
JWT_EXPIRE=7d
NODE_ENV=development
```

> ⚠️ **Important**: Replace `MONGODB_URI` with your actual MongoDB Atlas connection string.  
> In Atlas → Connect → Drivers → Copy the connection string.

Start the backend:
```bash
npm run dev       # Development (with nodemon)
npm start         # Production
```

API runs at: `http://localhost:5000`  
Swagger Docs: `http://localhost:5000/api-docs`

---

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file:
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:
```bash
npm run dev
```

App runs at: `http://localhost:5173`

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login & get JWT | No |
| GET | `/api/auth/me` | Get current user | Yes |

### Charging Stations
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/stations` | List all stations (filterable) | Yes |
| GET | `/api/stations/:id` | Get single station | Yes |
| POST | `/api/stations` | Create station | Yes |
| PUT | `/api/stations/:id` | Update station | Yes |
| DELETE | `/api/stations/:id` | Delete station | Yes |

### Query Filters (GET /api/stations)
| Param | Example | Description |
|-------|---------|-------------|
| `status` | `Active` | Filter by status |
| `connectorType` | `CCS` | Filter by connector |
| `minPower` | `50` | Minimum power (kW) |
| `maxPower` | `150` | Maximum power (kW) |
| `search` | `downtown` | Search by name/address |

---

## 🏗️ Charging Station Schema

| Field | Type | Values |
|-------|------|--------|
| `name` | String | Any |
| `location.latitude` | Number | -90 to 90 |
| `location.longitude` | Number | -180 to 180 |
| `location.address` | String | Optional |
| `status` | String | `Active`, `Inactive` |
| `powerOutput` | Number | kW value |
| `connectorType` | String | `Type 1`, `Type 2`, `CCS`, `CHAdeMO`, `GB/T`, `Tesla` |

---

## 🌐 Deployment

### Backend → Render

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo → select `/backend`
4. Set build command: `npm install`
5. Set start command: `npm start`
6. Add environment variables (PORT, MONGODB_URI, JWT_SECRET, JWT_EXPIRE)

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → New Project
2. Connect your GitHub repo → select `/frontend`
3. Framework: **Vite**
4. Add environment variable: `VITE_API_URL=https://your-backend.render.com/api`
5. Deploy!

---

## 🔐 Authentication Flow

1. Register → `POST /api/auth/register` → get JWT token
2. Login → `POST /api/auth/login` → get JWT token
3. Include token in all protected requests:  
   `Authorization: Bearer <token>`

---

## 🧰 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas (Mongoose) |
| Auth | JWT + bcryptjs |
| API Docs | Swagger (OpenAPI 3.0) |
| Frontend | Vue 3, Vite |
| State | Pinia |
| Routing | Vue Router 4 |
| HTTP | Axios |
| Maps | Leaflet.js + OpenStreetMap |

---

## 📄 Postman Collection

Import the Swagger spec from `/api-docs` into Postman:  
`http://localhost:5000/api-docs` → Export → OpenAPI JSON
