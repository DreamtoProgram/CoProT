from fastapi import FastAPI
from Backend.routes.problems import router as problem_router
from Backend.routes.users import router as user_router
from fastapi.middleware.cors import CORSMiddleware
from Backend.config import CORS_ORIGINS

print("DEBUG CORS_ORIGINS:", repr(CORS_ORIGINS))

app = FastAPI(
    title = "CoProT",
    description = "Hey, Welcome to Coding Problem Tracker- Keep track on your solved coding problems."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get('/')
def homePage() -> dict:
    return {
        'message' : 'Welcome User, to your CoProT'
    }

@app.get('/health')
def health_check() -> dict:
    return {
        'status': 'ok'
    }

app.include_router(problem_router)
app.include_router(user_router)

