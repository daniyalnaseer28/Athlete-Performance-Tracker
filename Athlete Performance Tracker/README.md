# 🏋️ Athlete Performance Tracker API

A RESTful backend application built with **Node.js** and **Express.js** for tracking athlete workout sessions, performance statistics, and goals.

## 👥 Group Members

| Name | Registration No |
|------|----------------|
| M Daniyal Naseer | FA23-BSE-117 |
| Saif Ur Rehman | FA23-BSE-139 |

**Course:** Advanced Web Technologies  
**Submitted To:** Maam Sadia

---

## 🚀 Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MySQL
- **Authentication:** JWT (JSON Web Tokens)
- **Validation:** Joi
- **Password Hashing:** bcryptjs
- **Logging:** Morgan
- **Rate Limiting:** express-rate-limit

---

## 📁 Project Structure

```
athlete-tracker/
├── src/
│   ├── config/
│   │   └── db.js               # MySQL connection pool
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── users.controller.js
│   │   ├── workouts.controller.js
│   │   ├── exercises.controller.js
│   │   ├── stats.controller.js
│   │   ├── goals.controller.js
│   │   └── coach.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js   # JWT + role middleware
│   │   ├── validate.middleware.js # Joi schemas + validator
│   │   └── error.middleware.js  # Global error handler
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── users.routes.js
│   │   ├── workouts.routes.js
│   │   ├── exercises.routes.js
│   │   ├── stats.routes.js
│   │   ├── goals.routes.js
│   │   └── coach.routes.js
│   └── app.js                  # Entry point
├── schema.sql                  # Database schema + seed data
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Setup & Installation

### 1. Clone the repository
```bash
git clone https://github.com/daniyalnaseer28/Athlete-Performance-Tracker.git
cd athlete-performance-tracker
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
```bash
cp .env.example .env
```
Edit `.env` with your database credentials:
```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=athlete_tracker
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=24h
NODE_ENV=development
```

### 4. Set up the database
```bash
mysql -u root -p < schema.sql
```

### 5. Run the server
```bash
# Development
npm run dev

# Production
npm start
```

---

## 📡 API Endpoints

### Auth `/api/auth`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/register` | Register new user | No |
| POST | `/login` | Login and get JWT | No |
| POST | `/logout` | Logout (invalidate token) | Yes |

### Users `/api/users`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/:id` | Get user profile | Yes |
| PUT | `/:id` | Update profile | Yes |
| DELETE | `/:id` | Delete account | Yes |

### Workouts `/api/workouts`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/` | Create workout session | Yes |
| GET | `/` | List all workouts (paginated) | Yes |
| GET | `/:id` | Get workout details | Yes |
| PUT | `/:id` | Update workout | Yes |
| DELETE | `/:id` | Delete workout | Yes |
| POST | `/:workoutId/exercises` | Log exercise in workout | Yes |

### Exercises `/api/exercises`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | Get exercise library | No |

### Stats `/api/stats`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/:athleteId/summary` | Performance summary | Yes |
| GET | `/:athleteId/progress/:exerciseId` | Exercise progress (90 days) | Yes |

### Goals `/api/goals`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/` | Create a goal | Yes |
| GET | `/` | List goals with progress | Yes |
| PATCH | `/:id/achieve` | Mark goal as achieved | Yes |

### Coach `/api/coach`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/assign` | Assign athlete to coach | Coach |
| GET | `/athletes` | List assigned athletes | Coach |
| DELETE | `/athletes/:athleteId` | Unassign athlete | Coach |

---

## 🔐 Authentication

All protected routes require a Bearer token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## ⚠️ Error Response Format

All errors follow a consistent envelope:
```json
{
  "status": "error",
  "code": 400,
  "message": "Human-readable description",
  "details": { "field": "error detail" }
}
```

---

## 👨‍💻 Work Division

| Module | Developer |
|--------|-----------|
| Auth, Users, Middleware | M Daniyal Naseer (FA23-BSE-117) |
| Workouts, Exercises, Stats, Goals, Coach | Saif Ur Rehman (FA23-BSE-139) |
