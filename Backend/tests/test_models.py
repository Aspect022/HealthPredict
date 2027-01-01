"""Each model must call a healthy person lower risk and a clearly ill person higher risk.

This is what broke before: the thyroid model uses 0 for ill, and hepatitis has five classes.
"""
from uuid import uuid4

import numpy as np
import pytest
from fastapi.testclient import TestClient

from core.predictor import manifest
from core.report import find_values
from main import app

client = TestClient(app)
# For inputs that have no healthy value
PERSON = {"gender": 1, "sex": 0, "age": 45, "ever_married": 1, "work_type": 2, "residence_type": 1, "city": 3, "smoking_history": 0, "new_degree": 0, "pregnant": 0, "ethnicity": 2, "education_level": 2}
ILL = {
    "diabetes": {"age": 62, "hypertension": 1, "bmi": 36, "HbA1c_level": 8.8, "blood_glucose_level": 240},
    "heart": {"age": 62, "chestpain": 2, "restingBP": 175, "serumcholesterol": 400, "restingrelectro": 2, "maxheartrate": 110, "oldpeak": 4, "slope": 3, "noofmajorvessels": 2},
    "stroke": {"age": 79, "hypertension": 1, "heart_disease": 1, "avg_glucose_level": 230, "bmi": 33, "smoking_status": 1},
    "depression": {"age": 20, "academic_pressure": 5, "cgpa": 6, "study_satisfaction": 1, "sleep_duration": 0, "dietary_habits": 0, "suicidal_thoughts": 1, "work_study_hours": 11, "financial_stress": 5, "family_history_mental_illness": 1},
    "thyroid": {"age": 55, "TSH": 40, "T3": 0.8, "T4": 30, "FTI": 28},
    "kidney": {"age": 65, "specific_gravity": 1.01, "albumin": 4, "blood_urea": 140, "serum_creatinine": 7.5, "haemoglobin": 8, "packed_cell_volume": 25, "red_blood_cell_count": 2.9, "hypertension": 1, "diabetes_mellitus": 1},
    "hepatitis": {"age": 58, "alb": 30, "che": 2.5, "chol": 3.5, "bil_log": np.log1p(60), "ggt_log": np.log1p(150), "ast_log": np.log1p(140), "alp_log": np.log1p(110)},
    "parkinsons": {"age": 78, "updrs": 160, "moca": 12, "functional_assessment": 2, "tremor": 1, "rigidity": 1, "bradykinesia": 1, "postural_instability": 1},
}


def healthy(disease):
    return {k: PERSON[k] if v is None else v for k, v in manifest()[disease]["healthy"].items()}


def ask(disease, **changes):
    reply = client.post(f"/api/v1/predict/{disease}", json=healthy(disease) | changes)
    assert reply.status_code == 200, reply.text
    return reply.json()


@pytest.mark.parametrize("disease", ILL)
def test_healthy_is_lower_and_ill_is_higher(disease):
    assert ask(disease)["risk"] < 0.5
    ill = ask(disease, **ILL[disease])
    assert ill["risk"] > 0.5 and ill["prediction"] == 1


@pytest.mark.parametrize("disease", ILL)
def test_effects_add_up_to_the_difference(disease):
    answer = ask(disease, **ILL[disease])
    assert sum(f["effect"] for f in answer["factors"]) == pytest.approx(answer["risk"] - answer["reference_risk"], abs=0.01)


def test_unused_inputs_change_nothing():
    assert ask("depression", city=1)["risk"] == ask("depression", city=27)["risk"]
    assert ask("diabetes", smoking_history=0)["risk"] == ask("diabetes", smoking_history=2)["risk"]


def test_hepatitis_names_the_stage():
    assert ask("hepatitis", **ILL["hepatitis"])["label"] == "Like cirrhosis"


def test_bad_input_and_unknown_model():
    assert client.post("/api/v1/predict/diabetes", json={"age": "old"}).status_code == 422
    assert client.post("/api/v1/predict/flu", json={}).status_code == 404
    assert client.post("/predict/diabetes", json=healthy("diabetes")).status_code == 200


def test_report_values_in_lines_and_in_tables():
    text = "Patient\nAge: 52\nHbA1c (glycated): 7.9 %\nBlood pressure: 148/92 mmHg\nTSH\n11.2\nmIU/L\nWBC count 11,200 /uL\nLDL Cholesterol 162\nTotal Cholesterol 251"
    assert find_values(text) == {"age": 52, "hba1c": 7.9, "systolic_bp": 148, "diastolic_bp": 92, "tsh": 11.2, "wbc": 11200, "ldl": 162, "cholesterol": 251}


def test_signup_and_login():
    name = uuid4().hex[:12]
    user = {"username": name, "email": f"{name}@example.com", "password": "test-only-password"}
    assert client.post("/api/v1/signup", json=user).status_code == 201
    assert client.post("/api/v1/login", json=user).json()["username"] == name
    assert client.post("/api/v1/login", json=user | {"password": "wrong"}).status_code == 401
