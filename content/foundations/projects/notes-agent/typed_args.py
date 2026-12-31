"""Parse arguments and apply explicit constraints before choosing a tool."""
from pydantic import BaseModel, ConfigDict, Field, ValidationError


class Lookup(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)
    query: str = Field(min_length=1, max_length=20)
    limit: int = Field(ge=1, le=5)


for data in ['{"query":"西馆","limit":2}', '{"query":"西馆","limit":"2"}',
             '{"query":"西馆","limit":true}', '{"query":"西馆","limit":6}',
             '{"query":"西馆","limit":2,"role":"admin"}', '{"query":"  ","limit":1}', 'bad']:
    try:
        parsed = Lookup.model_validate_json(data)
        print("valid", parsed.model_dump())
    except ValidationError as error:
        print("invalid", error.errors()[0]["type"])
