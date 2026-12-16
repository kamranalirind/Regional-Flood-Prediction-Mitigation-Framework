"""
Flood risk models training.

Usage: python train.py --input data/training.csv --outdir output
Stdout par sirf ek JSON print hota hai (Node.js isay padhta hai).
"""
import argparse
import json
import os
import sys
import warnings

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVR
from sklearn.tree import DecisionTreeRegressor

warnings.filterwarnings("ignore")

FEATURES = ["precipitation", "temperature", "ndvi", "ndsi"]
TARGET = "floodRiskTarget"
SEED = 42


def build_models():
    return {
        "Linear Regression": (
            make_pipeline(StandardScaler(), LinearRegression()),
            {"scaling": "StandardScaler"},
        ),
        "Decision Tree": (
            DecisionTreeRegressor(max_depth=6, min_samples_leaf=5, random_state=SEED),
            {"max_depth": 6, "min_samples_leaf": 5, "random_state": SEED},
        ),
        "SVR": (
            make_pipeline(StandardScaler(), SVR(kernel="rbf", C=10.0, epsilon=0.5, gamma="scale")),
            {"kernel": "rbf", "C": 10.0, "epsilon": 0.5, "gamma": "scale", "scaling": "StandardScaler"},
        ),
        "Random Forest": (
            RandomForestRegressor(n_estimators=200, min_samples_leaf=3, random_state=SEED, n_jobs=-1),
            {"n_estimators": 200, "min_samples_leaf": 3, "random_state": SEED},
        ),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--test-size", type=float, default=0.2)
    args = ap.parse_args()

    df = pd.read_csv(args.input)
    df["date"] = pd.to_datetime(df["date"], utc=True)
    df = df.dropna(subset=FEATURES + [TARGET]).sort_values("date").reset_index(drop=True)

    if len(df) < 30:
        raise SystemExit("Training ke liye kam az kam 30 rows chahiye")

    # Time-aware split: purani dates par train, nayi dates par test (random shuffle nahi)
    dates = np.sort(df["date"].unique())
    cut = max(1, min(len(dates) - 1, int(len(dates) * (1 - args.test_size))))
    split_date = pd.Timestamp(dates[cut])
    train = df[df["date"] < split_date]
    test = df[df["date"] >= split_date]
    if len(train) < 10 or len(test) < 5:
        raise SystemExit("Train/test split ke liye data kam hai")

    X_train, y_train = train[FEATURES], train[TARGET]
    X_test, y_test = test[FEATURES], test[TARGET]

    results = []
    fitted = {}
    for name, (model, params) in build_models().items():
        model.fit(X_train, y_train)
        pred = np.clip(model.predict(X_test), 0, 100)
        mae = mean_absolute_error(y_test, pred)
        rmse = float(np.sqrt(mean_squared_error(y_test, pred)))
        r2 = r2_score(y_test, pred)

        imp = permutation_importance(
            model, X_test, y_test, n_repeats=10, random_state=SEED, scoring="r2"
        ).importances_mean
        imp = np.clip(imp, 0, None)
        total = imp.sum()
        imp = imp / total if total > 0 else np.full(len(FEATURES), 1 / len(FEATURES))

        fitted[name] = model
        results.append(
            {
                "modelName": name,
                "metrics": {"mae": round(float(mae), 4), "rmse": round(rmse, 4), "r2": round(float(r2), 4)},
                "parameters": params,
                "featureImportance": {f: round(float(v), 4) for f, v in zip(FEATURES, imp)},
            }
        )

    # Best model: sab se zyada R2, barabar hone par kam RMSE
    best = sorted(results, key=lambda r: (-r["metrics"]["r2"], r["metrics"]["rmse"]))[0]["modelName"]

    os.makedirs(args.outdir, exist_ok=True)
    joblib.dump(
        {"model": fitted[best], "features": FEATURES, "name": best},
        os.path.join(args.outdir, "best_model.joblib"),
    )

    out = {
        "best": best,
        "trainSize": int(len(train)),
        "testSize": int(len(test)),
        "splitDate": split_date.strftime("%Y-%m-%d"),
        "models": results,
    }
    with open(os.path.join(args.outdir, "metrics.json"), "w") as f:
        json.dump(out, f, indent=2)
    print(json.dumps(out))


if __name__ == "__main__":
    try:
        main()
    except SystemExit as e:
        if e.code not in (0, None):
            print(str(e.code), file=sys.stderr)
            sys.exit(1)
