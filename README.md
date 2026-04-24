# CyberIntel — Cybersecurity Incident Intelligence Platform

> **CSIT701 Advanced Database Systems — Assessment Two 2026**
> **Student:** Matheo Chauke
> **Student Number:** 202110416
> **Lecturer:** Taurai Hungwe
> **Institution:** Sefako Makgatho Health Sciences University — Department of Computer Science & Information Systems

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture](#architecture)
4. [Repository Structure](#repository-structure)
5. [Prerequisites](#prerequisites)
6. [Getting Started](#getting-started)
   - [Database Setup](#1-database-setup)
   - [Backend Setup](#2-backend-setup-spring-boot)
   - [Frontend Setup](#3-frontend-setup-angular)
   - [AI Service Setup](#4-ai-service-setup-python--pytorch)
7. [Running the Application](#running-the-application)
8. [Features](#features)
9. [API Endpoints](#api-endpoints)
10. [AI Predictions](#ai-predictions)
11. [Environment Configuration](#environment-configuration)

---

## Project Overview

CyberIntel is a full-stack cybersecurity incident management platform that allows security analysts and administrators to record, track, and analyse cybersecurity incidents. The platform integrates a PyTorch-powered AI model that analyses historical incident data and generates predictive analytics on the likelihood of future incident outcomes by type.

The system supports role-based access (ADMIN and ANALYST), JWT-based authentication, full CRUD operations on incidents, real-time dashboard statistics, and AI-driven threat prediction visualisations.

---

## Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | Angular | 19+ |
| Backend | Spring Boot (Java) | 4.0.5 |
| Database | MySQL | 8.0 |
| ORM | Hibernate (via Spring Data JPA) | 7.x |
| Authentication | JWT (JSON Web Tokens) | — |
| AI / ML | Python + PyTorch + Flask | 3.x |
| Styling | Tailwind CSS | 3.x |
| Charts | Chart.js | Auto |

---

## Architecture

The application runs as three independent services communicating over HTTP:

```
┌─────────────────────────────────────────────────────┐
│                    Angular Frontend                  │
│                  http://localhost:4200               │
│                                                     │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────┐  │
│  │  Login Page │  │  Dashboard   │  │ Incidents │  │
│  └─────────────┘  └──────────────┘  └───────────┘  │
└────────────┬─────────────────┬───────────────────────┘
             │ HTTP + JWT       │ HTTP
             ▼                 ▼
┌────────────────────┐   ┌─────────────────────┐
│  Spring Boot API   │   │  Python Flask API   │
│ http://localhost   │   │ http://localhost     │
│      :8080         │   │      :5000          │
│                    │   │                     │
│  /auth/login       │   │  /predict           │
│  /auth/register    │   │  (PyTorch model)    │
│  /incidents        │   └──────────┬──────────┘
└────────┬───────────┘              │
         │ JPA / Hibernate          │ mysql-connector
         ▼                         ▼
┌─────────────────────────────────────────────────────┐
│                  MySQL Database                      │
│                   cyberIntel                        │
│                                                     │
│   ┌──────────────┐        ┌─────────────────────┐  │
│   │    users     │        │      incidents      │  │
│   └──────────────┘        └─────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## Repository Structure

```
cyber-intelligence-ui/
│
├── backend/                          # Spring Boot (Java)
│   ├── src/main/java/com/cyberIntel/backend/
│   │   ├── BackendApplication.java
│   │   ├── config/
│   │   │   └── SecurityConfig.java
│   │   ├── controller/
│   │   │   ├── AuthController.java
│   │   │   └── IncidentController.java
│   │   ├── entity/
│   │   │   ├── User.java
│   │   │   └── Incident.java
│   │   ├── repository/
│   │   │   ├── UserRepository.java
│   │   │   └── IncidentRepository.java
│   │   ├── service/
│   │   │   ├── AuthService.java
│   │   │   └── IncidentService.java
│   │   └── security/
│   │       ├── JwtUtil.java
│   │       └── JwtFilter.java
│   ├── src/main/resources/
│   │   └── application.properties
│   └── pom.xml
│
├── ai-service/                       # Python AI (PyTorch + Flask)
│   ├── predict.py
│   ├── requirements.txt
│   └── venv/
│
└── src/                              # Angular Frontend
    ├── app/
    │   ├── app.ts
    │   ├── app.config.ts
    │   ├── app.routes.ts
    │   ├── guards/
    │   │   └── auth-guard.ts
    │   ├── interceptors/
    │   │   └── auth-interceptor.ts
    │   ├── services/
    │   │   ├── auth.ts
    │   │   ├── incident.service.ts
    │   │   └── ai.service.ts
    │   ├── pages/
    │   │   ├── login/
    │   │   ├── dashboard/
    │   │   └── incidents/
    │   └── layout/
    │       └── main-layout/
    ├── environments/
    │   └── environment.ts
    └── main.ts
```

---

## Prerequisites

Make sure the following are installed on your machine before running the project:

| Tool | Version | Download |
|---|---|---|
| Java JDK | 25 | https://jdk.java.net |
| Maven | 3.9+ | https://maven.apache.org |
| Node.js | 18+ | https://nodejs.org |
| Angular CLI | 19+ | `npm install -g @angular/cli` |
| MySQL Server | 8.0 | https://dev.mysql.com |
| Python | 3.10+ | https://python.org |

---

## Getting Started

### 1. Database Setup

Open MySQL Workbench or your MySQL client and run:

```sql
CREATE DATABASE cyberIntel;
```

The `users` and `incidents` tables are created automatically by Hibernate when the backend starts (`spring.jpa.hibernate.ddl-auto=update`).

After the backend has started for the first time, insert your first admin user. Generate a BCrypt hash for your password at https://bcrypt-generator.com (use 10 rounds), then run:

```sql
USE cyberIntel;

INSERT INTO users (username, email, password, role)
VALUES (
  'your_username',
  'your_email@example.com',
  '$2a$10$your_bcrypt_hash_here',
  'ADMIN'
);
```

---

### 2. Backend Setup (Spring Boot)

Navigate to the backend directory:

```bash
cd backend
```

Open `src/main/resources/application.properties` and update your database credentials:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/cyberIntel?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=your_mysql_password

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect
spring.jpa.open-in-view=false
```

Run the backend:

```bash
mvn spring-boot:run
```

The API will be available at `http://localhost:8080`.

---

### 3. Frontend Setup (Angular)

From the root of the project:

```bash
npm install
```

Open `src/environments/environment.ts` and confirm the API URL:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080'
};
```

Start the development server:

```bash
ng serve
```

The frontend will be available at `http://localhost:4200`.

---

### 4. AI Service Setup (Python + PyTorch)

Navigate to the AI service directory:

```bash
cd ai-service
```

Activate the virtual environment:

```bash
# Windows
venv\Scripts\activate

# Mac / Linux
source venv/bin/activate
```

If the venv does not exist yet, create and install dependencies:

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Open `predict.py` and update the MySQL credentials:

```python
conn = mysql.connector.connect(
    host='localhost',
    database='cyberIntel',
    user='root',
    password='your_mysql_password'   # ← update this
)
```

Start the AI service:

```bash
python predict.py
```

The AI API will be available at `http://localhost:5000`.

---

## Running the Application

You need all three services running simultaneously in separate terminals:

| Terminal | Command | URL |
|---|---|---|
| 1 — Backend | `cd backend && mvn spring-boot:run` | http://localhost:8080 |
| 2 — Frontend | `ng serve` | http://localhost:4200 |
| 3 — AI Service | `cd ai-service && python predict.py` | http://localhost:5000 |

Once all three are running, open `http://localhost:4200` in your browser and log in.

---

## Features

### Authentication
- JWT-based login and registration
- Tokens stored in `localStorage` and attached to every request via an Angular HTTP interceptor
- Route guards protect all pages — unauthenticated users are redirected to login
- Proper error messages for wrong credentials

### Dashboard
- Live stat cards showing total, open, resolved, and pending incident counts
- Status distribution pie chart (Chart.js)
- Incident types bar chart (Chart.js)
- AI threat prediction panel powered by the PyTorch microservice
- Loading states and empty state handling

### Incidents Management
- Full CRUD — create, read, update, delete incidents
- Type dropdown locked to known threat categories (Phishing, Malware, DDoS, Ransomware, Scamming, Other)
- Status badges with colour coding (Open = red, Pending = yellow, Resolved = green)
- Success and error toast notifications
- Empty state when no incidents exist

### Role-Based Access
- Users are assigned either `ADMIN` or `ANALYST` roles stored in the database
- JWT carries the role for backend-level authorisation

### AI Predictions
- PyTorch neural network trained on live incident data from MySQL
- Predicts the most likely outcome status for each incident type
- Displays probability bars for Open, Pending, and Resolved per type
- Automatically retrains on each request using the latest data

---

## API Endpoints

### Auth Endpoints (Public)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login and receive JWT token |

**Login request body:**
```json
{
  "username": "your_username",
  "password": "your_password"
}
```

**Login response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9..."
}
```

### Incident Endpoints (Protected — requires Bearer token)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/incidents` | Get all incidents |
| POST | `/incidents` | Create a new incident |
| PUT | `/incidents/{id}` | Update an incident by ID |
| DELETE | `/incidents/{id}` | Delete an incident by ID |

**Incident request body:**
```json
{
  "type": "Phishing",
  "description": "Suspicious email detected",
  "status": "Open"
}
```

### AI Endpoint (Public)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/predict` | Get PyTorch predictions for all incident types |

---

## AI Predictions

The AI service is a Flask REST API that runs a PyTorch neural network. On each request it:

1. Connects to MySQL and fetches all incidents
2. Encodes incident types and statuses as numeric features
3. Trains a two-layer fully connected neural network (200 epochs)
4. Runs inference for each incident type
5. Returns probability scores for Open, Pending, and Resolved outcomes

The model requires a minimum of 3 incidents in the database to produce predictions. The more varied and extensive the incident history, the more meaningful the predictions become.

**Supported incident types and their encodings:**

| Type | Encoding |
|---|---|
| Phishing | 0 |
| Malware | 1 |
| DDoS | 2 |
| Ransomware | 3 |
| Other | 4 |
| Scamming | 5 |

---

## Environment Configuration

### Backend — `application.properties`

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/cyberIntel?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=your_password
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect
spring.jpa.open-in-view=false
```

### Frontend — `src/environments/environment.ts`

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080'
};
```

### AI Service — `ai-service/requirements.txt`

```
flask
flask-cors
torch
mysql-connector-python
numpy
```

---

*CyberIntel — Matheo Chauke (202110416) — CSIT701 Advanced Database Systems 2026*