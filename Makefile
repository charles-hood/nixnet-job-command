PYTHON ?= python3
PORT ?= 8742

.PHONY: setup run test check-python clean dev-api web-install web-dev web-build web-check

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

# ---- Front end (web/, Next.js). Node is needed only to change the UI; `make run` never needs it. ----
WEB_PORT ?= 3000

web-install:
	cd web && npm ci

# Backend for the dev server: accepts writes from the Next.js dev server's origin.
dev-api: check-python
	NJC_PORT=$(PORT) NJC_DEV_ORIGINS=http://localhost:$(WEB_PORT) $(PYTHON) app/server.py

# Next.js dev server with hot reload; proxies /api to the backend. Run `make dev-api` alongside.
web-dev:
	cd web && NJC_BACKEND=http://127.0.0.1:$(PORT) npx next dev -p $(WEB_PORT)

# Build the static export and install it as app/static (committed). Run after any UI change.
web-build:
	cd web && npm run build
	rm -rf app/static
	cp -R web/out app/static

# Fail when app/static does not match a fresh build of web/ (CI runs this).
web-check: web-build
	@git diff --quiet --exit-code -- app/static && test -z "$$(git ls-files --others --exclude-standard app/static)" \
		|| (echo "app/static is out of date: run make web-build and commit it." && git status --short app/static && exit 1)
