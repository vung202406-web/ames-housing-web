
import json
import sys
import time
import os
from pathlib import Path
from typing import Any

import psycopg
from dotenv import load_dotenv

import joblib
import cloudpickle
import numpy as np
import pandas as pd

from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware

from sklearn.base import BaseEstimator, TransformerMixin


# =========================================================
# 1. PATHS
# =========================================================

BASE_DIR = Path(__file__).resolve().parent

# Load environment variables from backend/.env
load_dotenv(BASE_DIR / ".env")

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL is not configured.")

MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "final_model.pkl"
SCHEMA_PATH = MODEL_DIR / "feature_schema.json"
INPUT_SCHEMA_PATH = MODEL_DIR / "input_schema.json"
QUICK_MODEL_PATH = MODEL_DIR / "quick_model.pkl"
QUICK_SCHEMA_PATH = MODEL_DIR / "quick_schema.json"
METADATA_PATH = MODEL_DIR / "model_metadata.json"
# =========================================================
# DATABASE
# =========================================================


# =========================================================
# DATABASE - NEON POSTGRESQL
# =========================================================

from psycopg.rows import dict_row


def get_db_connection():
    return psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row
    )


def init_database():
    with get_db_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS prediction_history (
                id BIGSERIAL PRIMARY KEY,
                created_at TIMESTAMP NOT NULL,
                mode TEXT NOT NULL,
                predicted_price_usd DOUBLE PRECISION NOT NULL,
                input_data JSONB NOT NULL
            )
        """)


init_database()


def save_prediction_history(payload, prediction, mode: str | None = None):
    resolved_mode = mode or payload.get(
        "_mode",
        "Quick" if len(payload) <= 15 else "Advanced"
    )
    if isinstance(resolved_mode, str):
        resolved_mode = (
            "Quick"
            if resolved_mode.strip().lower() == "quick"
            else "Advanced"
        )

    input_data = {
        key: value
        for key, value in payload.items()
        if key != "_mode"
    }

    with get_db_connection() as conn:
        conn.execute("""
            INSERT INTO prediction_history (
                created_at,
                mode,
                predicted_price_usd,
                input_data
            )
            VALUES (%s, %s, %s, %s::jsonb)
        """, (
            time.strftime("%Y-%m-%d %H:%M:%S"),
            resolved_mode,
            float(prediction),
            json.dumps(input_data, ensure_ascii=False)
        ))

# =========================================================
# 2. CUSTOM TRANSFORMER
# Required when loading the saved pipeline
# =========================================================

class Clipper(BaseEstimator, TransformerMixin):

    def __init__(self, method="winsor"):
        self.method = method

    def fit(self, X, y=None):
        X = pd.DataFrame(X)

        if self.method == "winsor":
            self.lo_ = X.quantile(0.02)
            self.hi_ = X.quantile(0.95)
        else:
            q1 = X.quantile(0.25)
            q3 = X.quantile(0.75)
            iqr = q3 - q1

            self.lo_ = q1 - 1.5 * iqr
            self.hi_ = q3 + 1.5 * iqr

        return self

    def transform(self, X):
        X_df = pd.DataFrame(X)
        result = X_df.clip(
            lower=self.lo_,
            upper=self.hi_,
            axis=1
        )
        return result.values


# Register custom transformer for loading the saved model
sys.modules["__main__"].Clipper = Clipper


def load_pipeline(path: Path):
    try:
        with open(path, "rb") as f:
            loaded = cloudpickle.load(f)
    except Exception:
        loaded = joblib.load(path)

    preprocessor = loaded.named_steps.get("pre")
    if preprocessor is not None and "num" in preprocessor.named_transformers_:
        num_pipe = preprocessor.named_transformers_["num"]
        if hasattr(num_pipe, "named_steps") and "clip" in num_pipe.named_steps:
            num_pipe.named_steps["clip"].__class__ = Clipper

    estimator = loaded.named_steps["model"]
    assert estimator.alpha == 0.001 and estimator.quantile == 0.5, (
        f"Unexpected model params in {path.name}: "
        f"alpha={estimator.alpha}, quantile={estimator.quantile}"
    )
    return loaded


# =========================================================
# 3. LOAD MODEL AND SCHEMA
# =========================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

if not SCHEMA_PATH.exists():
    raise FileNotFoundError(f"Schema not found: {SCHEMA_PATH}")

if not QUICK_MODEL_PATH.exists():
    raise FileNotFoundError(f"Quick model not found: {QUICK_MODEL_PATH}")

if not QUICK_SCHEMA_PATH.exists():
    raise FileNotFoundError(f"Quick schema not found: {QUICK_SCHEMA_PATH}")

if not METADATA_PATH.exists():
    raise FileNotFoundError(f"Metadata not found: {METADATA_PATH}")


with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
    schema = json.load(f)

with open(QUICK_SCHEMA_PATH, "r", encoding="utf-8") as f:
    quick_schema = json.load(f)

with open(METADATA_PATH, "r", encoding="utf-8") as f:
    metadata = json.load(f)

input_schema = {}
if INPUT_SCHEMA_PATH.exists():
    with open(INPUT_SCHEMA_PATH, "r", encoding="utf-8") as f:
        input_schema = json.load(f)

ADVANCED_DEFAULTS = input_schema.get("defaults", {})

# Load complete fitted pipelines
model = load_pipeline(MODEL_PATH)
quick_model = load_pipeline(QUICK_MODEL_PATH)

FEATURE_COLUMNS = schema["feature_columns"]
FEATURE_DTYPES = schema["feature_dtypes"]

DERIVED_FEATURES = [
    "Age",
    "TotalSF",
    "TotalBath"
]

RAW_COLUMNS = [
    col for col in FEATURE_COLUMNS
    if col not in DERIVED_FEATURES
]

CATEGORICAL_COLUMNS = [
    col for col in RAW_COLUMNS
    if FEATURE_DTYPES[col] == "object"
]

NUMERICAL_COLUMNS = [
    col for col in RAW_COLUMNS
    if FEATURE_DTYPES[col] != "object"
]

QUICK_COLUMNS = quick_schema["feature_columns"]
QUICK_DTYPES = quick_schema["feature_dtypes"]
QUICK_DEFAULTS = quick_schema.get("defaults", {})
QUICK_CATEGORICAL_COLUMNS = [
    col for col in QUICK_COLUMNS
    if QUICK_DTYPES[col] == "object"
]



# =========================================================
# 4. FASTAPI APP
# =========================================================

app = FastAPI(
    title="Ames Housing Price Prediction API",
    description="Predict house prices using the trained QuantileRegressor pipeline.",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://ames-housing-web.vercel.app"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)



# =========================================================
# 5. NORMALIZE RAW INPUT
# =========================================================

def resolve_mode(payload: dict[str, Any]) -> str:
    raw_mode = payload.get("_mode")
    if isinstance(raw_mode, str):
        norm = raw_mode.strip().lower()
        if norm == "quick":
            return "Quick"
        if norm == "advanced":
            return "Advanced"

    feature_keys = [k for k in payload.keys() if k != "_mode"]
    if len(feature_keys) <= len(QUICK_COLUMNS) and all(
        k in QUICK_COLUMNS for k in feature_keys
    ):
        return "Quick"
    return "Advanced"


def _parse_numeric(value: Any, col: str) -> float:
    try:
        numeric_value = float(value)
        if not np.isfinite(numeric_value):
            raise ValueError
        return numeric_value
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=422,
            detail=f"Invalid numeric value for {col}"
        )


def normalize_quick_input(payload: dict[str, Any]) -> pd.DataFrame:
    normalized = {}

    for col in QUICK_COLUMNS:
        value = payload.get(col)

        if col in QUICK_CATEGORICAL_COLUMNS:
            if value is None or str(value).strip() == "":
                normalized[col] = str(QUICK_DEFAULTS.get(col, "None"))
            else:
                normalized[col] = str(value).strip()
        else:
            if value is None or value == "":
                default_val = QUICK_DEFAULTS.get(col, np.nan)
                normalized[col] = (
                    float(default_val)
                    if default_val is not None and not pd.isna(default_val)
                    else np.nan
                )
            else:
                normalized[col] = _parse_numeric(value, col)

    return pd.DataFrame(
        [normalized],
        columns=QUICK_COLUMNS
    )


def normalize_input(payload: dict[str, Any]) -> pd.DataFrame:

    normalized = {}

    for col in RAW_COLUMNS:

        value = payload.get(col)

        if col in CATEGORICAL_COLUMNS:

            if value is None or str(value).strip() == "":
                normalized[col] = str(ADVANCED_DEFAULTS.get(col, "None"))
            else:
                normalized[col] = str(value).strip()

        else:

            if value is None or value == "":
                default_val = ADVANCED_DEFAULTS.get(col, np.nan)
                normalized[col] = (
                    float(default_val)
                    if default_val is not None and not pd.isna(default_val)
                    else np.nan
                )

            else:
                normalized[col] = _parse_numeric(value, col)

    return pd.DataFrame(
        [normalized],
        columns=RAW_COLUMNS
    )


# =========================================================
# 6. FEATURE ENGINEERING
# Same formulas as the training notebook
# =========================================================

def add_feature_engineering(df: pd.DataFrame) -> pd.DataFrame:

    df = df.copy()

    # Age
    df["Age"] = df["YrSold"] - df["YearBuilt"]

    # Total square footage
    df["TotalSF"] = (
        df["GrLivArea"] + df["TotalBsmtSF"]
    )

    # Total bathrooms
    df["TotalBath"] = (
        df["FullBath"]
        + 0.5 * df["HalfBath"]
        + df["BsmtFullBath"]
        + 0.5 * df["BsmtHalfBath"]
    )

    return df


# =========================================================
# 7. HEALTH CHECK
# =========================================================

@app.get("/")
def home():

    return {
        "message": "Ames Housing Prediction API is running.",
        "model": metadata["model_name"],
        "quick_model": "Quick Baseline QuantileRegressor (15 Features)",
        "status": "ready"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "n_features": len(FEATURE_COLUMNS),
        "quick_model_loaded": quick_model is not None,
        "quick_n_features": len(QUICK_COLUMNS)
    }


# =========================================================
# 8. PREDICTION ENDPOINT
# =========================================================

@app.post("/predict")
def predict(payload: dict[str, Any] = Body(...)):

    try:
        mode = resolve_mode(payload)

        if mode == "Quick":
            X_quick = normalize_quick_input(payload)
            prediction_log = quick_model.predict(X_quick)
            model_name = "Quick Baseline QuantileRegressor (15 Features)"
        else:
            X = normalize_input(payload)
            X = add_feature_engineering(X)
            X = X[FEATURE_COLUMNS]
            prediction_log = model.predict(X)
            model_name = metadata["model_name"]

        # Convert log prediction back to USD
        prediction_usd = np.expm1(prediction_log[0])

        if not np.isfinite(prediction_usd):
            raise ValueError(
                "Model returned an invalid prediction."
            )

        if prediction_usd < 0:
            raise ValueError(
                "Model returned a negative house price."
            )

        # Save successful prediction to database
        save_prediction_history(payload, prediction_usd, mode=mode)
        return {
            "success": True,
            "predicted_price_usd": round(float(prediction_usd), 2),
            "currency": "USD",
            "model": model_name,
            "mode": mode
        }

    except HTTPException:
        raise

    except Exception as e:

        print(
            "PREDICTION ERROR:",
            repr(e),
            flush=True
        )

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )


# =========================================================
# 9. PREDICTION HISTORY ENDPOINT
# =========================================================

@app.get("/history")
def get_prediction_history():

    try:
        with get_db_connection() as conn:
            rows = conn.execute("""
                SELECT
                    id,
                    created_at,
                    mode,
                    predicted_price_usd,
                    input_data
                FROM prediction_history
                ORDER BY id DESC
            """).fetchall()

        history = []

        for row in rows:
            item = dict(row)

            # Convert PostgreSQL datetime to string
            item["created_at"] = item["created_at"].strftime(
                "%Y-%m-%d %H:%M:%S"
            )

            history.append(item)

        return {
            "success": True,
            "total": len(history),
            "history": history
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to retrieve history: {str(e)}"
        )
