.PHONY: up down build logs shell-backend shell-frontend test-backend test-frontend lint-frontend

up:
	docker compose up --build

up-d:
	docker compose up --build -d

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f

shell-backend:
	docker compose exec backend_api bash

shell-frontend:
	docker compose exec frontend sh

test-backend:
	docker compose exec backend_api pytest -q

test-frontend:
	cd frontend && npm run lint && npm run type-check

lint-frontend:
	cd frontend && npm run lint
