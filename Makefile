PYTHON ?= python3
PORT ?= 8742

.PHONY: setup run test check-python clean dev-api web-install web-dev web-build web-preview

setup: check-python
	@./setup.sh

check-python:
	@$(PYTHON) -c 'import sys; raise SystemExit(0 if sys.version_info >= (3, 9) else 1)' \
		|| (echo "NixNet Job Command needs Python 3.9 or newer." && $(PYTHON) --version && exit 1)
	@$(PYTHON) --version

run: check-python
	@test -f config.toml || test -f config.json || echo "No config.toml yet; using defaults and profile.example.json"
	NJC_PORT=$(PORT) $(PYTHON) app/server.py

test: check-python
	$(PYTHON) -m unittest discover -s tests -v

clean:
	rm -rf data/*.db data/*.db-wal data/*.db-shm data/screenshots __pycache__ app/__pycache__ tests/__pycache__

# ---- New Next.js front end (web/). Node is needed only to work on the UI. ----
WEB_PORT ?= 3000

web-install:
	cd web && npm ci

# Backend for the dev server: accepts writes from the Next.js dev server's origin.
dev-api: check-python
	NJC_PORT=$(PORT) NJC_DEV_ORIGINS=http://localhost:$(WEB_PORT) $(PYTHON) app/server.py

# Next.js dev server with hot reload; proxies /api to the backend. Run `make dev-api` alongside.
web-dev:
	cd web && NJC_BACKEND=http://127.0.0.1:$(PORT) npx next dev -p $(WEB_PORT)

# Static export to web/out.
web-build:
	cd web && npm run build

# Serve the built UI from the Python server, over the original UI, without touching app/static.
web-preview: check-python web-build
	NJC_PORT=$(PORT) NJC_STATIC_OVERLAY=$(CURDIR)/web/out $(PYTHON) app/server.py
