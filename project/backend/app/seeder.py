import pandas as pd
from . import db
import os
from .models import (
    WorkLocation, Disease,
    Employee, EmployeeAssignment, HealthRecord
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, 'hasil_gabungan_final.csv')
PAK_LABEL_FILE = os.path.join(BASE_DIR, 'PAK_labeling.xlsx')

def seed_data():
    print("Seeding database...")
    from sqlalchemy import text
    for table, seq in [
        ("employee_assignments", "employee_assignments_id_seq"),
        ("air_quality", "air_quality_id_seq"),
        ("weather", "weather_id_seq"),
        ("work_locations", "work_locations_id_seq"),
        ("health_records", "health_records_id_seq"),
        ("employees", "employees_id_seq"),
        ("diseases", "diseases_id_seq"),
        ("hazards", "hazards_id_seq"),
        ("users", "users_id_seq"),
    ]:
        db.session.execute(text(f"DELETE FROM {table}"))
        db.session.execute(text(f"ALTER SEQUENCE {seq} RESTART WITH 1"))
    db.session.commit()

    # 1. Load mapping for disease labels
    label_mapping = load_pak_label_mapping()
    # 2. Import employees, diseases, etc., assigning labels for new diseases where possible
    import_employee_and_medical_data(label_mapping)
    # 3. Ensure every disease has a label (fallback to 'undefined')
    apply_disease_labels(label_mapping)

def load_pak_label_mapping():
    """Load mapping between diagnosis key and final label from Excel.

    Returns a dictionary where keys are lowered, stripped versions of `_diag_key` values
    and values are the corresponding `Final_Label_SPIL` entries.
    If file not found or error, returns empty dict.
    """
    mapping = {}
    if not os.path.exists(PAK_LABEL_FILE):
        print(f"[WARN] File '{PAK_LABEL_FILE}' not found. All disease labels will be 'undefined'.")
        return mapping
    try:
        df = pd.read_excel(PAK_LABEL_FILE)
        # Standardize expected column names (tolerate minor case differences)
        # We'll lower-case columns to match
        lower_cols = {c.lower(): c for c in df.columns}
        required_cols = {'final_label_spil', '_diag_key'}
        if not required_cols.issubset(lower_cols.keys()):
            print(f"[WARN] Columns {required_cols} not fully present in PAK labeling file. Found: {list(df.columns)}")
            return mapping
        final_col = lower_cols['final_label_spil']
        diag_col = lower_cols['_diag_key']
        for _, row in df.iterrows():
            diag_key = str(row[diag_col]).strip().lower()
            label_val = str(row[final_col]).strip()
            if diag_key:
                mapping[diag_key] = label_val
        print(f"Loaded {len(mapping)} disease label mappings from PAK labeling file.")
    except Exception as e:
        print(f"[ERROR] Failed to load PAK labeling file: {e}")
    return mapping

def apply_disease_labels(label_mapping: dict):
    """Ensure every disease has a label; set 'undefined' where missing.

    This updates existing Disease rows that either lack a label or have a label not in allowed set.
    """
    try:
        diseases = Disease.query.all()
        updates = 0
        for disease in diseases:
            if not disease.disease_label:  # only fill if empty
                key = disease.disease_name.strip().lower()
                disease.disease_label = label_mapping.get(key, 'undefined')
                updates += 1
        if updates:
            db.session.commit()
        print(f"Disease label application complete. {updates} diseases updated.")
    except Exception as e:
        db.session.rollback()
        print(f"[ERROR] Failed applying disease labels: {e}")

def import_employee_and_medical_data(label_mapping: dict):
    print(f"Memulai impor data dari '{DATA_FILE}' (SQLAlchemy)...")
    try:
        df = pd.read_csv(DATA_FILE)
        df = df.where(pd.notna(df) & (df != ''), None)
        for _, row in df.iterrows():
            # 1. Employee
            employee = Employee.query.filter_by(full_name=row['Name']).first()
            if not employee:
                employee = Employee(full_name=row['Name'])
                db.session.add(employee)
                db.session.flush()

            # 2. Disease
            disease_name_val = row['DIAGNOSIS DESC']
            disease = Disease.query.filter_by(disease_name=disease_name_val).first()
            if not disease:
                # Assign label if mapping exists, else leave None for later fill
                mapped_label = None
                if disease_name_val:
                    mapped_label = label_mapping.get(str(disease_name_val).strip().lower())
                disease = Disease(disease_name=disease_name_val, disease_label=mapped_label)
                db.session.add(disease)
                db.session.flush()

            # 3. WorkLocation
            location = WorkLocation.query.filter_by(location_name=row['Office Location']).first()
            if not location:
                location = WorkLocation(
                    location_name=row['Office Location'],
                    latitude=row['lat'],
                    longitude=row['lon']
                )
                db.session.add(location)
                db.session.flush()

            # 4. EmployeeAssignment
            assignment = EmployeeAssignment.query.filter_by(
                employee_id=employee.id,
                work_location_id=location.id,
                department=row['Department'],
                division=row['Division'],
                position=row['Position'],
                level=row['Level']
            ).first()
            if not assignment:
                assignment = EmployeeAssignment(
                    employee_id=employee.id,
                    work_location_id=location.id,
                    department=row['Department'],
                    division=row['Division'],
                    position=row['Position'],
                    level=row['Level']
                )
                db.session.add(assignment)

            # 5. HealthRecord
            admission_date = pd.to_datetime(row['ADMISSION_DATE'], errors='coerce')
            health_record = HealthRecord.query.filter_by(claims_id=row['CLAIMS_ID']).first()
            if not health_record:
                health_record = HealthRecord(
                    claims_id=row['CLAIMS_ID'],
                    employee_id=employee.id,
                    disease_id=disease.id,
                    admission_date=admission_date.date() if pd.notna(admission_date) else None,
                    provider_name=row.get('PROVIDER NAME'),
                    due_total=row.get('DUE_TOTAL'),
                    approve=row.get('APPROVE'),
                    member_pay=row.get('MEMBER PAY'),
                    status=row.get('STATUS'),
                    duration_stay=row.get('DURATION_STAY'),
                    daily_cases=row.get('DAILY_CASES'),
                    high_risk=row.get('HIGH_RISK')
                )
                db.session.add(health_record)

        db.session.commit()
        print('Impor data employee dan medical selesai.')
    except FileNotFoundError:
        print(f"[ERROR] File '{DATA_FILE}' tidak ditemukan.")
    except Exception as e:
        db.session.rollback()
        print(f"[ERROR] Terjadi kesalahan saat impor data: {e}")
