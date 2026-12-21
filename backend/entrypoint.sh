#!/bin/bash

# Run seed if SEED_DB is set
if [ "$SEED_DB" = "true" ]; then
    echo "Running database seed..."
    python -m app.seed
fi

# Start the application
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
