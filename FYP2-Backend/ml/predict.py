"""
Batch prediction. stdin se JSON list: [{"precipitation":..,"temperature":..,"ndvi":..,"ndsi":..}, ...]
stdout par JSON: {"model": "...", "predictions": [..]}
"""
import json
import os
import sys
import warnings

import joblib
import numpy as np
import pandas as pd

warnings.filterwarnings("ignore")

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "output", "best_model.joblib")
if not os.path.exists(path):
    print("Model file nahi mili, pehle training chalayen", file=sys.stderr)
    sys.exit(1)

bundle = joblib.load(path)
rows = json.load(sys.stdin)
if not rows:
    print(json.dumps({"model": bundle["name"], "predictions": []}))
    sys.exit(0)

X = pd.DataFrame(rows)[bundle["features"]].astype(float)
pred = np.clip(bundle["model"].predict(X), 0, 100)
print(json.dumps({"model": bundle["name"], "predictions": [round(float(p), 2) for p in pred]}))
