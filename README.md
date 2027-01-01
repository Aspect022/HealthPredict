# HealthPredict

Put in the numbers from a lab report. See which ones are unusual, what they point to, and what to ask your doctor

[![Watch the demo](docs/cover.webp)](https://github.com/Aspect022/HealthPredict/releases/tag/demo-video)

It is a student project and not a medical device. It compares a person with the people in one dataset per illness, so it can be wrong, and it never replaces a doctor.

## What it does

- **Reads a lab report.** Upload a PDF and it finds up to 21 values, with plain rules and no language model. The file is not saved.
- **Shows the usual range.** Every value sits on a bar next to the usual adult range.
- **Runs eight checks:** diabetes, heart disease, kidney disease, underactive thyroid, hepatitis, stroke, Parkinson's disease, and depression in students.
- **Says why.** Each answer lists the values that moved it, compared with a healthy person.
- **Answers "what if?"** Change a value after the first answer, and the result updates.
- **Explains in plain words,** with questions for the doctor. This part is optional and needs a Gemini key.

Results are kept only in the visitor's own browser.

## Run it

You need Python 3.11 and Node 20.

```bash
cd Backend
pip install -r requirements.txt
uvicorn main:app --port 8000
```

```bash
cd Frontend
npm ci
npm run dev
```

Open http://localhost:3000. Nothing has to be configured: accounts use a SQLite file, and the checks work without a key. For the written explanations, copy `Backend/.env.example` to `Backend/.env` and add `GEMINI_API_KEY`.

## How it works

| Check | Model | Worth knowing |
| --- | --- | --- |
| Diabetes, heart disease | Gradient boosting (scikit-learn) | Diabetes leans on HbA1c, heart disease on the ST slope |
| Stroke, depression | 5 nearest neighbours | Stroke leans on age |
| Kidney disease | LightGBM | Trained on people already in care |
| Hepatitis | XGBoost | Five classes, from healthy donor to cirrhosis |
| Thyroid, Parkinson's | CatBoost | The thyroid model does not know an overactive thyroid |

`Backend/models/manifest.json` records what every input code means, which class means ill, and a healthy reference person. The reasons come from `core/predictor.py`: it starts with the healthy person, changes one value at a time to yours in several orders, and averages each step (Shapley values).

## What it can't do yet

- There are no accuracy figures, because the test data wasn't kept. The charts in `Backend/images` are drawn from example scores by `generate_paper_graphs.py`. They don't measure these models.
- The answers are often close to 0 or 1. That shows how strongly a model leans, and not a person's chance of being ill.
- Only the diabetes model has training code here, and its dataset isn't included.

## Test it

```bash
cd Backend
pip install pytest
python -m pytest -q
```

The tests check that each model calls a healthy person lower risk and an ill person higher risk, and that the reasons add up to the answer.

## Layout

- `Backend/`: FastAPI, the models and the tests. Training for diabetes is in `Backend/ml` and needs `requirements-ml.txt`
- `Frontend/`: Next.js. `lib/checks.ts` describes the eight forms
- `docs/`: roadmap and rollback notes
