
import json
import sys
import time
import os
from pathlib import Path
from typing import Any

import psycopg
from dotenv import load_dotenv

import joblib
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


def save_prediction_history(payload, prediction):
    mode = payload.get(
        "_mode",
        "Quick" if len(payload) <= 15 else "Advanced"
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
            mode,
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
        print("CLIP DEBUG 1: Entered transform", flush=True)

        X_df = pd.DataFrame(X)

        print("CLIP DEBUG 2: Input shape:", X_df.shape, flush=True)
        print("CLIP DEBUG 3: Checking fitted bounds", flush=True)

        print(
            "Lower bounds:",
            type(self.lo_),
            self.lo_.shape,
            flush=True
        )

        print(
            "Upper bounds:",
            type(self.hi_),
            self.hi_.shape,
            flush=True
        )

        result = X_df.clip(
            lower=self.lo_,
            upper=self.hi_,
            axis=1
        )

        print("CLIP DEBUG 4: Clip completed", flush=True)

        return result.values


# Register custom transformer for loading the saved model
sys.modules["__main__"].Clipper = Clipper


# =========================================================
# 3. LOAD MODEL AND SCHEMA
# =========================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

if not SCHEMA_PATH.exists():
    raise FileNotFoundError(f"Schema not found: {SCHEMA_PATH}")

if not METADATA_PATH.exists():
    raise FileNotFoundError(f"Metadata not found: {METADATA_PATH}")


with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
    schema = json.load(f)

with open(METADATA_PATH, "r", encoding="utf-8") as f:
    metadata = json.load(f)


# Load complete fitted pipeline
model = joblib.load(MODEL_PATH)

print("MODEL TYPE:", type(model), flush=True)
print("MODEL STEPS:", model.named_steps.keys(), flush=True)
print("MODEL DETAILS:", model, flush=True)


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



# =========================================================
# REBIND SAVED CLIPPER TO CURRENT CLASS
# =========================================================

preprocessor_check = model.named_steps["pre"]

clipper_check = (
    preprocessor_check
    .named_transformers_["num"]
    .named_steps["clip"]
)

print("BEFORE REBIND:", type(clipper_check), flush=True)
print("CURRENT CLASS:", Clipper, flush=True)

# Rebind the loaded object to the current Clipper class
clipper_check.__class__ = Clipper

print("AFTER REBIND:", type(clipper_check), flush=True)
print(
    "CLIPPER SAME CLASS:",
    isinstance(clipper_check, Clipper),
    flush=True
)

print(
    "CLIPPER FITTED BOUNDS:",
    hasattr(clipper_check, "lo_"),
    hasattr(clipper_check, "hi_"),
    flush=True
)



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

def normalize_input(payload: dict[str, Any]) -> pd.DataFrame:

    normalized = {}

    for col in RAW_COLUMNS:

        value = payload.get(col)

        if col in CATEGORICAL_COLUMNS:

            if value is None or str(value).strip() == "":
                normalized[col] = "None"
            else:
                normalized[col] = str(value).strip()

        else:

            if value is None or value == "":
                normalized[col] = np.nan

            else:
                try:
                    numeric_value = float(value)

                    if not np.isfinite(numeric_value):
                        raise ValueError

                    normalized[col] = numeric_value

                except (TypeError, ValueError):
                    raise HTTPException(
                        status_code=422,
                        detail=f"Invalid numeric value for {col}"
                    )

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
        "status": "ready"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "n_features": len(FEATURE_COLUMNS)
    }


# =========================================================
# 8. PREDICTION ENDPOINT
# =========================================================

@app.post("/predict")
def predict(payload: dict[str, Any] = Body(...)):

    try:
        print("\nDEBUG 1: Request received", flush=True)

        # Step 1: Normalize raw input
        X = normalize_input(payload)

        print(
            "DEBUG 2: Normalize completed",
            X.shape,
            flush=True
        )

        # Step 2: Feature engineering
        X = add_feature_engineering(X)

        print(
            "DEBUG 3: Feature engineering completed",
            X.shape,
            flush=True
        )

        # Step 3: Feature ordering
        X = X[FEATURE_COLUMNS]

        print(
            "DEBUG 4: Feature ordering completed",
            X.shape,
            flush=True
        )

        # Step 4: Inspect preprocessing branches
        print(
            "\nDEBUG 5A: Starting preprocessing diagnostics",
            flush=True
        )

        preprocessor = model.named_steps["pre"]
        estimator = model.named_steps["model"]

        for branch_name, transformer, columns in preprocessor.transformers_:

            if isinstance(transformer, str):
                continue

            print(
                f"\nDEBUG: Starting branch [{branch_name}]",
                flush=True
            )

            X_part = X.loc[:, columns]

            # Numerical pipeline
            if hasattr(transformer, "steps"):

                current = X_part

                for step_name, step in transformer.steps:

                    print(
                        f"DEBUG: Starting step [{step_name}]",
                        flush=True
                    )

                    start_time = time.time()

                    current = step.transform(current)

                    print(
                        f"DEBUG: Step [{step_name}] completed",
                        f"Shape: {current.shape}",
                        f"Time: {time.time() - start_time:.2f}s",
                        flush=True
                    )

            # Categorical transformers
            else:

                start_time = time.time()

                result = transformer.transform(X_part)

                print(
                    f"DEBUG: Branch [{branch_name}] completed",
                    f"Shape: {result.shape}",
                    f"Time: {time.time() - start_time:.2f}s",
                    flush=True
                )

        print(
            "\nDEBUG 5B: All preprocessing diagnostics completed",
            flush=True
        )

        # Step 5: Run complete fitted preprocessor
        print(
            "DEBUG 5C: Starting complete preprocessor",
            flush=True
        )

        X_transformed = preprocessor.transform(X)

        print(
            "DEBUG 5D: Preprocessing completed",
            X_transformed.shape,
            flush=True
        )

        # Step 6: Model prediction
        print(
            "DEBUG 6A: Starting QuantileRegressor",
            flush=True
        )

        prediction_log = estimator.predict(X_transformed)

        print(
            "DEBUG 6B: QuantileRegressor completed",
            prediction_log,
            flush=True
        )

        # Step 7: Convert log prediction back to USD
        prediction_usd = np.expm1(prediction_log[0])

        if not np.isfinite(prediction_usd):
            raise ValueError(
                "Model returned an invalid prediction."
            )

        if prediction_usd < 0:
            raise ValueError(
                "Model returned a negative house price."
            )

        print(
            "DEBUG 7: Final prediction:",
            prediction_usd,
            "USD",
            flush=True
        )

        # Save successful prediction to database
        save_prediction_history(payload, prediction_usd)
        return {
            "success": True,
            "predicted_price_usd": round(float(prediction_usd), 2),
            "currency": "USD",
            "model": metadata["model_name"]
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
