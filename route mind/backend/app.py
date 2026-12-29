"""
RouteMind AI — Python Google OR-Tools Optimization Microservice.
Provides production-ready TSP (Travelling Salesperson Problem) and
VRP (Vehicle Routing Problem) optimization using Google OR-Tools.
"""

import sys
import logging
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("routemind-solver")

app = FastAPI(
    title="RouteMind AI — OR-Tools Optimization Engine",
    description="Enterprise Routing & Workforce Optimization Service",
    version="1.0.0",
)

# Enable CORS for frontend interaction
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class StopPoint(BaseModel):
    id: Optional[str] = None
    lat: float
    lng: float
    name: Optional[str] = None
    priority: Optional[str] = "medium"
    demand: Optional[int] = 1


class TSPRequest(BaseModel):
    distances: List[List[float]] = Field(..., description="NxN distance matrix in kilometers or meters")
    durations: Optional[List[List[float]]] = Field(None, description="NxN duration matrix in seconds")
    depot_index: int = Field(0, description="Depot node index (usually 0)")
    time_limit_seconds: int = Field(5, description="Search time limit in seconds")


class VRPRequest(BaseModel):
    distances: List[List[float]]
    num_vehicles: int = Field(1, description="Number of drivers/vehicles available")
    depot_index: int = Field(0, description="Depot starting index")
    demands: Optional[List[int]] = None
    vehicle_capacities: Optional[List[int]] = None
    time_limit_seconds: int = Field(10, description="Search limit in seconds")


@app.get("/health")
def health():
    return {"status": "ok", "service": "routemind-ortools", "engine": "Google OR-Tools"}


@app.post("/api/optimize/tsp")
def solve_tsp(req: TSPRequest):
    """
    Solve Single-Driver Travelling Salesperson Problem (TSP) using Google OR-Tools.
    Returns optimal stop ordering, total distance, and duration.
    """
    n = len(req.distances)
    if n <= 1:
        return {
            "order": [0] if n == 1 else [],
            "total_distance": 0.0,
            "total_time": 0.0,
            "solver": "google-or-tools",
        }

    # Scale matrix to integers for OR-Tools routing solver
    SCALE = 1000
    int_matrix = [[int(val * SCALE) for val in row] for row in req.distances]

    manager = pywrapcp.RoutingIndexManager(n, 1, req.depot_index)
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return int_matrix[from_node][to_node]

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    search_parameters = pywrapcp.DefaultRoutingSearchParameters()
    search_parameters.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    )
    search_parameters.local_search_metaheuristic = (
        routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    )
    search_parameters.time_limit.seconds = req.time_limit_seconds

    solution = routing.SolveWithParameters(search_parameters)

    if not solution:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="OR-Tools could not find a feasible route solution.",
        )

    index = routing.Start(0)
    route_order = []
    total_dist = 0.0

    while not routing.IsEnd(index):
        node = manager.IndexToNode(index)
        route_order.append(node)
        prev_index = index
        index = solution.Value(routing.NextVar(index))
        total_dist += req.distances[manager.IndexToNode(prev_index)][manager.IndexToNode(index)]

    # Final return to depot
    depot_end = manager.IndexToNode(index)
    route_order.append(depot_end)

    total_time = 0.0
    if req.durations:
        for i in range(len(route_order) - 1):
            u, v = route_order[i], route_order[i + 1]
            total_time += req.durations[u][v]

    return {
        "order": route_order,
        "total_distance": round(total_dist, 2),
        "total_time": round(total_time, 2),
        "solver": "google-or-tools",
    }


@app.post("/api/optimize/vrp")
def solve_vrp(req: VRPRequest):
    """
    Solve Multi-Vehicle Routing Problem (VRP) with capacities and fleet balancing.
    """
    n = len(req.distances)
    if n == 0 or req.num_vehicles <= 0:
        return {"routes": [], "total_distance": 0.0, "solver": "google-or-tools-vrp"}

    SCALE = 1000
    int_matrix = [[int(val * SCALE) for val in row] for row in req.distances]

    manager = pywrapcp.RoutingIndexManager(n, req.num_vehicles, req.depot_index)
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return int_matrix[from_node][to_node]

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    # Capacity constraints if provided
    if req.demands and req.vehicle_capacities:
        def demand_callback(from_index):
            from_node = manager.IndexToNode(from_index)
            return req.demands[from_node]

        demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
        routing.AddDimensionWithVehicleCapacity(
            demand_callback_index,
            0,  # null capacity slack
            req.vehicle_capacities,  # vehicle maximum capacities
            True,  # start cumul to zero
            "Capacity",
        )

    search_parameters = pywrapcp.DefaultRoutingSearchParameters()
    search_parameters.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PARALLEL_CHEAPEST_INSERTION
    )
    search_parameters.local_search_metaheuristic = (
        routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    )
    search_parameters.time_limit.seconds = req.time_limit_seconds

    solution = routing.SolveWithParameters(search_parameters)

    if not solution:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="OR-Tools could not find a feasible VRP solution.",
        )

    routes = []
    total_dist = 0.0

    for vehicle_id in range(req.num_vehicles):
        index = routing.Start(vehicle_id)
        v_route = []
        v_dist = 0.0

        while not routing.IsEnd(index):
            node = manager.IndexToNode(index)
            v_route.append(node)
            prev_index = index
            index = solution.Value(routing.NextVar(index))
            v_dist += req.distances[manager.IndexToNode(prev_index)][manager.IndexToNode(index)]

        v_route.append(manager.IndexToNode(index))
        routes.append({
            "vehicle_id": vehicle_id,
            "order": v_route,
            "distance": round(v_dist, 2),
        })
        total_dist += v_dist

    return {
        "routes": routes,
        "total_distance": round(total_dist, 2),
        "solver": "google-or-tools-vrp",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000)
