
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
SCHEMA_PATH = BASE_DIR / "models" / "feature_schema.json"

with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
    schema = json.load(f)

derived_features = {"Age", "TotalSF", "TotalBath"}

payload = {}

for col in schema["feature_columns"]:
    if col in derived_features:
        continue

    if schema["feature_dtypes"][col] == "object":
        payload[col] = "None"
    else:
        payload[col] = None

# Các trường số cần có giá trị để tạo features
payload.update({
    "YearBuilt": 2000,
    "YrSold": 2010,
    "GrLivArea": 1500,
    "TotalBsmtSF": 800,
    "FullBath": 2,
    "HalfBath": 1,
    "BsmtFullBath": 1,
    "BsmtHalfBath": 0
})

output_path = BASE_DIR / "test_payload.json"

with open(output_path, "w", encoding="utf-8") as f:
    json.dump(payload, f, indent=4)

print("Test payload created successfully!")
print("Number of raw features:", len(payload))
print("Saved at:", output_path)
