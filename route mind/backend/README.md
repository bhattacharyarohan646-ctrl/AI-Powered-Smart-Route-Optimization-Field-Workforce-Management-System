# RouteMind AI — OR-Tools Optimization Microservice

High-performance Python microservice powered by **FastAPI** and **Google OR-Tools** for solving Travelling Salesperson Problems (TSP) and Capacitated Vehicle Routing Problems (CVRP).

## Quickstart

### 1. Local Setup
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
uvicorn app:app --reload --port 5000
```

### 2. Docker Setup
```bash
docker build -t routemind-backend .
docker run -p 5000:5000 routemind-backend
```

### 3. Endpoints
- `GET /health` — Service healthcheck
- `POST /api/optimize/tsp` — Single-driver TSP optimizer
- `POST /api/optimize/vrp` — Multi-vehicle fleet balancer
