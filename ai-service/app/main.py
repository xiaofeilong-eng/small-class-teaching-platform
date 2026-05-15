from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import report, recommend

app = FastAPI(title="AI Service - 智能分析微服务", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(report.router, prefix="/api/ai", tags=["AI Report"])
app.include_router(recommend.router, prefix="/api/ai", tags=["Recommend"])


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-service"}
