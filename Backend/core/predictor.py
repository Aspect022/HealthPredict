"""Loads the models and turns their output into one meaning: how strongly the model leans towards "ill"."""
import json
from functools import lru_cache

import joblib
import numpy as np

from config.settings import settings

ROUNDS = 12  # orders tried when splitting the answer between the inputs


@lru_cache
def manifest() -> dict:
    return json.loads(settings.model_manifest_path.read_text(encoding="utf-8"))


@lru_cache
def load_model(disease: str):
    model = joblib.load(settings.model_base_dir / manifest()[disease]["artifact_path"])
    if hasattr(model, "n_jobs"):
        model.n_jobs = 1
    return model


def class_scores(disease: str, rows: np.ndarray) -> np.ndarray:
    """Probability per class. Inputs listed in average_over are replaced by every code and averaged."""
    meta = manifest()[disease]
    batches = [np.asarray(rows, dtype=float)]
    for name, codes in meta.get("average_over", {}).items():
        column, new = meta["feature_order"].index(name), []
        for batch in batches:
            for code in codes:
                copy = batch.copy()
                copy[:, column] = code
                new.append(copy)
        batches = new
    scores = load_model(disease).predict_proba(np.vstack(batches))
    return scores.reshape(len(batches), len(rows), -1).mean(axis=0)


def risk(disease: str, rows: np.ndarray) -> np.ndarray:
    classes = [int(c) for c in load_model(disease).classes_]
    return class_scores(disease, rows)[:, [classes.index(c) for c in manifest()[disease]["ill_classes"]]].sum(axis=1)


def explain(disease: str, row: np.ndarray) -> tuple[float, list[dict]]:
    """Compares the person with a healthy reference person, and shares the difference between the inputs.

    Inputs are changed from healthy to the person's value one at a time, in several random orders. An input's
    effect is its average step (a Shapley value), so the effects add up to the whole difference. Inputs without
    a healthy value, such as sex, keep the person's own value and get no effect.
    """
    meta = manifest()[disease]
    healthy = np.array([row[i] if meta["healthy"][f] is None else meta["healthy"][f] for i, f in enumerate(meta["feature_order"])], dtype=float)
    changed = np.flatnonzero(healthy != row)
    if not len(changed):
        return float(risk(disease, healthy[None])[0]), []
    rng, orders, rows = np.random.default_rng(0), [], []
    for _ in range(ROUNDS // 2):
        order = rng.permutation(changed)
        orders += [order, order[::-1]]
    for order in orders:
        current = healthy.copy()
        rows.append(current.copy())
        for i in order:
            current[i] = row[i]
            rows.append(current.copy())
    results = risk(disease, np.array(rows)).reshape(len(orders), -1)
    effect = np.zeros(len(row))
    for order, steps in zip(orders, np.diff(results, axis=1)):
        effect[order] += steps / len(orders)
    factors = [{"field": meta["feature_order"][i], "effect": round(float(effect[i]), 4)} for i in changed]
    return float(results[0, 0]), sorted(factors, key=lambda f: -abs(f["effect"]))


def predict(disease: str, payload: dict) -> dict:
    meta = manifest()[disease]
    row = np.array([payload[f] for f in meta["feature_order"]], dtype=float)
    scores = class_scores(disease, row[None])[0]
    value = float(risk(disease, row[None])[0])
    reference, factors = explain(disease, row)
    label = meta["class_labels"][int(load_model(disease).classes_[int(scores.argmax())])] if "class_labels" in meta else None
    return {
        "disease": disease,
        "prediction": int(value >= 0.5),
        "risk_status": "Higher risk" if value >= 0.5 else "Lower risk",
        "risk": round(value, 4),
        "reference_risk": round(reference, 4),
        "label": label,
        "factors": factors,
        "model_version": meta["model_version"],
        "schema_version": meta["schema_version"],
    }
