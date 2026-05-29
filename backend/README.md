# Python Backend (Step 1)

## Endpoints
- `GET /healthz`
- `POST /yield/predict`
- `POST /yield/feedback`
- `GET /yield/history`
- `GET /yield/training-stats` (requires Bearer token)

## Structure
```
backend/
  main.py
  app/
    main.py
    api/routes/
    models/
    services/
```

## Run
```powershell
cd backend
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
