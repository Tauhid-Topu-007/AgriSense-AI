from typing import Optional

from pydantic import BaseModel, Field


class CropRequest(BaseModel):
    N: float = Field(ge=0, le=500, description="Nitrogen")
    P: float = Field(ge=0, le=500, description="Phosphorus")
    K: float = Field(ge=0, le=500, description="Potassium")
    ph: float = Field(ge=0, le=14)
    temperature: float = Field(ge=-10, le=60, description="deg C")
    humidity: float = Field(ge=0, le=100, description="%")
    rainfall: float = Field(ge=0, le=10000, description="mm")
    moisture: Optional[float] = Field(default=None, ge=0, le=100)
    district: Optional[str] = None
    season: Optional[str] = None


class YieldRequest(BaseModel):
    crop: str = Field(min_length=1)
    district: Optional[str] = None
    division: Optional[str] = None
    season: Optional[str] = None
    year: int = Field(ge=1900, le=2100)
    area: Optional[float] = Field(default=None, gt=0, description="Cultivated area (same unit as training data)")
    rainfall: Optional[float] = Field(default=None, ge=0, le=10000)
    temperature: Optional[float] = Field(default=None, ge=-10, le=60)
    humidity: Optional[float] = Field(default=None, ge=0, le=100)
    prev_year_yield: Optional[float] = Field(default=None, ge=0, description="Yield of the previous year")


class FertilizerRequest(BaseModel):
    crop: str = Field(min_length=1)
    N: Optional[float] = Field(default=None, ge=0)
    P: Optional[float] = Field(default=None, ge=0)
    K: Optional[float] = Field(default=None, ge=0)
    ph: Optional[float] = Field(default=None, ge=0, le=14)
    soil_texture: Optional[str] = None
    growth_stage: Optional[str] = None
    moisture: Optional[float] = Field(default=None, ge=0, le=100)
