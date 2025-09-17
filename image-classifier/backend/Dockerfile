# backend/Dockerfile
# Use an official Python runtime as a parent image
FROM python:3.10-slim

# Set the working directory in the container
WORKDIR /app

# Copy the requirements file into the container
COPY ./requirements.txt /app/requirements.txt

# Install any needed packages specified in requirements.txt
# --no-cache-dir ensures we don't store the download cache, keeping the image smaller
# --default-timeout is increased because TensorFlow can be slow to download
RUN pip install --no-cache-dir --default-timeout=100 -r /app/requirements.txt

# Copy the rest of the application's code into the container
COPY . /app

# Expose the port the app runs on
EXPOSE 8000

# Run main.py when the container launches
# --host 0.0.0.0 makes the app accessible from outside the container
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]