# backend/main.py
import numpy as np
import io
import os
from fastapi import FastAPI, UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
from tensorflow.keras.applications.mobilenet_v2 import MobileNetV2, preprocess_input, decode_predictions
from PIL import Image
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from datetime import datetime

# --- Database Setup ---
# For a real app, use environment variables for this!
DATABASE_URL = "postgresql://user:password@db/mydatabase" # 'db' is the service name in docker-compose

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Define the database table model
class PredictionLog(Base):
    __tablename__ = "predictions"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, index=True)
    predicted_label = Column(String)
    confidence = Column(Float)
    timestamp = Column(DateTime, default=datetime.utcnow)

# Create the table in the database (run once at startup)
Base.metadata.create_all(bind=engine)

# Dependency to get a DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- FastAPI App ---
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = MobileNetV2(weights="imagenet")

def preprocess_image(image_data):
    img = Image.open(io.BytesIO(image_data)).convert("RGB").resize((224, 224))
    img_array = np.array(img)
    img_array_expanded = np.expand_dims(img_array, axis=0)
    return preprocess_input(img_array_expanded)

@app.post("/predict")
async def predict(file: UploadFile = File(...), db: Session = Depends(get_db)):
    image_data = await file.read()
    preprocessed_image = preprocess_image(image_data)
    predictions = model.predict(preprocessed_image)
    decoded_predictions = decode_predictions(predictions, top=1)[0]
    
    top_prediction = decoded_predictions[0]
    _, label, confidence = top_prediction

    # Save prediction to the database
    db_prediction = PredictionLog(
        filename=file.filename,
        predicted_label=label,
        confidence=float(confidence)
    )
    db.add(db_prediction)
    db.commit()
    db.refresh(db_prediction)

    return {"label": label, "confidence": float(confidence)}

# New endpoint to get history
@app.get("/predictions")
async def get_predictions(skip: int = 0, limit: int = 10, db: Session = Depends(get_db)):
    predictions = db.query(PredictionLog).order_by(PredictionLog.timestamp.desc()).offset(skip).limit(limit).all()
    return predictions