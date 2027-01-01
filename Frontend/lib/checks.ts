// The eight checks. One description per check drives the form, the range bars and the request to the API.
// Number codes must match "notes" in Backend/models/manifest.json.

export type Option = [value: number, label: string]

export type Field = {
  key: string
  label: string
  unit?: string
  help?: string
  min?: number
  max?: number
  step?: number
  /** Usual adult range. Labs differ a little, so the printed report always wins. */
  low?: number
  high?: number
  /** Name of this value in an uploaded report */
  lab?: string
  /** The model was trained on log(1 + value) */
  log?: boolean
  options?: Option[]
}

export type Group = { title: string; fields: Field[] }
export type Check = {
  id: string
  name: string
  summary: string
  needs: string
  limit: string
  groups: Group[]
  examples: { name: string; values: Record<string, number> }[]
}

const yesNo: Option[] = [[0, "No"], [1, "Yes"]]
const sex: Option[] = [[0, "Female"], [1, "Male"]]
const ask = (key: string, label: string, help?: string): Field => ({ key, label, help, options: yesNo })
const num = (key: string, label: string, unit: string, min: number, max: number, rest: Partial<Field> = {}): Field => ({ key, label, unit, min, max, ...rest })
const age = num("age", "Age", "years", 1, 110, { lab: "age" })
const bmi = num("bmi", "Body mass index", "kg/m²", 12, 60, { low: 18.5, high: 24.9, step: 0.1, lab: "bmi" })
const glucose = (key: string, label = "Blood glucose") => num(key, label, "mg/dL", 50, 500, { low: 70, high: 139, lab: "glucose" })

export const checks: Check[] = [
  {
    id: "diabetes",
    name: "Diabetes",
    summary: "Long-term and current blood sugar, weight and blood pressure.",
    needs: "A blood test with HbA1c",
    limit: "It leans almost entirely on HbA1c and glucose. Doctors also use those two to diagnose diabetes.",
    groups: [
      { title: "You", fields: [age, { key: "gender", label: "Sex", options: sex }, bmi] },
      { title: "From your blood test", fields: [num("HbA1c_level", "HbA1c", "%", 3.5, 15, { low: 4, high: 5.6, step: 0.1, lab: "hba1c", help: "Average blood sugar over about three months" }), glucose("blood_glucose_level")] },
      { title: "History", fields: [ask("hypertension", "High blood pressure"), ask("heart_disease", "Heart disease")] },
    ],
    examples: [
      { name: "Healthy", values: { age: 28, gender: 0, bmi: 22, HbA1c_level: 5.1, blood_glucose_level: 92, hypertension: 0, heart_disease: 0 } },
      { name: "High sugar", values: { age: 52, gender: 1, bmi: 31.4, HbA1c_level: 7.9, blood_glucose_level: 212, hypertension: 1, heart_disease: 0 } },
    ],
  },
  {
    id: "heart",
    name: "Heart disease",
    summary: "Chest pain, blood pressure, cholesterol and an exercise ECG.",
    needs: "A blood test and an exercise ECG",
    limit: "The shape of the ST slope decides most answers, so it is only useful after an exercise ECG.",
    groups: [
      { title: "You", fields: [age, { key: "gender", label: "Sex", options: sex }, { key: "chestpain", label: "Chest pain", options: [[0, "Typical angina"], [1, "Atypical angina"], [2, "Other chest pain"], [3, "No symptoms"]] }] },
      { title: "From your tests", fields: [num("restingBP", "Blood pressure, higher number", "mmHg", 80, 220, { low: 90, high: 120, lab: "systolic_bp" }), num("serumcholesterol", "Total cholesterol", "mg/dL", 80, 600, { low: 125, high: 199, lab: "cholesterol" }), ask("fastingbloodsugar", "Fasting sugar above 120 mg/dL")] },
      { title: "From your exercise ECG", fields: [{ key: "restingrelectro", label: "Resting ECG", options: [[0, "Normal"], [1, "ST-T change"], [2, "Thickened left ventricle"]] }, num("maxheartrate", "Highest heart rate", "beats/min", 60, 220), ask("exerciseangia", "Chest pain during exercise"), num("oldpeak", "ST depression", "mm", 0, 7, { low: 0, high: 1, step: 0.1 }), { key: "slope", label: "ST slope", options: [[1, "Rising"], [2, "Flat"], [3, "Falling"]] }, { key: "noofmajorvessels", label: "Narrowed main vessels", help: "From an angiogram. Choose 0 if you never had one", options: [[0, "0"], [1, "1"], [2, "2"], [3, "3"]] }] },
    ],
    examples: [
      { name: "Healthy", values: { age: 34, gender: 0, chestpain: 0, restingBP: 116, serumcholesterol: 178, fastingbloodsugar: 0, restingrelectro: 0, maxheartrate: 172, exerciseangia: 0, oldpeak: 0.2, slope: 1, noofmajorvessels: 0 } },
      { name: "Strained heart", values: { age: 61, gender: 1, chestpain: 2, restingBP: 168, serumcholesterol: 312, fastingbloodsugar: 1, restingrelectro: 2, maxheartrate: 118, exerciseangia: 1, oldpeak: 3.1, slope: 3, noofmajorvessels: 2 } },
    ],
  },
  {
    id: "kidney",
    name: "Kidney disease",
    summary: "How well your kidneys clean the blood, from blood and urine.",
    needs: "A blood test and a urine test",
    limit: "It was trained on people already under care for their kidneys, so mild early damage may be missed.",
    groups: [
      { title: "You", fields: [age, num("blood_pressure", "Blood pressure, lower number", "mmHg", 40, 140, { low: 60, high: 80, lab: "diastolic_bp" }), { key: "appetite", label: "Appetite", options: [[0, "Good"], [1, "Poor"]] }, ask("peda_edema", "Swollen feet or ankles"), ask("aanemia", "Anaemia")] },
      { title: "From your blood test", fields: [num("serum_creatinine", "Creatinine", "mg/dL", 0.2, 20, { low: 0.6, high: 1.2, step: 0.1, lab: "creatinine", help: "Waste that healthy kidneys remove" }), num("blood_urea", "Urea", "mg/dL", 5, 300, { low: 15, high: 40, lab: "urea" }), glucose("blood_glucose_random"), num("sodium", "Sodium", "mEq/L", 100, 170, { low: 135, high: 145, lab: "sodium" }), num("potassium", "Potassium", "mEq/L", 2, 10, { low: 3.5, high: 5.1, step: 0.1, lab: "potassium" }), num("haemoglobin", "Haemoglobin", "g/dL", 3, 20, { low: 12, high: 17, step: 0.1, lab: "haemoglobin" }), num("packed_cell_volume", "Packed cell volume", "%", 9, 60, { low: 36, high: 50, lab: "pcv" }), num("white_blood_cell_count", "White blood cells", "per µL", 2000, 30000, { low: 4000, high: 11000, step: 100, lab: "wbc" }), num("red_blood_cell_count", "Red blood cells", "million/µL", 2, 8, { low: 4, high: 5.9, step: 0.1, lab: "rbc" })] },
      { title: "From your urine test", fields: [num("specific_gravity", "Specific gravity", "", 1, 1.035, { low: 1.016, high: 1.03, step: 0.001, help: "How concentrated the urine is" }), { key: "albumin", label: "Albumin (protein)", options: [[0, "None"], [1, "1+"], [2, "2+"], [3, "3+"], [4, "4+"], [5, "5+"]] }, { key: "sugar", label: "Sugar", options: [[0, "None"], [1, "1+"], [2, "2+"], [3, "3+"], [4, "4+"], [5, "5+"]] }, { key: "red_blood_cells", label: "Red blood cells", options: [[0, "Normal"], [1, "Abnormal"]] }, { key: "pus_cell", label: "Pus cells", options: [[0, "Normal"], [1, "Abnormal"]] }, ask("pus_cell_clumps", "Pus cell clumps"), ask("bacteria", "Bacteria")] },
      { title: "History", fields: [ask("hypertension", "High blood pressure"), ask("diabetes_mellitus", "Diabetes"), ask("coronary_artery_disease", "Coronary artery disease")] },
    ],
    examples: [
      { name: "Healthy", values: { age: 33, blood_pressure: 72, appetite: 0, peda_edema: 0, aanemia: 0, serum_creatinine: 0.8, blood_urea: 27, blood_glucose_random: 96, sodium: 141, potassium: 4.3, haemoglobin: 15.1, packed_cell_volume: 46, white_blood_cell_count: 7200, red_blood_cell_count: 5.2, specific_gravity: 1.022, albumin: 0, sugar: 0, red_blood_cells: 0, pus_cell: 0, pus_cell_clumps: 0, bacteria: 0, hypertension: 0, diabetes_mellitus: 0, coronary_artery_disease: 0 } },
      { name: "Weak kidneys", values: { age: 63, blood_pressure: 94, appetite: 1, peda_edema: 1, aanemia: 1, serum_creatinine: 4.2, blood_urea: 118, blood_glucose_random: 176, sodium: 132, potassium: 5.4, haemoglobin: 9.1, packed_cell_volume: 28, white_blood_cell_count: 9800, red_blood_cell_count: 3.4, specific_gravity: 1.011, albumin: 3, sugar: 1, red_blood_cells: 0, pus_cell: 1, pus_cell_clumps: 0, bacteria: 0, hypertension: 1, diabetes_mellitus: 1, coronary_artery_disease: 0 } },
    ],
  },
  {
    id: "thyroid",
    name: "Underactive thyroid",
    summary: "The hormones that set the speed of your body.",
    needs: "A thyroid blood test",
    limit: "It only knows an underactive thyroid. It calls an overactive one lower risk, so read the ranges too.",
    groups: [
      { title: "You", fields: [age, { key: "sex", label: "Sex", options: sex }, ask("pregnant", "Pregnant"), ask("sick", "Ill at the time of the test")] },
      { title: "From your blood test", fields: [num("TSH", "TSH", "mIU/L", 0, 200, { low: 0.4, high: 4, step: 0.01, lab: "tsh", help: "The signal asking the thyroid to work harder" }), num("T3", "Total T3", "nmol/L", 0, 12, { low: 1.2, high: 2.8, step: 0.1, lab: "t3" }), num("T4", "Total T4", "nmol/L", 1, 400, { low: 60, high: 150, lab: "t4" }), num("T4U", "T4 uptake", "", 0.2, 2.5, { low: 0.7, high: 1.2, step: 0.01 }), num("FTI", "Free thyroxine index", "", 1, 400, { low: 60, high: 160 })] },
      { title: "Treatment and history", fields: [ask("thyroxine", "Takes thyroxine"), ask("queryonthyroxine", "Might be taking thyroxine"), ask("onantithyroidmedication", "Takes antithyroid medicine"), ask("thyroidsurgery", "Thyroid surgery"), ask("I131treatment", "Radioactive iodine treatment"), ask("queryhypothyroid", "Doctor suspects underactive"), ask("queryhyperthyroid", "Doctor suspects overactive"), ask("lithium", "Takes lithium"), ask("goitre", "Goitre (swollen thyroid)"), ask("tumor", "Thyroid tumour"), ask("hypopituitary", "Underactive pituitary"), ask("psych", "Under psychiatric care")] },
    ],
    examples: [
      { name: "Healthy", values: { age: 36, sex: 0, pregnant: 0, sick: 0, TSH: 1.9, T3: 2, T4: 104, T4U: 0.98, FTI: 106, thyroxine: 0, queryonthyroxine: 0, onantithyroidmedication: 0, thyroidsurgery: 0, I131treatment: 0, queryhypothyroid: 0, queryhyperthyroid: 0, lithium: 0, goitre: 0, tumor: 0, hypopituitary: 0, psych: 0 } },
      { name: "Underactive", values: { age: 47, sex: 0, pregnant: 0, sick: 0, TSH: 38, T3: 0.9, T4: 38, T4U: 1.05, FTI: 36, thyroxine: 0, queryonthyroxine: 0, onantithyroidmedication: 0, thyroidsurgery: 0, I131treatment: 0, queryhypothyroid: 0, queryhyperthyroid: 0, lithium: 0, goitre: 0, tumor: 0, hypopituitary: 0, psych: 0 } },
      { name: "Overactive", values: { age: 41, sex: 0, pregnant: 0, sick: 0, TSH: 0.01, T3: 5.4, T4: 238, T4U: 0.98, FTI: 242, thyroxine: 0, queryonthyroxine: 0, onantithyroidmedication: 0, thyroidsurgery: 0, I131treatment: 0, queryhypothyroid: 0, queryhyperthyroid: 0, lithium: 0, goitre: 0, tumor: 0, hypopituitary: 0, psych: 0 } },
    ],
  },
  {
    id: "hepatitis",
    name: "Hepatitis and liver",
    summary: "Liver enzymes, and which stage they look like.",
    needs: "A liver blood test",
    limit: "It was trained on blood donors and hepatitis C patients, and it does not look for a virus.",
    groups: [
      { title: "You", fields: [age, { key: "sex", label: "Sex", options: sex }] },
      { title: "From your blood test", fields: [num("alt_log", "ALT", "U/L", 1, 400, { low: 7, high: 55, log: true, help: "Leaks into the blood when liver cells are hurt" }), num("ast_log", "AST", "U/L", 1, 400, { low: 8, high: 48, log: true }), num("ggt_log", "GGT", "U/L", 1, 700, { low: 8, high: 60, log: true }), num("alp_log", "ALP", "U/L", 10, 450, { low: 40, high: 130, log: true }), num("bil_log", "Bilirubin", "µmol/L", 1, 260, { low: 3, high: 21, log: true }), num("alb", "Albumin", "g/L", 12, 85, { low: 35, high: 50, step: 0.1 }), num("che", "Cholinesterase", "kU/L", 1, 18, { low: 5.3, high: 12.9, step: 0.1 }), num("chol", "Cholesterol", "mmol/L", 1, 10, { low: 3, high: 5.2, step: 0.1 }), num("crea_log", "Creatinine", "µmol/L", 8, 1100, { low: 60, high: 110, log: true })] },
    ],
    examples: [
      { name: "Healthy", values: { age: 34, sex: 0, alt_log: 21, ast_log: 22, ggt_log: 19, alp_log: 66, bil_log: 7, alb: 44, che: 8.6, chol: 5, crea_log: 74 } },
      { name: "Damaged liver", values: { age: 58, sex: 1, alt_log: 25, ast_log: 140, ggt_log: 150, alp_log: 110, bil_log: 60, alb: 30, che: 2.5, chol: 3.5, crea_log: 90 } },
    ],
  },
  {
    id: "stroke",
    name: "Stroke",
    summary: "Age, sugar, blood pressure and weight.",
    needs: "A glucose reading",
    limit: "Age decides most answers. A young person with real risk factors can still get lower risk.",
    groups: [
      { title: "You", fields: [age, { key: "gender", label: "Sex", options: sex }, bmi, { key: "smoking_status", label: "Smoking", options: [[0, "Never"], [1, "Now or before"]] }] },
      { title: "Your health", fields: [glucose("avg_glucose_level", "Average glucose"), ask("hypertension", "High blood pressure"), ask("heart_disease", "Heart disease")] },
      { title: "Your life", fields: [{ key: "ever_married", label: "Ever married", options: yesNo }, { key: "work_type", label: "Work", options: [[2, "Private company"], [3, "Self-employed"], [0, "Government"], [1, "Never worked"], [4, "Child"]] }, { key: "residence_type", label: "Home", options: [[1, "City"], [0, "Village"]] }] },
    ],
    examples: [
      { name: "Healthy", values: { age: 27, gender: 0, bmi: 22.4, smoking_status: 0, avg_glucose_level: 88, hypertension: 0, heart_disease: 0, ever_married: 0, work_type: 2, residence_type: 1 } },
      { name: "Older, high sugar", values: { age: 76, gender: 1, bmi: 31.8, smoking_status: 1, avg_glucose_level: 221, hypertension: 1, heart_disease: 1, ever_married: 1, work_type: 3, residence_type: 0 } },
    ],
  },
  {
    id: "parkinsons",
    name: "Parkinson’s disease",
    summary: "Movement symptoms, and two scores from a doctor’s exam.",
    needs: "A doctor’s movement exam",
    limit: "The two exam scores decide most answers, so it can’t replace the exam itself.",
    groups: [
      { title: "You", fields: [age, { key: "gender", label: "Sex", options: [[1, "Female"], [0, "Male"]] }, bmi, { key: "ethnicity", label: "Background", options: [[2, "Asian"], [0, "White"], [1, "Black"], [3, "Other"]] }, { key: "education_level", label: "Education", options: [[0, "None"], [1, "School"], [2, "Bachelor’s"], [3, "Higher"]] }] },
      { title: "Movement", fields: [ask("tremor", "Shaking at rest"), ask("rigidity", "Stiff muscles"), ask("bradykinesia", "Slow movement"), ask("postural_instability", "Poor balance"), ask("speech_problems", "Speech problems"), ask("sleep_disorders", "Sleep disorder"), ask("constipation", "Constipation")] },
      { title: "From the exam", fields: [num("updrs", "UPDRS score", "of 199", 0, 199, { help: "Movement exam. Higher means more symptoms" }), num("moca", "MoCA score", "of 30", 0, 30, { low: 26, high: 30, help: "Memory and thinking. Higher is better" }), num("functional_assessment", "Daily tasks", "of 10", 0, 10, { step: 0.1, help: "Higher means more independent" })] },
      { title: "Habits", fields: [{ key: "smoking", label: "Smoker", options: yesNo }, num("alcohol_consumption", "Alcohol", "units/week", 0, 20), num("physical_activity", "Exercise", "hours/week", 0, 10, { step: 0.5 }), num("diet_quality", "Diet quality", "of 10", 0, 10), num("sleep_quality", "Sleep quality", "of 10", 4, 10)] },
      { title: "Blood pressure and cholesterol", fields: [num("systolic_bp", "Blood pressure, higher number", "mmHg", 80, 220, { low: 90, high: 120, lab: "systolic_bp" }), num("diastolic_bp", "Blood pressure, lower number", "mmHg", 40, 140, { low: 60, high: 80, lab: "diastolic_bp" }), num("cholesterol_total", "Total cholesterol", "mg/dL", 80, 500, { low: 125, high: 199, lab: "cholesterol" }), num("cholesterol_ldl", "LDL cholesterol", "mg/dL", 20, 400, { low: 20, high: 129, lab: "ldl" }), num("cholesterol_hdl", "HDL cholesterol", "mg/dL", 10, 150, { low: 40, high: 100, lab: "hdl" }), num("cholesterol_triglycerides", "Triglycerides", "mg/dL", 30, 1000, { low: 30, high: 149, lab: "triglycerides" })] },
      { title: "History", fields: [ask("family_history_parkinsons", "Parkinson’s in the family"), ask("traumatic_brain_injury", "Serious head injury"), ask("hypertension", "High blood pressure"), ask("diabetes", "Diabetes"), ask("depression", "Depression"), ask("stroke", "Stroke")] },
    ],
    examples: [
      { name: "Healthy", values: { age: 58, gender: 1, bmi: 23.5, ethnicity: 2, education_level: 2, tremor: 0, rigidity: 0, bradykinesia: 0, postural_instability: 0, speech_problems: 0, sleep_disorders: 0, constipation: 0, updrs: 12, moca: 28, functional_assessment: 9, smoking: 0, alcohol_consumption: 2, physical_activity: 6, diet_quality: 7, sleep_quality: 8, systolic_bp: 118, diastolic_bp: 76, cholesterol_total: 182, cholesterol_ldl: 98, cholesterol_hdl: 58, cholesterol_triglycerides: 112, family_history_parkinsons: 0, traumatic_brain_injury: 0, hypertension: 0, diabetes: 0, depression: 0, stroke: 0 } },
      { name: "With symptoms", values: { age: 72, gender: 0, bmi: 26, ethnicity: 2, education_level: 1, tremor: 1, rigidity: 1, bradykinesia: 1, postural_instability: 1, speech_problems: 0, sleep_disorders: 1, constipation: 1, updrs: 128, moca: 17, functional_assessment: 3.5, smoking: 0, alcohol_consumption: 4, physical_activity: 2, diet_quality: 5, sleep_quality: 5, systolic_bp: 142, diastolic_bp: 88, cholesterol_total: 214, cholesterol_ldl: 128, cholesterol_hdl: 46, cholesterol_triglycerides: 180, family_history_parkinsons: 1, traumatic_brain_injury: 0, hypertension: 1, diabetes: 0, depression: 1, stroke: 0 } },
    ],
  },
  {
    id: "depression",
    name: "Depression in students",
    summary: "Pressure, sleep, money worries and family history.",
    needs: "No tests, only your own answers",
    limit: "It was trained on students aged 18 to 30. It barely reacts to suicidal thoughts, so those always bring up a helpline.",
    groups: [
      { title: "You", fields: [num("age", "Age", "years", 16, 35, { lab: "age" }), { key: "gender", label: "Sex", options: sex }, { key: "new_degree", label: "Studying for", options: [[2, "School, class 12"], [0, "Bachelor’s"], [1, "Master’s"], [3, "Other"]] }] },
      { title: "Your studies", fields: [num("cgpa", "CGPA", "of 10", 0, 10, { step: 0.1 }), { key: "academic_pressure", label: "Pressure from studies", options: [[1, "Very low"], [2, "Low"], [3, "Medium"], [4, "High"], [5, "Very high"]] }, { key: "study_satisfaction", label: "Happy with your studies", options: [[1, "Not at all"], [2, "A little"], [3, "Partly"], [4, "Mostly"], [5, "Very"]] }, num("work_study_hours", "Study or work", "hours/day", 0, 16)] },
      { title: "Your life", fields: [{ key: "sleep_duration", label: "Sleep", options: [[0, "Under 5 h"], [1, "5 to 6 h"], [2, "7 to 8 h"], [3, "Over 8 h"]] }, { key: "dietary_habits", label: "Food", options: [[0, "Unhealthy"], [1, "Mixed"], [2, "Healthy"]] }, { key: "financial_stress", label: "Money worries", options: [[1, "None"], [2, "Few"], [3, "Some"], [4, "Many"], [5, "Constant"]] }, ask("family_history_mental_illness", "Mental illness in the family"), ask("suicidal_thoughts", "Ever had suicidal thoughts")] },
    ],
    examples: [
      { name: "Doing well", values: { age: 22, gender: 0, new_degree: 0, cgpa: 8.2, academic_pressure: 2, study_satisfaction: 4, work_study_hours: 5, sleep_duration: 2, dietary_habits: 2, financial_stress: 1, family_history_mental_illness: 0, suicidal_thoughts: 0 } },
      { name: "Under pressure", values: { age: 20, gender: 1, new_degree: 0, cgpa: 6.1, academic_pressure: 5, study_satisfaction: 1, work_study_hours: 11, sleep_duration: 0, dietary_habits: 0, financial_stress: 5, family_history_mental_illness: 1, suicidal_thoughts: 0 } },
    ],
  },
]

export const fieldsOf = (check: Check) => check.groups.flatMap((g) => g.fields)
export const findCheck = (id: string) => checks.find((c) => c.id === id)

export type Values = Record<string, number | undefined>

export function show(field: Field, value: number) {
  const option = field.options?.find(([v]) => v === value)
  return option ? option[1] : `${value.toLocaleString("en-IN")}${field.unit ? ` ${field.unit}` : ""}`
}

/** -1 below, 1 above, 0 inside the usual range or no range known */
export function side(field: Field, value: number | undefined): -1 | 0 | 1 {
  if (value === undefined || field.low === undefined || field.high === undefined) return 0
  return value < field.low ? -1 : value > field.high ? 1 : 0
}
