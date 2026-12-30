"""Run inside the optional virtual environment. No port, keys or model."""
from fastapi import Depends, FastAPI, Request
from httpx import ASGITransport, AsyncClient
import asyncio
from pydantic import BaseModel, ConfigDict, Field


class RequestBody(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    text: str = Field(min_length=1, max_length=20)
    count: int = Field(ge=1, le=5)


def user() -> str:
    return "Lin"


app = FastAPI()


@app.middleware("http")
async def mark(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Lab"] = "observed"
    return response


@app.post("/notes")
async def preview(body: RequestBody, name: str = Depends(user)):
    return {"name": name, "preview": body.text * body.count}


async def check(client: AsyncClient, payload: dict, status: int, expected=None):
    response = await client.post("/notes", json=payload)
    assert response.status_code == status
    assert response.headers["x-lab"] == "observed"
    if expected is not None:
        assert response.json() == expected
    print(response.status_code, response.headers["x-lab"], expected or "rejected")


async def test():
    valid = {"text": "A", "count": 2}
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        await check(client, valid, 200, {"name": "Lin", "preview": "AA"})
        await check(client, {"text": "A", "count": "2"}, 422)
        await check(client, {"text": "A", "count": 0}, 422)
        app.dependency_overrides[user] = lambda: "Bo"
        await check(client, valid, 200, {"name": "Bo", "preview": "AA"})
if __name__ == "__main__":
    asyncio.run(test())
